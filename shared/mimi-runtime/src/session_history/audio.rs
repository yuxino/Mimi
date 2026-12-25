//! Bounded access to one mono PCM16 track. Keep the checked file handle across
//! seeks so a later path replacement cannot redirect a read to a different file.
use super::{
    open_regular_nofollow, reader, wav_header, AudioSource, SessionHistory, AUDIO_BYTE_LIMIT,
};
use std::fs::File;
use std::io::{self, Read, Seek, SeekFrom, Write};

const CHUNK_BYTES: u32 = 8 * 1024 * 1024;
const PCM_HEADER: u64 = 4;
const WAV_HEADER: u64 = 44;

enum TrackSelection {
    All,
    Readable,
    Only(AudioSource),
}

#[derive(Debug)]
pub struct AudioTrack {
    pub(super) file: File,
    pub(super) rate: u32,
    pub(super) length: u32,
    header: u64,
}

fn invalid() -> io::Error {
    io::Error::new(io::ErrorKind::InvalidData, "invalid audio track")
}

impl SessionHistory {
    /// The caller holds the journal lock only for selection and validation.
    /// A pending journal is authoritative even after an interrupted conversion.
    pub(super) fn audio_tracks(&self, id: &str) -> io::Result<Vec<(AudioSource, AudioTrack)>> {
        self.checked_tracks(id, TrackSelection::All)
    }

    /// Listing uses the same file and quota checks as a direct selection.
    /// A malformed track has no trustworthy playback length or sample rate.
    pub(super) fn readable_tracks(&self, id: &str) -> io::Result<Vec<(AudioSource, AudioTrack)>> {
        self.checked_tracks(id, TrackSelection::Readable)
    }

    fn checked_tracks(
        &self,
        id: &str,
        selection: TrackSelection,
    ) -> io::Result<Vec<(AudioSource, AudioTrack)>> {
        let mut tracks = Vec::new();
        let mut total = 0_u64;
        for source in [AudioSource::System, AudioSource::Microphone] {
            let (file, size, header) = if let Some((file, meta)) =
                open_regular_nofollow(&self.audio_path(id, source, "pcm")?, false)?
            {
                (file, meta.len(), PCM_HEADER)
            } else if let Some((file, meta)) =
                open_regular_nofollow(&self.audio_path(id, source, "wav")?, false)?
            {
                (file, meta.len(), WAV_HEADER)
            } else {
                continue;
            };
            // Both files must be regular and within the shared size limit.
            // A bad header on the other input must not block an explicit
            // playback or export. Finalization still validates both tracks.
            total = total.saturating_add(size.saturating_sub(header));
            if total > AUDIO_BYTE_LIMIT as u64 {
                return Err(invalid());
            }
            if matches!(selection, TrackSelection::Only(lane) if lane != source) {
                continue;
            }
            match AudioTrack::open(file, size, header) {
                Ok(track) => tracks.push((source, track)),
                Err(_) if matches!(selection, TrackSelection::Readable) => continue,
                Err(error) => return Err(error),
            }
        }
        Ok(tracks)
    }

    /// An unspecified source is valid only when exactly one track exists.
    pub fn open_audio_selected(
        &self,
        id: &str,
        source: Option<AudioSource>,
    ) -> io::Result<AudioTrack> {
        let _io = self.io.lock().unwrap();
        reader::scan(&mut io::BufReader::new(self.open_transcript(id)?), id, None)?;
        let tracks =
            self.checked_tracks(id, source.map_or(TrackSelection::All, TrackSelection::Only))?;
        if source.is_none() && tracks.len() > 1 {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "select audio source",
            ));
        }
        tracks
            .into_iter()
            .next()
            .map(|(_, track)| track)
            .ok_or_else(|| io::Error::new(io::ErrorKind::NotFound, "no audio for source"))
    }
}

impl AudioTrack {
    fn open(mut file: File, size: u64, header: u64) -> io::Result<Self> {
        let length = size.checked_sub(header).ok_or_else(invalid)?;
        if length == 0 || length > AUDIO_BYTE_LIMIT as u64 || !length.is_multiple_of(2) {
            return Err(invalid());
        }
        let length = length as u32;
        let rate = if header == PCM_HEADER {
            let mut bytes = [0; 4];
            file.read_exact(&mut bytes)?;
            u32::from_le_bytes(bytes)
        } else {
            let mut bytes = [0; 44];
            file.read_exact(&mut bytes)?;
            let rate = u32::from_le_bytes(bytes[24..28].try_into().unwrap());
            if !matches!(rate, 16_000 | 24_000) || bytes != wav_header(rate, length) {
                return Err(invalid());
            }
            rate
        };
        if !matches!(rate, 16_000 | 24_000) {
            return Err(invalid());
        }
        Ok(Self {
            file,
            rate,
            length,
            header,
        })
    }

    pub(super) fn is_journal(&self) -> bool {
        self.header == PCM_HEADER
    }

    fn verify_size(&self) -> io::Result<()> {
        if self.file.metadata()?.len() != self.header + u64::from(self.length) {
            return Err(invalid());
        }
        Ok(())
    }

    /// Stream a complete WAV from the start, even after previous seeks. The
    /// caller publishes its temporary file only after this operation succeeds.
    pub fn write_to(&mut self, output: &mut impl Write) -> io::Result<()> {
        self.verify_size()?;
        self.file.seek(SeekFrom::Start(self.header))?;
        output.write_all(&wav_header(self.rate, self.length))?;
        let expected = u64::from(self.length);
        if io::copy(&mut (&mut self.file).take(expected), output)? != expected {
            return Err(io::Error::new(
                io::ErrorKind::UnexpectedEof,
                "truncated audio track",
            ));
        }
        self.verify_size()
    }

    /// Offsets refer to PCM bytes, excluding the journal or WAV header.
    /// Reply: LE total PCM length, reserved LE revision, then a standalone WAV.
    pub fn read_chunk(&mut self, offset: u32) -> io::Result<Vec<u8>> {
        if !offset.is_multiple_of(2) || offset >= self.length {
            return Err(io::Error::new(
                io::ErrorKind::InvalidInput,
                "invalid audio offset",
            ));
        }
        self.verify_size()?;
        let count = CHUNK_BYTES.min(self.length - offset);
        self.file
            .seek(SeekFrom::Start(self.header + u64::from(offset)))?;
        let mut bytes = vec![0; 52 + count as usize];
        bytes[..4].copy_from_slice(&self.length.to_le_bytes());
        bytes[8..52].copy_from_slice(&wav_header(self.rate, count));
        self.file.read_exact(&mut bytes[52..])?;
        self.verify_size()?;
        Ok(bytes)
    }
}
