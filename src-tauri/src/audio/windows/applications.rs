//! WASAPI process loopback. No playback rerouting, muting, or mix fallback.
use super::applications::Process;
use super::send_pipeline::{AudioIngress, AudioIngressError};
use super::windows_capture_worker::{Worker, WorkerSlot};
use super::{
    AudioCaptureFormat, CaptureFailureSender, SystemAudioCaptureError, SystemAudioCaptureFailure,
};
use std::sync::{mpsc, Arc, Mutex};
use std::time::{Duration, Instant};
use windows::core::{implement, Interface, Ref, HRESULT};
use windows::Win32::Media::Audio::*;
use windows::Win32::System::Com::StructuredStorage::{
    PROPVARIANT, PROPVARIANT_0, PROPVARIANT_0_0, PROPVARIANT_0_0_0,
};
use windows::Win32::System::Com::{CoInitializeEx, CoUninitialize, BLOB, COINIT_MULTITHREADED};
use windows::Win32::System::Variant::VT_BLOB;

const POLL: Duration = Duration::from_millis(5);
const START_TIMEOUT: Duration = Duration::from_secs(10);

pub fn supported() -> bool {
    // RtlGetVersion reports the actual build, independent of manifest compatibility.
    #[link(name = "ntdll")]
    unsafe extern "system" {
        fn RtlGetVersion(
            version: *mut windows::Win32::System::SystemInformation::OSVERSIONINFOW,
        ) -> i32;
    }
    let mut version = windows::Win32::System::SystemInformation::OSVERSIONINFOW {
        dwOSVersionInfoSize: std::mem::size_of::<
            windows::Win32::System::SystemInformation::OSVERSIONINFOW,
        >() as u32,
        ..Default::default()
    };
    unsafe { RtlGetVersion(&mut version) == 0 && version.dwBuildNumber >= 20348 }
}

#[derive(Clone, Default)]
pub struct WindowsApplicationCapture {
    workers: Arc<WorkerSlot<()>>,
}
struct Com;
impl Drop for Com {
    fn drop(&mut self) {
        unsafe { CoUninitialize() };
    }
}
struct Client(IAudioClient);
impl Drop for Client {
    fn drop(&mut self) {
        let _ = unsafe { self.0.Stop() };
    }
}

impl WindowsApplicationCapture {
    pub async fn start(
        &self,
        id: String,
        ingress: AudioIngress,
        failure: CaptureFailureSender,
        format: AudioCaptureFormat,
    ) -> Result<(), SystemAudioCaptureError> {
        if !supported() {
            return Err(SystemAudioCaptureError::ApplicationUnsupported);
        }
        let start = self.workers.start(move |control, tx| {
            let native = match open(&id, &control, format) {
                Ok(value) => value,
                Err(error) => {
                    let _ = tx.send(Err(error));
                    return;
                }
            };
            if control.cancelled() {
                let _ = tx.send(Err(SystemAudioCaptureError::StartCancelled));
                return;
            }
            // Activation is asynchronous. A numeric PID may already refer
            // to a replacement, so keep checking the original process handle.
            if !native.process.running() {
                let _ = tx.send(Err(SystemAudioCaptureError::ApplicationUnavailable));
                return;
            }
            if unsafe { native.client.0.Start() }.is_err() {
                let _ = tx.send(Err(SystemAudioCaptureError::NativeStartFailed));
                return;
            }
            if !native.process.running() {
                let _ = tx.send(Err(SystemAudioCaptureError::ApplicationUnavailable));
                return;
            }
            if tx.send(Ok(())).is_err() {
                return;
            }
            while !control.cancelled() && !failure.has_reported() {
                if !native.process.running() {
                    failure.report(SystemAudioCaptureFailure::ApplicationUnavailable);
                    break;
                }
                if read_packets(&native, &control, &ingress, &failure).is_err() {
                    failure.report(if native.process.running() {
                        SystemAudioCaptureFailure::NativeStopped
                    } else {
                        SystemAudioCaptureFailure::ApplicationUnavailable
                    });
                    break;
                }
                std::thread::sleep(POLL);
            }
            // COM objects must be released before the worker's apartment.
            drop(native);
        });
        match tokio::time::timeout(START_TIMEOUT, start)
            .await
            .map_err(|_| SystemAudioCaptureError::StartTimedOut)?
        {
            // Preserve the process adapter's existing busy result for both
            // a running worker and one already winding down.
            Err(SystemAudioCaptureError::AlreadyRunning) => {
                Err(SystemAudioCaptureError::PreviousCaptureStopping)
            }
            result => result,
        }
    }

