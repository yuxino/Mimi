//! Assemble previously obtained lab inputs for a local, offline test machine.
use mimi_offline_caption_lab::manager::bundle_cache;
use std::path::Path;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let args: Vec<_> = std::env::args_os().skip(1).collect();
    let [source, output] = args.as_slice() else {
        return Err("usage: bundle <verified cache directory> <new pack file>".into());
    };
    bundle_cache(Path::new(source), Path::new(output))?;
    println!("Local test bundle verified and written.");
    Ok(())
}
