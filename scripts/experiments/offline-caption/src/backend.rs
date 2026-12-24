use crate::{manager::Lease, resources::Slot, Error};
use std::{future::Future, path::Path, process::Stdio, time::Duration};
use tokio::{
    io::{AsyncReadExt, AsyncWriteExt},
    process::{Child, Command},
    time::timeout,
};

const LIMIT: usize = 4096;

pub(crate) trait Backend: Send + 'static {
    fn reset(&mut self) -> impl Future<Output = Result<(), Error>> + Send;
    fn voice(&mut self, frame: &[u8]) -> impl Future<Output = Result<bool, Error>> + Send;
    fn recognize(&mut self, pcm: &[u8]) -> impl Future<Output = Result<String, Error>> + Send;
    fn translate(&mut self, text: &str) -> impl Future<Output = Result<String, Error>> + Send;
}
struct Pipe(Child);

impl Pipe {
    async fn launch(mut cmd: Command, models: &Path) -> Result<Self, Error> {
        let child = cmd
            .arg(models)
            .env_clear()
            .kill_on_drop(true)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .map_err(|_| Error::Engine)?;
        let mut pipe = Self(child);
        if pipe.read().await? != b"READY" {
            return Err(Error::Engine);
        }
        Ok(pipe)
    }

    async fn read(&mut self) -> Result<Vec<u8>, Error> {
        let out = self.0.stdout.as_mut().ok_or(Error::Engine)?;
        let len = out.read_u32_le().await.map_err(|_| Error::Engine)? as usize;
        if len > LIMIT {
            return Err(Error::Engine);
        }
        let mut reply = vec![0; len];
        out.read_exact(&mut reply)
            .await
            .map_err(|_| Error::Engine)?;
        Ok(reply)
    }

    async fn request(&mut self, op: u8, data: &[u8]) -> Result<Vec<u8>, Error> {
        let input = self.0.stdin.as_mut().ok_or(Error::Engine)?;
        let mut header = [op; 5];
        header[1..].copy_from_slice(&(data.len() as u32).to_le_bytes());
        input.write_all(&header).await.map_err(|_| Error::Engine)?;
        input.write_all(data).await.map_err(|_| Error::Engine)?;
        self.read().await
    }
}

// Keep the file lease and single-session reservation until both processes
// have been asked to terminate, including on setup failure or task abortion.
pub(super) struct Engines {
    speech: Pipe,
    mt: Pipe,
    _lease: Lease,
    _slot: Slot,
}

impl Engines {
    pub async fn start(node: &Path, lease: Lease, slot: Slot) -> Result<Self, Error> {
        let lab = Path::new(env!("CARGO_MANIFEST_DIR"));
        let mut cmd = Command::new(node);
        cmd.arg("--require")
            .arg(lab.join("block-network.cjs"))
            .arg(lab.join("translate.mjs"));
        let (speech, mt) = timeout(Duration::from_secs(15), async {
            tokio::try_join!(
                Pipe::launch(Command::new(lab.join("target/engine")), lease.path()),
                Pipe::launch(cmd, lease.path())
            )
        })
        .await
        .map_err(|_| Error::Timeout)??;
        Ok(Self {
            speech,
            mt,
            _lease: lease,
            _slot: slot,
        })
    }
}

impl Backend for Engines {
    async fn reset(&mut self) -> Result<(), Error> {
        if !self.speech.request(b'R', &[]).await?.is_empty() {
            return Err(Error::Engine);
        }
        Ok(())
    }
    async fn voice(&mut self, frame: &[u8]) -> Result<bool, Error> {
        let data = self.speech.request(b'V', frame).await?;
        let p = f32::from_le_bytes(data.try_into().map_err(|_| Error::Engine)?);
        if !(0.0..=1.0).contains(&p) {
            return Err(Error::Engine);
        }
        Ok(p >= 0.5)
    }
    async fn recognize(&mut self, pcm: &[u8]) -> Result<String, Error> {
        String::from_utf8(self.speech.request(b'A', pcm).await?).map_err(|_| Error::Engine)
    }
    async fn translate(&mut self, text: &str) -> Result<String, Error> {
        String::from_utf8(self.mt.request(b'T', text.as_bytes()).await?).map_err(|_| Error::Engine)
    }
}