    pub async fn stop(&self) {
        self.workers.stop().await;
    }
}

// ActivateCompleted runs in the process MTA, as does our explicitly initialized
// capture worker. COM permits interface transfer within that one apartment
// without marshaling. Keep this private and Send-only: the callback transfers
// ownership once; all subsequent audio calls and releases belong to the worker.
// An agile reference would require a proxy for the local IAudioClient interface.
struct MtaAudioClient(IAudioClient);
// SAFETY: the only producer and consumer below are COM-initialized MTA threads.
// A failed channel send releases the interface on the MTA callback thread.
unsafe impl Send for MtaAudioClient {}

#[implement(IActivateAudioInterfaceCompletionHandler)]
struct Activation {
    // Windows retains the completion handler until activation finishes, so
    // cancellation cannot outlive the process-loopback parameter storage.
    params: AUDIOCLIENT_ACTIVATION_PARAMS,
    tx: Mutex<Option<mpsc::Sender<windows::core::Result<MtaAudioClient>>>>,
}
impl IActivateAudioInterfaceCompletionHandler_Impl for Activation_Impl {
    fn ActivateCompleted(
        &self,
        operation: Ref<'_, IActivateAudioInterfaceAsyncOperation>,
    ) -> windows::core::Result<()> {
        let result = (|| {
            let mut status = HRESULT(0);
            let mut unknown = None;
            unsafe {
                operation
                    .ok()?
                    .GetActivateResult(&mut status, &mut unknown)?;
            }
            status.ok()?;
            let client: IAudioClient = unknown
                .ok_or_else(|| windows::core::Error::from_hresult(HRESULT(0x80004005u32 as i32)))?
                .cast()?;
            Ok(MtaAudioClient(client))
        })();
        if let Some(tx) = self.tx.lock().unwrap().take() {
            let _ = tx.send(result);
        }
        Ok(())
    }
}

// `PROPVARIANT` normally owns its payload: its Drop calls PropVariantClear,
// which frees VT_BLOB data with CoTaskMemFree. This activation payload instead
// borrows the completion handler's storage. Suppress the *outer* destructor and
// carry that borrow in the type; protecting only the inner union is insufficient.
// Do not expose mutable access, Clone, or an owned PROPVARIANT conversion.
struct BorrowedActivationVariant<'a> {
    variant: std::mem::ManuallyDrop<PROPVARIANT>,
    _params: std::marker::PhantomData<&'a AUDIOCLIENT_ACTIVATION_PARAMS>,
}

impl<'a> BorrowedActivationVariant<'a> {
    fn new(params: &'a AUDIOCLIENT_ACTIVATION_PARAMS) -> Self {
        Self {
            variant: std::mem::ManuallyDrop::new(PROPVARIANT {
                Anonymous: PROPVARIANT_0 {
                    Anonymous: std::mem::ManuallyDrop::new(PROPVARIANT_0_0 {
                        vt: VT_BLOB,
                        Anonymous: PROPVARIANT_0_0_0 {
                            blob: BLOB {
                                cbSize: std::mem::size_of_val(params) as u32,
                                pBlobData: params as *const _ as *mut u8,
                            },
                        },
                        ..Default::default()
                    }),
                },
            }),
            _params: std::marker::PhantomData,
        }
    }

