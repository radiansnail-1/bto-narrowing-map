use std::env;
use std::path::PathBuf;
use std::process::ExitCode;
use std::time::Instant;

use bto_map_compiler::{CompileOptions, compile_map_assets, verify_map_dir};

enum Command {
    Help,
    Verify(PathBuf),
    Compile(CompileOptions),
}

fn usage() -> &'static str {
    "Usage: bto-map-compiler [OPTIONS]

Options:
  --input-dir <DIR>              Directory containing subzones.geojson and OSM JSON layers (default: work/geo-raw)
  --out-dir <DIR>                Output directory for compiled map assets (default: public/map)
  --snapshot <FILE>              Path to official-data-snapshot.json (default: data/official-data-snapshot.json if present)
  --verify-dir <DIR>             Validate compiled map assets in DIR and round-trip decode all binaries
  --simplify-tolerance <METERS>  Override Douglas-Peucker base tolerance in metres for building footprints
  --generated-at <YYYY-MM-DD>    Override manifest generatedAt date for deterministic builds
  -h, --help                     Print this help message"
}

fn parse_args() -> Result<Command, String> {
    let mut args = env::args().skip(1);
    let mut input_dir = PathBuf::from("work/geo-raw");
    let mut out_dir = PathBuf::from("public/map");
    let mut snapshot_path: Option<PathBuf> = None;
    let mut verify_dir: Option<PathBuf> = None;
    let mut simplify_tolerance_m: Option<f64> = None;
    let mut generated_at: Option<String> = None;

    while let Some(arg) = args.next() {
        match arg.as_str() {
            "-h" | "--help" => return Ok(Command::Help),
            "--input-dir" => {
                let val = args
                    .next()
                    .ok_or_else(|| "--input-dir requires a directory path".to_string())?;
                input_dir = PathBuf::from(val);
            }
            "--out-dir" => {
                let val = args
                    .next()
                    .ok_or_else(|| "--out-dir requires a directory path".to_string())?;
                out_dir = PathBuf::from(val);
            }
            "--snapshot" => {
                let val = args
                    .next()
                    .ok_or_else(|| "--snapshot requires a file path".to_string())?;
                snapshot_path = Some(PathBuf::from(val));
            }
            "--verify-dir" => {
                let val = args
                    .next()
                    .ok_or_else(|| "--verify-dir requires a directory path".to_string())?;
                verify_dir = Some(PathBuf::from(val));
            }
            "--simplify-tolerance" => {
                let val = args
                    .next()
                    .ok_or_else(|| "--simplify-tolerance requires a numeric value in metres".to_string())?;
                let parsed: f64 = val
                    .parse()
                    .map_err(|_| format!("invalid --simplify-tolerance value: {val}"))?;
                if !parsed.is_finite() || parsed < 0.0 {
                    return Err(format!("--simplify-tolerance must be >= 0, got {val}"));
                }
                simplify_tolerance_m = Some(parsed);
            }
            "--generated-at" => {
                let val = args
                    .next()
                    .ok_or_else(|| "--generated-at requires a YYYY-MM-DD value".to_string())?;
                generated_at = Some(val);
            }
            other => return Err(format!("unknown argument: {other}")),
        }
    }

    if let Some(dir) = verify_dir {
        return Ok(Command::Verify(dir));
    }

    if snapshot_path.is_none() {
        let default_snapshot = PathBuf::from("data/official-data-snapshot.json");
        if default_snapshot.is_file() {
            snapshot_path = Some(default_snapshot);
        }
    }

    Ok(Command::Compile(CompileOptions {
        input_dir,
        out_dir,
        snapshot_path,
        simplify_tolerance_m,
        generated_at,
    }))
}

fn main() -> ExitCode {
    let command = match parse_args() {
        Ok(cmd) => cmd,
        Err(err) => {
            eprintln!("error: {err}\n\n{}", usage());
            return ExitCode::FAILURE;
        }
    };

    let started = Instant::now();
    match command {
        Command::Help => {
            println!("{}", usage());
            ExitCode::SUCCESS
        }
        Command::Verify(dir) => match verify_map_dir(&dir) {
            Ok(report) => {
                let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
                println!(
                    "verified {} in {:.2} ms: {} buildings ({} tiles, {} verts), {} land tris ({} areas), {} green tris, {} lines ({} roads, {} stations), {} places ({} footprints), {:.1} KB total",
                    dir.display(),
                    elapsed_ms,
                    report.buildings,
                    report.building_tiles,
                    report.building_vertices,
                    report.land_triangles,
                    report.areas,
                    report.green_triangles,
                    report.lines,
                    report.roads,
                    report.stations,
                    report.places,
                    report.place_footprints,
                    report.total_bytes as f64 / 1024.0
                );
                ExitCode::SUCCESS
            }
            Err(err) => {
                eprintln!("verify failed for {}: {err}", dir.display());
                ExitCode::FAILURE
            }
        },
        Command::Compile(options) => match compile_map_assets(&options) {
            Ok(report) => {
                let elapsed_ms = started.elapsed().as_secs_f64() * 1000.0;
                println!(
                    "compiled {} -> {} in {:.2} ms: {} buildings ({} tiles, {} verts), {} land tris, {} green tris, {} lines ({} roads, {} stations), {} places ({} footprints), {:.1} KB total",
                    options.input_dir.display(),
                    options.out_dir.display(),
                    elapsed_ms,
                    report.buildings,
                    report.building_tiles,
                    report.building_vertices,
                    report.land_triangles,
                    report.green_triangles,
                    report.lines,
                    report.roads,
                    report.stations,
                    report.amenity_highlights,
                    report.amenity_footprints,
                    report.total_bytes as f64 / 1024.0
                );
                ExitCode::SUCCESS
            }
            Err(err) => {
                eprintln!("compile failed: {err}");
                ExitCode::FAILURE
            }
        },
    }
}
