//! Evaluation adapter for a single desktop service profile. No credentials,
//! audio capture, network transport, catalog writes or profile persistence.
mod backend;
pub mod manager;
mod provider;
mod resources;

pub use mimi_runtime::{
    clients::transport::provider_events::{ProviderEventReceiver, ProviderEventSender},
    core::{
        audio::audio_input::AudioSource,
        models::{SourceLanguage, TargetLanguage},
        protocols::realtime::live_translate::LiveTranslateServerEvent as Event,
    },
};
pub use provider::Provider;
use std::{
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Arc,
    },
};

pub const PROFILE: &str = "offline-en-zh";

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(transparent)]
    Pack(#[from] manager::Error),
    #[error("requires Apple Silicon macOS, system input, English to Simplified Chinese")]
    Unsupported,
    #[error("memory estimate unavailable or below the startup threshold")]
    Memory,
    #[error("a local session is already starting or running")]
    InUse,
    #[error("local engine unavailable or invalid response")]
    Engine,
    #[error("local engine timed out")]
    Timeout,
    #[error("unexpected audio format or source")]
    Input,
    #[error("local queue full, retry the same packet")]
    Full,
    #[error("local session closed")]
    Closed,
    #[error("cannot confirm a bilingual caption")]
    Translation,
    #[error("profile selection was declined")]
    Selection,
}

#[derive(Clone)]
pub struct Desktop {
    manager: Arc<manager::Manager>,
    root: PathBuf,
    node: PathBuf,
}

impl Desktop {
    /// The lab executable and Node are trusted, developer-provided dependencies.
    /// Never pass a model-selected command, script or binary path here.
    pub fn new(root: PathBuf, node: PathBuf) -> Result<Self, Error> {
        resources::platform()?;
        if !node.is_absolute() || !root.is_absolute() {
            return Err(Error::Engine);
        }
        let manager = Arc::new(manager::Manager::new(root.clone())?);
        Ok(Self {
            manager,
            root,
            node,
        })
    }

    pub fn installed(&self) -> bool {
        self.manager.installed()
    }

    /// Equivalent of a single prepare-resource action from a verified cache.
    /// Progress is wire bytes checked. Only a successful return means installed.
    pub async fn prepare(
        &self,
        cache: PathBuf,
        cancel: Arc<AtomicBool>,
        progress: impl Fn(u64, u64) + Send + 'static,
    ) -> Result<(), Error> {
        let this = self.clone();
        tokio::task::spawn_blocking(move || {
            let available = resources::disk(&this.root)?;
            this.manager
                .install_cancellable(&cache, available, progress, &cancel)
        })
        .await
        .map_err(|_| Error::Engine)??;
        Ok(())
    }

    pub fn cancel_install(&self) {
        self.manager.cancel()
    }

    pub async fn remove(&self) -> Result<(), Error> {
        let manager = self.manager.clone();
        tokio::task::spawn_blocking(move || manager.remove())
            .await
            .map_err(|_| Error::Engine)??;
        Ok(())
    }

    /// A single user action in the existing service picker. The importer is
    /// skipped on subsequent activations. Repairs use explicit prepare().
    pub async fn choose(
        &self,
        intent: (SourceLanguage, TargetLanguage, AudioSource),
        cache: PathBuf,
        cancel: Arc<AtomicBool>,
        progress: impl Fn(u64, u64) + Send + 'static,
        select_profile: impl FnOnce(&str) -> bool,
    ) -> Result<(Provider, ProviderEventReceiver), Error> {
        let (source, target, lane) = intent;
        resources::validate(source, target, lane)?;
        if cancel.load(Ordering::Acquire) {
            return Err(manager::Error::Cancelled.into());
        }
        if !self.installed() {
            self.prepare(cache, cancel.clone(), progress).await?;
        }
        if cancel.load(Ordering::Acquire) {
            return Err(manager::Error::Cancelled.into());
        }
        let result = self
            .activate(source, target, lane, |id| {
                !cancel.load(Ordering::Acquire) && select_profile(id)
            })
            .await;
        match result {
            Err(Error::Selection) if cancel.load(Ordering::Acquire) => {
                Err(manager::Error::Cancelled.into())
            }
            other => other,
        }
    }

    /// No selection change until all six files and both resident workers are
    /// ready. The host owns selection and must commit atomically or return false.
    pub async fn activate(
        &self,
        source: SourceLanguage,
        target: TargetLanguage,
        lane: AudioSource,
        select_profile: impl FnOnce(&str) -> bool,
    ) -> Result<(Provider, ProviderEventReceiver), Error> {
        resources::validate(source, target, lane)?;
        let slot = resources::Slot::take()?;
        let manager = self.manager.clone();
        let lease = tokio::task::spawn_blocking(move || {
            resources::memory()?;
            Ok::<_, Error>(manager.lease()?)
        })
        .await
        .map_err(|_| Error::Engine)??;
        let engine = backend::Engines::start(&self.node, lease, slot).await?;
        Provider::start(lane, engine, select_profile)
    }
}