    fn as_raw(&self) -> &PROPVARIANT {
        &self.variant
    }
}

struct OpenCapture {
    // Struct fields drop in declaration order, before the apartment guard.
    client: Client,
    capture: IAudioCaptureClient,
    process: Process,
    _com: Com,
}
fn open(
    id: &str,
    worker: &Worker<()>,
    format: AudioCaptureFormat,
) -> Result<OpenCapture, SystemAudioCaptureError> {
    AudioCaptureFormat::pcm16_mono(format.sample_rate_hz)?;
    let process = Process::selected(id)?;
    unsafe { CoInitializeEx(None, COINIT_MULTITHREADED) }
        .ok()
        .map_err(|_| SystemAudioCaptureError::NativeStartFailed)?;
    let com = Com;
    let params = AUDIOCLIENT_ACTIVATION_PARAMS {
        ActivationType: AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK,
        Anonymous: AUDIOCLIENT_ACTIVATION_PARAMS_0 {
            ProcessLoopbackParams: AUDIOCLIENT_PROCESS_LOOPBACK_PARAMS {
                TargetProcessId: process.pid,
                ProcessLoopbackMode: PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE,
            },
        },
    };
    let (tx, rx) = mpsc::channel();
    let activation = windows::core::ComObject::new(Activation {
        params,
        tx: Mutex::new(Some(tx)),
    });
    // Windows retains the handler until completion even if cancellation drops
    // our operation reference. It therefore also retains the borrowed payload.
    // rx is dropped before com, including any queued MTA interface on early exit.
    let variant = BorrowedActivationVariant::new(&activation.get().params);
    let handler = activation.to_interface::<IActivateAudioInterfaceCompletionHandler>();
    let _operation = unsafe {
        ActivateAudioInterfaceAsync(
            VIRTUAL_AUDIO_DEVICE_PROCESS_LOOPBACK,
            &IAudioClient::IID,
            Some(variant.as_raw()),
            &handler,
        )
    }
    .map_err(|_| SystemAudioCaptureError::NativeStartFailed)?;
    let deadline = Instant::now() + START_TIMEOUT;
    let client = loop {
        if worker.cancelled() {
            return Err(SystemAudioCaptureError::StartCancelled);
        }
        if !process.running() {
            return Err(SystemAudioCaptureError::ApplicationUnavailable);
        }
        if Instant::now() >= deadline {
            return Err(SystemAudioCaptureError::NativeStartFailed);
        }
        match rx.recv_timeout(POLL) {
            Ok(result) => {
                break result
                    .map(|client| client.0)
                    .map_err(|_| SystemAudioCaptureError::NativeStartFailed)?
            }
            Err(mpsc::RecvTimeoutError::Timeout) => {}
            Err(_) => return Err(SystemAudioCaptureError::NativeStartFailed),
        }
    };
    // The audio engine converts directly to provider-rate mono PCM16, avoiding
    // an extra resampler and keeping packet memory bounded by the native buffer.
    let wave = WAVEFORMATEX {
        wFormatTag: WAVE_FORMAT_PCM as u16,
        nChannels: 1,
        nSamplesPerSec: format.sample_rate_hz,
        nAvgBytesPerSec: format.sample_rate_hz * 2,
        nBlockAlign: 2,
        wBitsPerSample: 16,
        cbSize: 0,
    };
    unsafe {
        client.Initialize(
            AUDCLNT_SHAREMODE_SHARED,
            AUDCLNT_STREAMFLAGS_LOOPBACK
                | AUDCLNT_STREAMFLAGS_AUTOCONVERTPCM
                | AUDCLNT_STREAMFLAGS_SRC_DEFAULT_QUALITY,
            200_000,
            0,
            &wave,
            None,
        )
    }
    .map_err(|_| SystemAudioCaptureError::NativeStartFailed)?;
    let capture = unsafe { client.GetService::<IAudioCaptureClient>() }
        .map_err(|_| SystemAudioCaptureError::NativeStartFailed)?;
    Ok(OpenCapture {
        client: Client(client),
        capture,
        process,
        _com: com,
    })
}

