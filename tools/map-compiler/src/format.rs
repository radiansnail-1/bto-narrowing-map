use std::collections::BTreeMap;

use serde::{Deserialize, Serialize};

use crate::geometry::{Pt, js_round, quant, unquant};

pub const MAP_QUANT: i32 = 1000;
pub const MAP_QUANT_F64: f64 = 1000.0;
pub const SCENE_ORIGIN_LAT: f64 = 1.37;
pub const SCENE_ORIGIN_LON: f64 = 103.87;
pub const SCENE_UNITS_PER_DEGREE: f64 = 85.0;
pub const SCENE_KM_PER_UNIT: f64 = 1.31;
pub const M_PER_UNIT: f64 = SCENE_KM_PER_UNIT * 1000.0;
pub const UNIT2_PER_KM2: f64 = 1.0 / (SCENE_KM_PER_UNIT * SCENE_KM_PER_UNIT);
pub const TILE_SIZE: i32 = 3;
pub const MANIFEST_VERSION: u32 = 2;

pub mod line_class {
    pub const MOTORWAY: u8 = 0;
    pub const TRUNK: u8 = 1;
    pub const PRIMARY: u8 = 2;
    pub const SECONDARY: u8 = 3;
    pub const LINK: u8 = 4;
    pub const RAIL: u8 = 5;
    pub const RUNWAY: u8 = 6;
    pub const COAST: u8 = 7;
    pub const DISTRICT: u8 = 8;
    pub const MAX_CLASS: u8 = 8;
}

