use crate::session_history::AudioTrack;
use std::io::{self, Write};

/// Production audio always stays on disk. Only the small, credential-free
/// UI test scene supplies an already encoded WAV.
pub(crate) enum Recording {
    Track(AudioTrack),
    Fixture(Vec<u8>),
}

impl Recording {
    pub fn write_to(&mut self, output: &mut impl Write) -> io::Result<()> {
        match self {
            Self::Track(track) => track.write_to(output),
            Self::Fixture(wav) => output.write_all(wav),
        }
    }

    pub fn playback_chunk(&mut self, offset: u32, revision: u32) -> io::Result<Vec<u8>> {
        let mut chunk = match self {
            Self::Track(track) => track.read_chunk(offset)?,
            Self::Fixture(wav) => {
                if offset != 0 || wav.len() <= 44 {
                    return Err(io::ErrorKind::InvalidInput.into());
                }
                let mut packet = Vec::with_capacity(wav.len() + 8);
                packet.extend_from_slice(&((wav.len() - 44) as u32).to_le_bytes());
                packet.extend_from_slice(&[0; 4]);
                packet.extend_from_slice(wav);
                packet
            }
        };
        // The first word is the full PCM length, followed by the session
        // revision and a standalone WAV containing only this preview window.
        chunk[4..8].copy_from_slice(&revision.to_le_bytes());
        Ok(chunk)
    }
}