fn read_packets(
    native: &OpenCapture,
    worker: &Worker<()>,
    ingress: &AudioIngress,
    failure: &CaptureFailureSender,
) -> windows::core::Result<()> {
    let capture = &native.capture;
    // Limit work per poll as well as allocation; cancellation cannot wait for
    // an unbounded native packet drain when a driver floods the queue.
    for _ in 0..128 {
        if worker.cancelled()
            || failure.has_reported()
            || unsafe { capture.GetNextPacketSize()? } == 0
        {
            break;
        }
        let mut data = std::ptr::null_mut();
        let mut frames = 0;
        let mut flags = 0;
        unsafe {
            capture.GetBuffer(&mut data, &mut frames, &mut flags, None, None)?;
        }
        // SAFETY: WASAPI owns a frames-long mono PCM16 packet until ReleaseBuffer.
        let pcm = unsafe { copy_packet(data, frames, flags) };
        // Release even a malformed packet before reporting the fatal error.
        unsafe {
            capture.ReleaseBuffer(frames)?;
        }
        if let Some(pcm) = pcm {
            if pcm.is_empty() || worker.cancelled() {
                continue;
            }
            if !native.process.running() {
                failure.report(SystemAudioCaptureFailure::ApplicationUnavailable);
                break;
            }
            match ingress.try_send(pcm) {
                Ok(()) => {}
                Err(AudioIngressError::Closed) => break,
                Err(AudioIngressError::Backpressure) => {
                    failure.report(SystemAudioCaptureFailure::Backpressure);
                    break;
                }
            }
        } else {
            failure.report(SystemAudioCaptureFailure::AudioProcessingFailed);
            break;
        }
    }
    Ok(())
}