pub mod building_kind {
    pub const GENERIC: u8 = 0;
    pub const RESIDENTIAL: u8 = 1;
    pub const COMMERCIAL: u8 = 2;
    pub const INDUSTRIAL: u8 = 3;
    pub const HOUSE: u8 = 4;
    pub const CIVIC: u8 = 5;
    pub const CONSTRUCTION: u8 = 6;
    pub const RETAIL: u8 = 7;
    pub const TRANSPORT: u8 = 8;
    pub const MAX_KIND: u8 = 8;
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MapProjection {
    pub origin_latitude: f64,
    pub origin_longitude: f64,
    pub units_per_degree: f64,
    pub km_per_unit: f64,
    pub quant: i32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MapBounds {
    pub x0: f64,
    pub z0: f64,
    pub x1: f64,
    pub z1: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MapSource {
    pub name: String,
    pub role: String,
    pub url: String,
    pub license: String,
    pub retrieved: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MapTile {
    pub x0: i32,
    pub z0: i32,
    pub x1: i32,
    pub z1: i32,
    pub byte_offset: usize,
    pub byte_length: usize,
    pub count: usize,
    pub max_height_m: i32,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MapArea {
    pub name: String,
    pub x: f64,
    pub z: f64,
    pub area_km2: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct MapFiles {
    pub land: String,
    pub green: String,
    pub buildings: String,
    pub lines: String,
    pub rail: String,
    pub places: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MapManifest {
    pub version: u32,
    pub generated_at: String,
    pub projection: MapProjection,
    pub bounds: MapBounds,
    pub sources: Vec<MapSource>,
    pub height_method: String,
    pub counts: BTreeMap<String, usize>,
    pub tile_size: i32,
    pub tiles: Vec<MapTile>,
    pub areas: Vec<MapArea>,
    pub files: MapFiles,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RailLine {
    #[serde(rename = "ref")]
    pub line_ref: String,
    pub colour: String,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RailStation {
    pub name: String,
    pub x: f64,
    pub z: f64,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct RailData {
    pub lines: Vec<RailLine>,
    pub stations: Vec<RailStation>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PlaceHighlight {
    pub amenity_id: String,
    pub source: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub source_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub distance_m: Option<i64>,
    pub rings: Vec<Vec<Pt>>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub struct PlaceHighlightData {
    pub version: u32,
    pub places: Vec<PlaceHighlight>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct DecodedPolygonMesh {
    pub vertices: Vec<[i16; 2]>,
    pub indices: Vec<u32>,
    pub areas: Option<Vec<u8>>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct BuildingRecord {
    pub ring: Vec<Pt>,
    pub kind: u8,
    pub height_m: f64,
}

#[derive(Debug, Clone, PartialEq)]
pub struct DecodedBuilding {
    pub kind: u8,
    pub height_dm: u16,
    pub ring: Vec<[i16; 2]>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct LineRecord {
    pub cls: u8,
    pub line_ref: u8,
    pub points: Vec<Pt>,
}

#[derive(Debug, Clone, PartialEq)]
pub struct DecodedLine {
    pub cls: u8,
    pub line_ref: u8,
    pub points: Vec<[i16; 2]>,
}

pub fn encode_polygon_mesh(
    positions: &[Pt],
    indices: &[u32],
    areas: Option<&[u8]>,
) -> Result<Vec<u8>, String> {
    if let Some(a) = areas
        && a.len() != positions.len()
    {
        return Err(format!(
            "area count {} does not match vertex count {}",
            a.len(),
            positions.len()
        ));
    }
    let vertex_count =
        u32::try_from(positions.len()).map_err(|_| "vertex count exceeds u32".to_string())?;
    let index_count =
        u32::try_from(indices.len()).map_err(|_| "index count exceeds u32".to_string())?;
    let extra = areas.map_or(0, <[u8]>::len);
    let mut buf = Vec::with_capacity(8 + positions.len() * 4 + indices.len() * 4 + extra);
    buf.extend_from_slice(&vertex_count.to_le_bytes());
    buf.extend_from_slice(&index_count.to_le_bytes());
    for &[x, z] in positions {
        buf.extend_from_slice(&quant(x).to_le_bytes());
        buf.extend_from_slice(&quant(z).to_le_bytes());
    }
    for &idx in indices {
        buf.extend_from_slice(&idx.to_le_bytes());
    }
    if let Some(a) = areas {
        buf.extend_from_slice(a);
    }
    Ok(buf)
}

pub fn decode_polygon_mesh(bytes: &[u8], expect_areas: bool) -> Result<DecodedPolygonMesh, String> {
    if bytes.len() < 8 {
        return Err(format!(
            "polygon mesh truncated: {} bytes (< 8 byte header)",
            bytes.len()
        ));
    }
    let vertex_count = u32::from_le_bytes(bytes[0..4].try_into().unwrap()) as usize;
    let index_count = u32::from_le_bytes(bytes[4..8].try_into().unwrap()) as usize;
    if !index_count.is_multiple_of(3) {
        return Err(format!(
            "polygon mesh index count {index_count} is not a multiple of 3"
        ));
    }
    let pos_bytes = vertex_count
        .checked_mul(4)
        .ok_or_else(|| "polygon mesh vertex byte length overflow".to_string())?;
    let idx_bytes = index_count
        .checked_mul(4)
        .ok_or_else(|| "polygon mesh index byte length overflow".to_string())?;
    let base_len = 8usize
        .checked_add(pos_bytes)
        .and_then(|v| v.checked_add(idx_bytes))
        .ok_or_else(|| "polygon mesh total byte length overflow".to_string())?;
    let expected_len = if expect_areas {
        base_len
            .checked_add(vertex_count)
            .ok_or_else(|| "polygon mesh area byte length overflow".to_string())?
    } else {
        base_len
    };
    if bytes.len() != expected_len {
        return Err(format!(
            "polygon mesh byte length mismatch: actual {} != expected {} (V={vertex_count}, I={index_count}, areas={expect_areas})",
            bytes.len(),
            expected_len
        ));
    }

    let mut vertices = Vec::with_capacity(vertex_count);
    let mut cursor = 8;
    for _ in 0..vertex_count {
        let x = i16::from_le_bytes(bytes[cursor..cursor + 2].try_into().unwrap());
        let z = i16::from_le_bytes(bytes[cursor + 2..cursor + 4].try_into().unwrap());
        vertices.push([x, z]);
        cursor += 4;
    }

    let mut indices = Vec::with_capacity(index_count);
    for _ in 0..index_count {
        let idx = u32::from_le_bytes(bytes[cursor..cursor + 4].try_into().unwrap());
        if (idx as usize) >= vertex_count {
            return Err(format!(
                "polygon mesh index {idx} out of bounds for {vertex_count} vertices"
            ));
        }
        indices.push(idx);
        cursor += 4;
    }

    let areas = if expect_areas {
        Some(bytes[cursor..cursor + vertex_count].to_vec())
    } else {
        None
    };

    Ok(DecodedPolygonMesh {
        vertices,
        indices,
        areas,
    })
}

pub fn encode_buildings_tiles(
    tiles_by_key: &BTreeMap<String, ((i32, i32), Vec<BuildingRecord>)>,
) -> Result<(Vec<u8>, Vec<MapTile>), String> {
    let mut out = Vec::new();
    let mut manifest_tiles = Vec::with_capacity(tiles_by_key.len());

    for ((tx, tz), records) in tiles_by_key.values() {
        let byte_offset = out.len();
        let mut max_h = 0.0_f64;
        for record in records {
            let n = u8::try_from(record.ring.len())
                .map_err(|_| format!("building ring length {} exceeds u8", record.ring.len()))?;
            if n < 3 {
                return Err(format!("building ring has fewer than 3 vertices: {n}"));
            }
            let height_dm = js_round(record.height_m * 10.0).clamp(0.0, 65535.0) as u16;
            out.push(n);
            out.push(record.kind);
            out.extend_from_slice(&height_dm.to_le_bytes());
            for &[x, z] in &record.ring {
                out.extend_from_slice(&quant(x).to_le_bytes());
                out.extend_from_slice(&quant(z).to_le_bytes());
            }
            if record.height_m > max_h {
                max_h = record.height_m;
            }
        }
        let byte_length = out.len() - byte_offset;
        manifest_tiles.push(MapTile {
            x0: tx * TILE_SIZE,
            z0: tz * TILE_SIZE,
            x1: (tx + 1) * TILE_SIZE,
            z1: (tz + 1) * TILE_SIZE,
            byte_offset,
            byte_length,
            count: records.len(),
            max_height_m: js_round(max_h) as i32,
        });
    }

    Ok((out, manifest_tiles))
}

pub fn decode_buildings_tile(bytes: &[u8], tile: &MapTile) -> Result<Vec<DecodedBuilding>, String> {
    let end = tile
        .byte_offset
        .checked_add(tile.byte_length)
        .ok_or_else(|| "tile byte range overflow".to_string())?;
    if end > bytes.len() {
        return Err(format!(
            "tile ({},{}) range {}..{} exceeds buildings.bin size {}",
            tile.x0,
            tile.z0,
            tile.byte_offset,
            end,
            bytes.len()
        ));
    }

    let slice = &bytes[tile.byte_offset..end];
    let mut cursor = 0usize;
    let mut buildings = Vec::with_capacity(tile.count);

    for i in 0..tile.count {
        if cursor + 4 > slice.len() {
            return Err(format!(
                "tile ({},{}) truncated at building {i} header",
                tile.x0, tile.z0
            ));
        }
        let n = slice[cursor] as usize;
        let kind = slice[cursor + 1];
        let height_dm = u16::from_le_bytes(slice[cursor + 2..cursor + 4].try_into().unwrap());
        cursor += 4;
        if n < 3 {
            return Err(format!(
                "tile ({},{}) building {i} has invalid vertex count {n}",
                tile.x0, tile.z0
            ));
        }
        if kind > building_kind::MAX_KIND {
            return Err(format!(
                "tile ({},{}) building {i} has invalid kind {kind}",
                tile.x0, tile.z0
            ));
        }
        let ring_bytes = n * 4;
        if cursor + ring_bytes > slice.len() {
            return Err(format!(
                "tile ({},{}) truncated at building {i} ring ({n} verts)",
                tile.x0, tile.z0
            ));
        }
        let mut ring = Vec::with_capacity(n);
        for _ in 0..n {
            let x = i16::from_le_bytes(slice[cursor..cursor + 2].try_into().unwrap());
            let z = i16::from_le_bytes(slice[cursor + 2..cursor + 4].try_into().unwrap());
            ring.push([x, z]);
            cursor += 4;
        }
        buildings.push(DecodedBuilding {
            kind,
            height_dm,
            ring,
        });
    }

    if cursor != slice.len() {
        return Err(format!(
            "tile ({},{}) has {} trailing unread bytes",
            tile.x0,
            tile.z0,
            slice.len() - cursor
        ));
    }

    Ok(buildings)
}

pub fn encode_lines(lines: &[LineRecord]) -> Result<Vec<u8>, String> {
    let total_bytes: usize = lines.iter().map(|l| 4 + l.points.len() * 4).sum();
    let mut out = Vec::with_capacity(total_bytes);
    for line in lines {
        let n = u16::try_from(line.points.len())
            .map_err(|_| format!("line length {} exceeds u16", line.points.len()))?;
        if n < 2 {
            return Err(format!("line has fewer than 2 points: {n}"));
        }
        out.push(line.cls);
        out.push(line.line_ref);
        out.extend_from_slice(&n.to_le_bytes());
        for &[x, z] in &line.points {
            out.extend_from_slice(&quant(x).to_le_bytes());
            out.extend_from_slice(&quant(z).to_le_bytes());
        }
    }
    Ok(out)
}

pub fn decode_lines(bytes: &[u8]) -> Result<Vec<DecodedLine>, String> {
    let mut cursor = 0usize;
    let mut out = Vec::new();
    while cursor < bytes.len() {
        if cursor + 4 > bytes.len() {
            return Err(format!(
                "lines.bin has {} trailing bytes at offset {cursor}",
                bytes.len() - cursor
            ));
        }
        let cls = bytes[cursor];
        let line_ref = bytes[cursor + 1];
        let n = u16::from_le_bytes(bytes[cursor + 2..cursor + 4].try_into().unwrap()) as usize;
        cursor += 4;
        if cls > line_class::MAX_CLASS {
            return Err(format!("invalid line class {cls} at offset {}", cursor - 4));
        }
        if n < 2 {
            return Err(format!(
                "invalid line vertex count {n} at offset {}",
                cursor - 4
            ));
        }
        let pts_bytes = n * 4;
        if cursor + pts_bytes > bytes.len() {
            return Err(format!(
                "lines.bin truncated at offset {cursor} (needed {pts_bytes} bytes)"
            ));
        }
        let mut points = Vec::with_capacity(n);
        for _ in 0..n {
            let x = i16::from_le_bytes(bytes[cursor..cursor + 2].try_into().unwrap());
            let z = i16::from_le_bytes(bytes[cursor + 2..cursor + 4].try_into().unwrap());
            points.push([x, z]);
            cursor += 4;
        }
        out.push(DecodedLine {
            cls,
            line_ref,
            points,
        });
    }
    Ok(out)
}

pub fn unquant_point(p: [i16; 2]) -> Pt {
    [unquant(p[0]), unquant(p[1])]
}