/// Never inspect SILENT packet pointers, even when the driver supplies one.
unsafe fn copy_packet(data: *const u8, frames: u32, flags: u32) -> Option<Vec<u8>> {
    if frames > 48_000 {
        None
    } else if flags & AUDCLNT_BUFFERFLAGS_SILENT.0 as u32 != 0 {
        Some(vec![0; frames as usize * 2])
    } else if frames == 0 {
        Some(Vec::new())
    } else if data.is_null() {
        None
    } else {
        Some(unsafe { std::slice::from_raw_parts(data, frames as usize * 2) }.to_vec())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn borrowed_activation_scope(
        params: &AUDIOCLIENT_ACTIVATION_PARAMS,
        fail: bool,
    ) -> Result<(), ()> {
        let variant = BorrowedActivationVariant::new(params);
        // Inspect the actual ABI payload, then let scope exit destroy the wrapper.
        // If the outer ManuallyDrop protection regresses, either exit path calls
        // PropVariantClear on a stack pointer and Windows reports an invalid free.
        unsafe {
            let value = &variant.as_raw().Anonymous.Anonymous;
            assert_eq!(value.vt, VT_BLOB);
            assert_eq!(
                value.Anonymous.blob.cbSize as usize,
                std::mem::size_of_val(params)
            );
            assert_eq!(
                value.Anonymous.blob.pBlobData,
                params as *const _ as *mut u8
            );
        }
        if fail {
            return Err(());
        }
        Ok(())
    }

    #[test]
    fn borrowed_activation_variant_does_not_free_parameters_on_success() {
        let params = AUDIOCLIENT_ACTIVATION_PARAMS {
            ActivationType: AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK,
            Anonymous: AUDIOCLIENT_ACTIVATION_PARAMS_0 {
                ProcessLoopbackParams: AUDIOCLIENT_PROCESS_LOOPBACK_PARAMS {
                    TargetProcessId: 1234,
                    ProcessLoopbackMode: PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE,
                },
            },
        };
        assert_eq!(borrowed_activation_scope(&params, false), Ok(()));
        assert_eq!(
            unsafe { params.Anonymous.ProcessLoopbackParams.TargetProcessId },
            1234
        );
    }

    #[test]
    fn borrowed_activation_variant_does_not_free_parameters_on_early_failure() {
        let params = AUDIOCLIENT_ACTIVATION_PARAMS {
            ActivationType: AUDIOCLIENT_ACTIVATION_TYPE_PROCESS_LOOPBACK,
            Anonymous: AUDIOCLIENT_ACTIVATION_PARAMS_0 {
                ProcessLoopbackParams: AUDIOCLIENT_PROCESS_LOOPBACK_PARAMS {
                    TargetProcessId: 5678,
                    ProcessLoopbackMode: PROCESS_LOOPBACK_MODE_INCLUDE_TARGET_PROCESS_TREE,
                },
            },
        };
        assert_eq!(borrowed_activation_scope(&params, true), Err(()));
        assert_eq!(
            unsafe { params.Anonymous.ProcessLoopbackParams.TargetProcessId },
            5678
        );
    }

    #[test]
    fn silent_packets_do_not_read_undefined_native_bytes() {
        let invalid = std::ptr::dangling::<u8>();
        assert_eq!(
            unsafe { copy_packet(invalid, 4, AUDCLNT_BUFFERFLAGS_SILENT.0 as u32) },
            Some(vec![0; 8])
        );
        assert_eq!(unsafe { copy_packet(std::ptr::null(), 4, 0) }, None);
        assert_eq!(unsafe { copy_packet(invalid, 48_001, 0) }, None);
        assert_eq!(unsafe { copy_packet(std::ptr::null(), 0, 0) }, Some(vec![]));
        let pcm = [1, 0, 2, 0];
        assert_eq!(
            unsafe { copy_packet(pcm.as_ptr(), 2, 0) },
            Some(pcm.to_vec())
        );
    }

    #[test]
    fn process_selection_rejects_stale_instances() {
        use std::io::{Read, Write};
        use std::process::{Child, Command, Stdio};

        // Two short-lived copies of this exact test image. No WASAPI device
        // or other user's process is opened. A byte releases each child.
        const CHILD: &str = "MIMI_TEST_PROCESS_SELECTION_CHILD";
        if std::env::var_os(CHILD).is_some() {
            std::io::stdin().read_exact(&mut [0]).unwrap();
            return;
        }
        let spawn = || {
            Command::new(std::env::current_exe().unwrap())
                .args([
                    "--exact",
                    "audio::windows_application::tests::process_selection_rejects_stale_instances",
                ])
                .env(CHILD, "1")
                .stdin(Stdio::piped())
                .stdout(Stdio::null())
                .spawn()
                .unwrap()
        };
        let finish = |mut child: Child| {
            child.stdin.take().unwrap().write_all(&[1]).unwrap();
            assert!(child.wait().unwrap().success());
        };
        let original = spawn();
        let (id, name) = Process::open(original.id()).unwrap().identity().unwrap();
        let held = Process::selected(&id).unwrap();
        assert!(held.running());
        // Simulate a stale creation time for a real live PID.
        let stale = format!("windows:{}:0", original.id());
        assert!(matches!(
            Process::selected(&stale),
            Err(SystemAudioCaptureError::ApplicationUnavailable)
        ));
        finish(original);
        assert!(!held.running());

        let reopened = spawn();
        let (new_id, new_name) = Process::open(reopened.id()).unwrap().identity().unwrap();
        assert_eq!(name, new_name);
        assert_ne!(id, new_id);
        assert!(Process::selected(&id).is_err());
        assert!(Process::selected(&new_id).unwrap().running());
        finish(reopened);
    }

    #[test]
    fn malformed_or_self_targets_cannot_activate_capture() {
        for id in ["", "windows:0:0", "com.example.player", "windows:garbage:0"] {
            assert!(Process::selected(id).is_err());
        }
        assert!(Process::selected(&format!("windows:{}:0", std::process::id())).is_err());
    }
}
