use std::collections::{BTreeMap, HashMap, HashSet};
use std::f64::consts::PI;
use std::fs;
use std::path::{Path, PathBuf};
use std::time::{SystemTime, UNIX_EPOCH};

use serde::{Deserialize, Serialize};

use crate::format::{
    BuildingRecord, LineRecord, MANIFEST_VERSION, MAP_QUANT, MAP_QUANT_F64, M_PER_UNIT, MapArea,
    MapBounds, MapFiles, MapManifest, MapProjection, MapSource, PlaceHighlight,
    PlaceHighlightData, RailData, RailLine, RailStation, SCENE_KM_PER_UNIT, SCENE_ORIGIN_LAT,
    SCENE_ORIGIN_LON, SCENE_UNITS_PER_DEGREE, TILE_SIZE, UNIT2_PER_KM2, building_kind,
    decode_buildings_tile, decode_lines, decode_polygon_mesh, encode_buildings_tiles, encode_lines,
    encode_polygon_mesh, line_class,
};
use crate::geometry::{
    LandMask, LandPolygon, Pt, centroid, chain_edges, chain_rings, dedupe_consecutive,
    extract_land_boundary_edges, hash01, js_round, point_in_ring, project, quant, signed_area,
    simplify, simplify_ring, split_by_mask, triangulate_polygon, unquant,
};

const MIN_BUILDING_M2: f64 = 60.0;

const HDB_TOWNS: &[&str] = &[
    "ANG MO KIO",
    "BEDOK",
    "BISHAN",
    "BUKIT BATOK",
    "BUKIT MERAH",
    "BUKIT PANJANG",
    "CHOA CHU KANG",
    "CLEMENTI",
    "GEYLANG",
    "HOUGANG",
    "JURONG EAST",
    "JURONG WEST",
    "KALLANG",
    "MARINE PARADE",
    "PASIR RIS",
    "PUNGGOL",
    "QUEENSTOWN",
    "SEMBAWANG",
    "SENGKANG",
    "SERANGOON",
    "TAMPINES",
    "TOA PAYOH",
    "WOODLANDS",
    "YISHUN",
    "TENGAH",
];

const CBD_AREAS: &[&str] = &[
    "DOWNTOWN CORE",
    "ORCHARD",
    "MUSEUM",
    "ROCHOR",
    "SINGAPORE RIVER",
    "OUTRAM",
    "NEWTON",
    "NOVENA",
    "RIVER VALLEY",
    "MARINA SOUTH",
    "STRAITS VIEW",
];

const EXCLUDED_BUILDING_TYPES: &[&str] = &[
    "roof",
    "garage",
    "garages",
    "shed",
    "hut",
    "shelter",
    "carport",
    "parking",
    "service",
    "storage_tank",
    "kiosk",
    "toilets",
    "ruins",
    "greenhouse",
    "no",
    "bridge",
    "grandstand",
];

const LANDMARK_EXCLUSIONS: [(f64, f64, f64); 4] = [
    (1.2836, 103.8607, 190.0),
    (1.2893, 103.8632, 90.0),
    (1.2899, 103.8556, 120.0),
    (1.2868, 103.8545, 35.0),
];

const OPEN_RAIL_LINES: &[&str] = &["NSL", "EWL", "NEL", "CCL", "DTL", "TEL", "SKLRT"];

const STOP_WORDS: &[&str] = &[
    "singapore",
    "the",
    "at",
    "and",
    "of",
    "blk",
    "block",
    "street",
    "road",
    "avenue",
    "lorong",
    "market",
    "food",
    "hawker",
    "centre",
    "center",
    "school",
    "community",
    "club",
    "sports",
    "facilities",
    "hospital",
    "polyclinic",
    "clinic",
    "park",
    "mall",
    "station",
    "mrt",
];

#[derive(Debug, Clone)]
pub struct CompileOptions {
    pub input_dir: PathBuf,
    pub out_dir: PathBuf,
    pub snapshot_path: Option<PathBuf>,
    pub simplify_tolerance_m: Option<f64>,
    pub generated_at: Option<String>,
}

#[derive(Debug, Clone)]
pub struct CompileReport {
    pub land_polygons: usize,
    pub land_vertices: usize,
    pub land_triangles: usize,
    pub green_polygons: usize,
    pub green_triangles: usize,
    pub buildings: usize,
    pub building_tiles: usize,
    pub building_vertices: usize,
    pub lines: usize,
    pub roads: usize,
    pub rail_ways: usize,
    pub stations: usize,
    pub amenity_highlights: usize,
    pub amenity_footprints: usize,
    pub total_bytes: usize,
}

#[derive(Debug, Clone)]
pub struct VerifyReport {
    pub total_bytes: usize,
    pub land_vertices: usize,
    pub land_triangles: usize,
    pub green_vertices: usize,
    pub green_triangles: usize,
    pub building_tiles: usize,
    pub buildings: usize,
    pub building_vertices: usize,
    pub lines: usize,
    pub roads: usize,
    pub rail_lines: usize,
    pub stations: usize,
    pub places: usize,
    pub place_footprints: usize,
    pub areas: usize,
}

#[derive(Debug, Deserialize)]
struct OsmGeometryPoint {
    lat: f64,
    lon: f64,
}

#[derive(Debug, Deserialize)]
struct OsmMember {
    #[serde(rename = "type")]
    member_type: String,
    #[serde(rename = "ref")]
    member_ref: i64,
    #[serde(default)]
    role: String,
    geometry: Option<Vec<OsmGeometryPoint>>,
}

#[derive(Debug, Deserialize)]
struct OsmElement {
    #[serde(rename = "type")]
    element_type: String,
    id: i64,
    #[serde(default)]
    tags: HashMap<String, String>,
    lat: Option<f64>,
    lon: Option<f64>,
    center: Option<OsmGeometryPoint>,
    geometry: Option<Vec<OsmGeometryPoint>>,
    members: Option<Vec<OsmMember>>,
}

#[derive(Debug, Deserialize, Default)]
struct OsmResponse {
    #[serde(default)]
    elements: Vec<OsmElement>,
}

#[derive(Debug, Deserialize)]
struct SubzoneCollection {
    features: Vec<SubzoneFeature>,
}

#[derive(Debug, Deserialize)]
struct SubzoneFeature {
    properties: SubzoneProperties,
    geometry: SubzoneGeometry,
}

#[derive(Debug, Deserialize)]
struct SubzoneProperties {
    #[serde(rename = "PLN_AREA_N")]
    pln_area_n: String,
}

#[derive(Debug, Deserialize)]
#[serde(tag = "type")]
enum SubzoneGeometry {
    Polygon { coordinates: Vec<Vec<Vec<f64>>> },
    MultiPolygon { coordinates: Vec<Vec<Vec<Vec<f64>>>> },
}

#[derive(Debug, Deserialize, Default)]
struct SnapshotFile {
    #[serde(default)]
    amenities: Vec<SnapshotAmenity>,
}

#[derive(Debug, Deserialize)]
struct SnapshotAmenity {
    id: String,
    category: String,
    name: String,
    coordinates: Option<SnapshotCoords>,
}

#[derive(Debug, Deserialize)]
struct SnapshotCoords {
    latitude: f64,
    longitude: f64,
}

pub fn classify_building(tags: &HashMap<String, String>) -> u8 {
    let b = tags.get("building").map_or("yes", String::as_str);
    match b {
        "residential" | "apartments" | "dormitory" => building_kind::RESIDENTIAL,
        "house" | "terrace" | "semidetached_house" | "detached" | "bungalow" | "villa" => {
            building_kind::HOUSE
        }
        "commercial" | "office" | "hotel" => building_kind::COMMERCIAL,
        "industrial" | "warehouse" | "manufacture" | "factory" | "hangar" => {
            building_kind::INDUSTRIAL
        }
        "retail" | "mall" | "supermarket" => building_kind::RETAIL,
        "school" | "public" | "university" | "college" | "hospital" | "temple" | "church"
        | "mosque" | "civic" | "government" | "kindergarten" | "religious" | "stadium"
        | "sports_centre" => building_kind::CIVIC,
        "construction" => building_kind::CONSTRUCTION,
        "train_station" | "transportation" | "bus_station" => building_kind::TRANSPORT,
        _ => building_kind::GENERIC,
    }
}

pub fn parse_metres(value: Option<&str>) -> Option<f64> {
    let raw = value?;
    let mut cleaned = String::new();
    let mut saw_dot = false;
    for ch in raw.chars() {
        if ch.is_ascii_digit() {
            cleaned.push(ch);
        } else if ch == '.' {
            if saw_dot {
                break;
            }
            saw_dot = true;
            cleaned.push(ch);
        }
    }
    if cleaned.is_empty() || cleaned == "." {
        return None;
    }
    let n: f64 = cleaned.parse().ok()?;
    (n.is_finite() && n > 0.0).then_some(n)
}

pub fn height_metres(
    id: i64,
    tags: &HashMap<String, String>,
    kind: u8,
    area_m2: f64,
    area_name: &str,
) -> f64 {
    if let Some(tagged) = parse_metres(tags.get("height").map(String::as_str)) {
        return tagged.min(300.0);
    }
    if let Some(levels) = parse_metres(tags.get("building:levels").map(String::as_str)) {
        let storey = if kind == building_kind::COMMERCIAL {
            3.6
        } else if kind == building_kind::HOUSE {
            3.2
        } else {
            3.0
        };
        return (levels * storey + 1.5).min(300.0);
    }
    let h = hash01(id);
    let cbd = CBD_AREAS.contains(&area_name);
    let hdb_town = HDB_TOWNS.contains(&area_name);
    match kind {
        building_kind::RESIDENTIAL => {
            if area_m2 > 500.0 {
                (10.0 + (h * 7.0).floor()) * 2.9
            } else if area_m2 > 200.0 {
                (4.0 + (h * 6.0).floor()) * 2.9
            } else {
                (2.0 + (h * 3.0).floor()) * 3.0
            }
        }
        building_kind::HOUSE => (2.0 + if h > 0.7 { 1.0 } else { 0.0 }) * 3.2,
        building_kind::INDUSTRIAL => (2.0 + (h * 4.0).floor()) * 4.5,
        building_kind::COMMERCIAL => {
            if cbd {
                (12.0 + (h * 28.0).floor()) * 3.6
            } else {
                (4.0 + (h * 8.0).floor()) * 3.6
            }
        }
        building_kind::RETAIL => (2.0 + (h * 3.0).floor()) * 4.0,
        building_kind::CIVIC => (3.0 + (h * 3.0).floor()) * 3.6,
        building_kind::CONSTRUCTION | building_kind::TRANSPORT => 6.0,
        _ => {
            if cbd && area_m2 > 800.0 {
                (8.0 + (h * 20.0).floor()) * 3.6
            } else if hdb_town && (600.0..=3200.0).contains(&area_m2) {
                (9.0 + (h * 7.0).floor()) * 2.9
            } else if area_m2 < 120.0 {
                (1.0 + (h * 2.0).floor()) * 3.2
            } else if area_m2 < 400.0 {
                (2.0 + (h * 3.0).floor()) * 3.2
            } else if area_m2 < 1200.0 {
                (3.0 + (h * 4.0).floor()) * 3.2
            } else {
                (4.0 + (h * 5.0).floor()) * 3.2
            }
        }
    }
}

fn element_rings(element: &OsmElement) -> Vec<Vec<Pt>> {
    if element.element_type == "way"
        && let Some(geom) = &element.geometry
    {
        let pts: Vec<Pt> = geom.iter().map(|p| project(p.lon, p.lat)).collect();
        let ring = dedupe_consecutive(&pts);
        return if ring.len() >= 3 {
            vec![ring]
        } else {
            Vec::new()
        };
    }
    if element.element_type == "relation"
        && let Some(members) = &element.members
    {
        let outers: Vec<Vec<Pt>> = members
            .iter()
            .filter(|m| m.member_type == "way" && (m.role == "outer" || m.role.is_empty()))
            .filter_map(|m| m.geometry.as_ref())
            .map(|g| g.iter().map(|p| project(p.lon, p.lat)).collect())
            .collect();
        return chain_rings(outers)
            .into_iter()
            .map(|r| dedupe_consecutive(&r))
            .filter(|r| r.len() >= 3)
            .collect();
    }
    Vec::new()
}

fn element_holes(element: &OsmElement) -> Vec<Vec<Pt>> {
    if element.element_type != "relation" {
        return Vec::new();
    }
    let Some(members) = &element.members else {
        return Vec::new();
    };
    let inners: Vec<Vec<Pt>> = members
        .iter()
        .filter(|m| m.member_type == "way" && m.role == "inner")
        .filter_map(|m| m.geometry.as_ref())
        .map(|g| g.iter().map(|p| project(p.lon, p.lat)).collect())
        .collect();
    chain_rings(inners)
        .into_iter()
        .map(|r| dedupe_consecutive(&r))
        .filter(|r| r.len() >= 3)
        .collect()
}

fn is_word_byte(b: u8) -> bool {
    b.is_ascii_alphanumeric() || b == b'_'
}

fn normalize_name_words(name: &str) -> Vec<String> {
    let lower = name.to_lowercase();
    let bytes = lower.as_bytes();
    let mut expanded = String::with_capacity(lower.len() + 8);
    let mut i = 0usize;
    while i < bytes.len() {
        let prev_is_word = i > 0 && is_word_byte(bytes[i - 1]);
        if !prev_is_word && lower[i..].starts_with("st") {
            let after_st = i + 2;
            if after_st < bytes.len()
                && bytes[after_st] == b'.'
                && after_st + 1 < bytes.len()
                && is_word_byte(bytes[after_st + 1])
            {
                expanded.push_str("saint");
                i += 3;
                continue;
            }
            if after_st == bytes.len() || !is_word_byte(bytes[after_st]) {
                expanded.push_str("saint");
                i += 2;
                continue;
            }
        }
        let ch = lower[i..].chars().next().unwrap();
        expanded.push(ch);
        i += ch.len_utf8();
    }

    let mut clean = String::with_capacity(expanded.len());
    for ch in expanded.chars() {
        if ch.is_ascii_lowercase() || ch.is_ascii_digit() {
            clean.push(ch);
        } else {
            clean.push(' ');
        }
    }

    clean
        .split_whitespace()
        .filter(|w| {
            w.len() > 1 && !STOP_WORDS.contains(w) && !w.chars().all(|c| c.is_ascii_digit())
        })
        .map(String::from)
        .collect()
}

pub fn name_score(a: &str, b: &str) -> f64 {
    let aa: HashSet<String> = normalize_name_words(a).into_iter().collect();
    let bb: HashSet<String> = normalize_name_words(b).into_iter().collect();
    if aa.is_empty() || bb.is_empty() {
        return 0.0;
    }
    let mut overlap = 0usize;
    for token in &aa {
        if bb.contains(token)
            || bb.iter().any(|other| {
                token.len() > 4
                    && other.len() > 4
                    && (token.starts_with(other.as_str()) || other.starts_with(token.as_str()))
            })
        {
            overlap += 1;
        }
    }
    overlap as f64 / aa.len().min(bb.len()) as f64
}

fn relevant_amenity(category: &str, tags: &HashMap<String, String>) -> bool {
    let keys = [
        "amenity",
        "leisure",
        "building",
        "shop",
        "healthcare",
        "railway",
        "public_transport",
    ];
    let values: Vec<&str> = keys
        .iter()
        .filter_map(|k| tags.get(*k).map(String::as_str))
        .filter(|v| !v.is_empty())
        .collect();
    match category {
        "hawker" => {
            values
                .iter()
                .any(|v| matches!(*v, "food_court" | "marketplace"))
                || tags.get("name").is_some_and(|n| {
                    let lower = n.to_lowercase();
                    lower.contains("hawker")
                        || lower.contains("market")
                        || lower.contains("food centre")
                })
        }
        "park" => values
            .iter()
            .any(|v| matches!(*v, "park" | "garden" | "nature_reserve" | "playground")),
        "sports" => values.iter().any(|v| {
            matches!(
                *v,
                "sports_centre"
                    | "stadium"
                    | "pitch"
                    | "track"
                    | "fitness_centre"
                    | "swimming_pool"
                    | "school"
                    | "college"
                    | "community_centre"
            )
        }),
        "school" => values
            .iter()
            .any(|v| matches!(*v, "school" | "college" | "kindergarten" | "university")),
        "shopping" => values
            .iter()
            .any(|v| matches!(*v, "mall" | "retail" | "commercial" | "supermarket")),
        "healthcare" => values
            .iter()
            .any(|v| matches!(*v, "hospital" | "clinic" | "doctors" | "healthcare")),
        "mrt" => values.iter().any(|v| {
            matches!(
                *v,
                "station" | "subway_entrance" | "train_station" | "transportation"
            )
        }),
        _ => false,
    }
}

fn fallback_rings(amenity: &SnapshotAmenity) -> Vec<Vec<Pt>> {
    let coords = amenity.coordinates.as_ref().unwrap();
    let centre = project(coords.longitude, coords.latitude);
    let radius = match amenity.category.as_str() {
        "park" => 0.065,
        "mrt" => 0.045,
        _ => 0.052,
    };
    let count: usize = match amenity.category.as_str() {
        "mrt" => 4,
        "shopping" | "healthcare" => 8,
        _ => 10,
    };
    let rotation = if amenity.category == "mrt" {
        PI / 4.0
    } else {
        PI / count as f64
    };
    let ring = (0..count)
        .map(|i| {
            let angle = rotation + (i as f64 / count as f64) * PI * 2.0;
            [
                centre[0] + angle.cos() * radius,
                centre[1] + angle.sin() * radius,
            ]
        })
        .collect();
    vec![ring]
}

fn round_4(v: f64) -> f64 {
    js_round(v * 10000.0) / 10000.0
}

fn utc_today_iso() -> String {
    let secs = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map_or(0, |d| d.as_secs()) as i64;
    let z = secs.div_euclid(86_400) + 719_468;
    let era = z.div_euclid(146_097);
    let doe = (z - era * 146_097) as u64;
    let yoe = (doe - doe / 1460 + doe / 36524 - doe / 146_096) / 365;
    let y = yoe as i64 + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    let year = if m <= 2 { y + 1 } else { y };
    format!("{year:04}-{m:02}-{d:02}")
}

fn read_json_optional<T: for<'de> Deserialize<'de> + Default>(path: &Path) -> Result<T, String> {
    if !path.exists() {
        return Ok(T::default());
    }
    let raw = fs::read_to_string(path)
        .map_err(|e| format!("failed to read {}: {e}", path.display()))?;
    serde_json::from_str(&raw).map_err(|e| format!("failed to parse {}: {e}", path.display()))
}

fn read_json_required<T: for<'de> Deserialize<'de>>(path: &Path) -> Result<T, String> {
    let raw = fs::read_to_string(path)
        .map_err(|e| format!("failed to read {}: {e}", path.display()))?;
    serde_json::from_str(&raw).map_err(|e| format!("failed to parse {}: {e}", path.display()))
}

fn serialize_pretty_indent_1<T: Serialize>(value: &T) -> Result<String, String> {
    let mut buf = Vec::new();
    let formatter = serde_json::ser::PrettyFormatter::with_indent(b" ");
    let mut ser = serde_json::Serializer::with_formatter(&mut buf, formatter);
    value
        .serialize(&mut ser)
        .map_err(|e| format!("failed to serialize manifest JSON: {e}"))?;
    String::from_utf8(buf).map_err(|e| format!("invalid UTF-8 in manifest JSON: {e}"))
}

pub fn simplify_building_ring(raw_ring: &[Pt], simplify_tolerance_m: Option<f64>) -> Vec<Pt> {
    let (t0, t1, t2, t3) = match simplify_tolerance_m {
        Some(meters) => {
            let base = (meters / M_PER_UNIT).max(0.0);
            (base, base.max(0.004), base.max(0.008), base.max(0.016))
        }
        None => (0.0018, 0.004, 0.008, 0.016),
    };
    let mut ring = simplify_ring(raw_ring, t0);
    if ring.len() > 14 {
        ring = simplify_ring(raw_ring, t1);
    }
    if ring.len() > 24 {
        ring = simplify_ring(raw_ring, t2);
    }
    if ring.len() > 32 {
        ring = simplify_ring(raw_ring, t3);
        ring.truncate(32);
    }
    if signed_area(&ring) < 0.0 {
        ring.reverse();
    }
    ring
}

pub fn compile_map_assets(options: &CompileOptions) -> Result<CompileReport, String> {
    let subzones_path = options.input_dir.join("subzones.geojson");
    let subzones: SubzoneCollection = read_json_required(&subzones_path)?;
    if subzones.features.is_empty() {
        return Err(format!(
            "no subzone features found in {}",
            subzones_path.display()
        ));
    }

    let mut area_name_set: HashSet<String> = HashSet::new();
    for feature in &subzones.features {
        area_name_set.insert(feature.properties.pln_area_n.clone());
    }
    let mut area_names: Vec<String> = area_name_set.into_iter().collect();
    area_names.sort();
    let area_index: HashMap<String, usize> = area_names
        .iter()
        .enumerate()
        .map(|(idx, name)| (name.clone(), idx))
        .collect();

    let mut land_polygons: Vec<LandPolygon> = Vec::new();
    for feature in &subzones.features {
        let area = area_index[&feature.properties.pln_area_n];
        let polygons: Vec<&Vec<Vec<Vec<f64>>>> = match &feature.geometry {
            SubzoneGeometry::Polygon { coordinates } => vec![coordinates],
            SubzoneGeometry::MultiPolygon { coordinates } => coordinates.iter().collect(),
        };
        for polygon in polygons {
            let rings: Vec<Vec<Pt>> = polygon
                .iter()
                .map(|ring| {
                    let pts: Vec<Pt> = ring
                        .iter()
                        .filter(|c| c.len() >= 2)
                        .map(|c| {
                            let p = project(c[0], c[1]);
                            [unquant(quant(p[0])), unquant(quant(p[1]))]
                        })
                        .collect();
                    dedupe_consecutive(&pts)
                })
                .collect();
            if rings.is_empty() || rings[0].len() < 3 {
                continue;
            }
            let outer = rings[0].clone();
            let holes: Vec<Vec<Pt>> = rings
                .into_iter()
                .skip(1)
                .filter(|r| r.len() >= 3)
                .collect();
            land_polygons.push(LandPolygon { area, outer, holes });
        }
    }

    if land_polygons.is_empty() {
        return Err("no valid land polygons produced from subzones.geojson".to_string());
    }

    let mut bx0 = f64::INFINITY;
    let mut bx1 = f64::NEG_INFINITY;
    let mut bz0 = f64::INFINITY;
    let mut bz1 = f64::NEG_INFINITY;
    for poly in &land_polygons {
        for &[x, z] in &poly.outer {
            bx0 = bx0.min(x);
            bx1 = bx1.max(x);
            bz0 = bz0.min(z);
            bz1 = bz1.max(z);
        }
    }

    let mut mask = LandMask::new(bx0 - 1.0, bz0 - 1.0, bx1 + 1.0, bz1 + 1.0);
    for poly in &land_polygons {
        mask.paint(&poly.outer, &poly.holes, (poly.area + 1) as u8);
    }
    let near_land = mask.dilated(6);

    let (coast_edges, district_edges) = extract_land_boundary_edges(&land_polygons);
    let coast_lines: Vec<Vec<Pt>> = chain_edges(&coast_edges)
        .into_iter()
        .map(|l| simplify(&l, 0.003))
        .filter(|l| l.len() >= 2)
        .collect();
    let district_lines: Vec<Vec<Pt>> = chain_edges(&district_edges)
        .into_iter()
        .map(|l| simplify(&l, 0.004))
        .filter(|l| l.len() >= 2)
        .collect();

    let mut land_positions: Vec<Pt> = Vec::new();
    let mut land_indices: Vec<u32> = Vec::new();
    let mut land_areas: Vec<u8> = Vec::new();
    let mut area_accum: Vec<(f64, f64, f64)> = vec![(0.0, 0.0, 0.0); area_names.len()];

    for poly in &land_polygons {
        let outer = simplify_ring(&poly.outer, 0.002);
        let holes: Vec<Vec<Pt>> = poly
            .holes
            .iter()
            .map(|h| simplify_ring(h, 0.002))
            .filter(|h| h.len() >= 3)
            .collect();
        let triangles = triangulate_polygon(&outer, &holes);
        let base = land_positions.len() as u32;
        let mut flat: Vec<Pt> = Vec::with_capacity(
            outer.len() + holes.iter().map(Vec::len).sum::<usize>(),
        );
        for &pt in &outer {
            land_positions.push(pt);
            land_areas.push(poly.area as u8);
            flat.push(pt);
        }
        for hole in &holes {
            for &pt in hole {
                land_positions.push(pt);
                land_areas.push(poly.area as u8);
                flat.push(pt);
            }
        }
        for [a, b, c] in triangles {
            land_indices.push(base + a as u32);
            land_indices.push(base + b as u32);
            land_indices.push(base + c as u32);
            let w = signed_area(&[flat[a], flat[b], flat[c]]).abs();
            let acc = &mut area_accum[poly.area];
            acc.0 += ((flat[a][0] + flat[b][0] + flat[c][0]) / 3.0) * w;
            acc.1 += ((flat[a][1] + flat[b][1] + flat[c][1]) / 3.0) * w;
            acc.2 += w;
        }
    }

    let snapshot: SnapshotFile = if let Some(path) = &options.snapshot_path {
        read_json_optional(path)?
    } else {
        let fallback_in_input = options.input_dir.join("official-data-snapshot.json");
        if fallback_in_input.exists() {
            read_json_optional(&fallback_in_input)?
        } else {
            SnapshotFile::default()
        }
    };

    struct FallbackCandidate {
        name: Option<String>,
        ring: Vec<Pt>,
    }

    let fallback_amenity_anchors: Vec<(String, Pt)> = snapshot
        .amenities
        .iter()
        .filter_map(|a| {
            a.coordinates
                .as_ref()
                .map(|c| (a.id.clone(), project(c.longitude, c.latitude)))
        })
        .collect();
    let mut fallback_building_candidates: HashMap<String, Vec<FallbackCandidate>> = HashMap::new();

    let landmark_centres: Vec<(Pt, f64)> = LANDMARK_EXCLUSIONS
        .iter()
        .map(|&(lat, lon, r)| (project(lon, lat), r / M_PER_UNIT))
        .collect();

    let mut building_files: Vec<PathBuf> = Vec::new();
    let buildings_dir = options.input_dir.join("buildings");
    if buildings_dir.is_dir() {
        let mut entries: Vec<PathBuf> = fs::read_dir(&buildings_dir)
            .map_err(|e| format!("failed to read {}: {e}", buildings_dir.display()))?
            .filter_map(Result::ok)
            .map(|e| e.path())
            .filter(|p| p.extension().and_then(|s| s.to_str()) == Some("json"))
            .collect();
        entries.sort();
        building_files.extend(entries);
    } else if options.input_dir.join("buildings.json").is_file() {
        building_files.push(options.input_dir.join("buildings.json"));
    }

    let mut buildings_by_tile: BTreeMap<String, ((i32, i32), Vec<BuildingRecord>)> =
        BTreeMap::new();
    let mut seen_buildings: HashSet<i64> = HashSet::new();
    let mut kept_buildings = 0usize;
    let mut tagged_height = 0usize;
    let mut tagged_levels = 0usize;
    let mut building_vertices = 0usize;

    for file in &building_files {
        let data: OsmResponse = read_json_required(file)?;
        for element in data.elements {
            if !seen_buildings.insert(element.id) {
                continue;
            }
            let building_val = element.tags.get("building").map_or("yes", String::as_str);
            if EXCLUDED_BUILDING_TYPES.contains(&building_val)
                || element
                    .tags
                    .get("building:part")
                    .is_some_and(|v| !v.is_empty())
            {
                continue;
            }
            let raw_rings = element_rings(&element);
            let raw_holes = element_holes(&element);
            for raw_ring in raw_rings {
                let area_m2 = signed_area(&raw_ring).abs() * M_PER_UNIT * M_PER_UNIT;
                if (300.0..=60_000.0).contains(&area_m2) {
                    for (amenity_id, anchor) in &fallback_amenity_anchors {
                        if point_in_ring(*anchor, &raw_ring)
                            && !raw_holes.iter().any(|h| point_in_ring(*anchor, h))
                        {
                            let name = element
                                .tags
                                .get("name")
                                .filter(|s| !s.is_empty())
                                .or_else(|| element.tags.get("name:en").filter(|s| !s.is_empty()))
                                .cloned();
                            fallback_building_candidates
                                .entry(amenity_id.clone())
                                .or_default()
                                .push(FallbackCandidate {
                                    name,
                                    ring: raw_ring.clone(),
                                });
                        }
                    }
                }
                if area_m2 < MIN_BUILDING_M2 {
                    continue;
                }
                let c = centroid(&raw_ring);
                let area_code = mask.at(c);
                if area_code == 0 {
                    continue;
                }
                if landmark_centres
                    .iter()
                    .any(|(lp, r)| (c[0] - lp[0]).hypot(c[1] - lp[1]) < *r)
                {
                    continue;
                }
                let ring = simplify_building_ring(&raw_ring, options.simplify_tolerance_m);
                if ring.len() < 3 {
                    continue;
                }
                let kind = classify_building(&element.tags);
                let area_name = &area_names[(area_code - 1) as usize];
                let height_m = height_metres(element.id, &element.tags, kind, area_m2, area_name);
                if element.tags.get("height").is_some_and(|v| !v.is_empty()) {
                    tagged_height += 1;
                } else if element
                    .tags
                    .get("building:levels")
                    .is_some_and(|v| !v.is_empty())
                {
                    tagged_levels += 1;
                }
                let tx = (c[0] / TILE_SIZE as f64).floor() as i32;
                let tz = (c[1] / TILE_SIZE as f64).floor() as i32;
                let key = format!("{tx},{tz}");
                building_vertices += ring.len();
                buildings_by_tile
                    .entry(key)
                    .or_insert_with(|| ((tx, tz), Vec::new()))
                    .1
                    .push(BuildingRecord {
                        ring,
                        kind,
                        height_m,
                    });
                kept_buildings += 1;
            }
        }
    }

    let mut lines: Vec<LineRecord> = Vec::new();
    let mut road_count = 0usize;

    let roads_data: OsmResponse = read_json_optional(&options.input_dir.join("roads.json"))?;
    for way in roads_data.elements {
        let Some(geom) = way.geometry else {
            continue;
        };
        let Some(highway) = way.tags.get("highway").map(String::as_str) else {
            continue;
        };
        let cls = match highway {
            "motorway" => line_class::MOTORWAY,
            "trunk" => line_class::TRUNK,
            "primary" => line_class::PRIMARY,
            "secondary" => line_class::SECONDARY,
            "motorway_link" | "trunk_link" => line_class::LINK,
            _ => continue,
        };
        let projected: Vec<Pt> = geom.iter().map(|p| project(p.lon, p.lat)).collect();
        let points = simplify(&dedupe_consecutive(&projected), 0.002);
        for run in split_by_mask(&points, &near_land) {
            lines.push(LineRecord {
                cls,
                line_ref: 0,
                points: run,
            });
            road_count += 1;
        }
    }

    let mut rail_refs: Vec<String> = Vec::new();
    let mut rail_colours: HashMap<String, String> = HashMap::new();
    let mut seen_rail_ways: HashSet<i64> = HashSet::new();
    let mrt_data: OsmResponse = read_json_optional(&options.input_dir.join("mrt.json"))?;
    for relation in mrt_data.elements {
        let line_ref = relation.tags.get("ref").map_or("", String::as_str);
        if !OPEN_RAIL_LINES.contains(&line_ref) {
            continue;
        }
        let Some(members) = relation.members else {
            continue;
        };
        let ref_index = match rail_refs.iter().position(|r| r == line_ref) {
            Some(idx) => idx,
            None => {
                rail_refs.push(line_ref.to_string());
                let colour = relation
                    .tags
                    .get("colour")
                    .cloned()
                    .unwrap_or_else(|| "#5fe0f2".to_string());
                rail_colours.insert(line_ref.to_string(), colour);
                rail_refs.len() - 1
            }
        };
        for member in members {
            if member.member_type != "way" {
                continue;
            }
            let Some(geom) = member.geometry else {
                continue;
            };
            if !seen_rail_ways.insert(member.member_ref) {
                continue;
            }
            let projected: Vec<Pt> = geom.iter().map(|p| project(p.lon, p.lat)).collect();
            let points = simplify(&dedupe_consecutive(&projected), 0.0015);
            for run in split_by_mask(&points, &near_land) {
                lines.push(LineRecord {
                    cls: line_class::RAIL,
                    line_ref: ref_index as u8,
                    points: run,
                });
            }
        }
    }

    let stations_data: OsmResponse =
        read_json_optional(&options.input_dir.join("stations-lrt-runways.json"))?;
    let mut stations: Vec<RailStation> = Vec::new();
    let mut seen_station_names: HashSet<String> = HashSet::new();
    for element in stations_data.elements {
        if element.tags.get("railway").map(String::as_str) != Some("station")
            || element.tags.get("station").map(String::as_str) != Some("subway")
        {
            continue;
        }
        let lat = element.lat.or_else(|| element.center.as_ref().map(|c| c.lat));
        let lon = element.lon.or_else(|| element.center.as_ref().map(|c| c.lon));
        let (Some(lat), Some(lon)) = (lat, lon) else {
            continue;
        };
        let Some(name) = element.tags.get("name").filter(|n| !n.is_empty()) else {
            continue;
        };
        if seen_station_names.contains(name) {
            continue;
        }
        let p = project(lon, lat);
        if mask.at(p) == 0 {
            continue;
        }
        seen_station_names.insert(name.clone());
        stations.push(RailStation {
            name: name.clone(),
            x: js_round(p[0] * MAP_QUANT_F64) / MAP_QUANT_F64,
            z: js_round(p[1] * MAP_QUANT_F64) / MAP_QUANT_F64,
        });
    }

    let runways_data: OsmResponse = read_json_optional(&options.input_dir.join("runways.json"))?;
    for element in runways_data.elements {
        let Some(geom) = element.geometry else {
            continue;
        };
        let projected: Vec<Pt> = geom.iter().map(|p| project(p.lon, p.lat)).collect();
        let points = simplify(&dedupe_consecutive(&projected), 0.002);
        for run in split_by_mask(&points, &near_land) {
            lines.push(LineRecord {
                cls: line_class::RUNWAY,
                line_ref: 0,
                points: run,
            });
        }
    }

    for line in coast_lines {
        lines.push(LineRecord {
            cls: line_class::COAST,
            line_ref: 0,
            points: line,
        });
    }
    for line in district_lines {
        lines.push(LineRecord {
            cls: line_class::DISTRICT,
            line_ref: 0,
            points: line,
        });
    }

    let green_data: OsmResponse = read_json_optional(&options.input_dir.join("green.json"))?;
    let mut green_positions: Vec<Pt> = Vec::new();
    let mut green_indices: Vec<u32> = Vec::new();
    let mut green_count = 0usize;
    let mut seen_green: HashSet<(String, i64)> = HashSet::new();
    for element in green_data.elements {
        if !seen_green.insert((element.element_type.clone(), element.id)) {
            continue;
        }
        if element.tags.get("landuse").map(String::as_str) == Some("military") {
            continue;
        }
        let holes: Vec<Vec<Pt>> = element_holes(&element)
            .into_iter()
            .map(|h| simplify_ring(&h, 0.003))
            .filter(|h| signed_area(h).abs() > 0.002)
            .collect();
        for raw_ring in element_rings(&element) {
            let area_km2 = signed_area(&raw_ring).abs() / UNIT2_PER_KM2;
            if area_km2 < 0.12 {
                continue;
            }
            let c = centroid(&raw_ring);
            if near_land.at(c) == 0 {
                continue;
            }
            let ring = simplify_ring(&raw_ring, 0.003);
            let inner_holes: Vec<Vec<Pt>> = holes
                .iter()
                .filter(|h| !h.is_empty() && point_in_ring(h[0], &ring))
                .cloned()
                .collect();
            let triangles = triangulate_polygon(&ring, &inner_holes);
            let base = green_positions.len() as u32;
            for &pt in &ring {
                green_positions.push(pt);
            }
            for hole in &inner_holes {
                for &pt in hole {
                    green_positions.push(pt);
                }
            }
            for [a, b, cc] in triangles {
                green_indices.push(base + a as u32);
                green_indices.push(base + b as u32);
                green_indices.push(base + cc as u32);
            }
            green_count += 1;
        }
    }

    struct PlaceCandidate {
        name: String,
        tags: HashMap<String, String>,
        rings: Vec<Vec<Pt>>,
        centre: Pt,
    }

    let places_raw: OsmResponse = read_json_optional(&options.input_dir.join("places.json"))?;
    let mut place_candidates: Vec<PlaceCandidate> = Vec::new();
    for element in places_raw.elements {
        let Some(name) = element
            .tags
            .get("name")
            .or_else(|| element.tags.get("name:en"))
            .filter(|s| !s.is_empty())
            .cloned()
        else {
            continue;
        };
        let rings: Vec<Vec<Pt>> = element_rings(&element)
            .into_iter()
            .map(|r| simplify_ring(&r, 0.0015))
            .filter(|r| r.len() >= 3)
            .collect();
        if rings.is_empty() {
            continue;
        }
        let all: Vec<Pt> = rings.iter().flat_map(|r| r.iter().copied()).collect();
        place_candidates.push(PlaceCandidate {
            name,
            tags: element.tags,
            rings,
            centre: centroid(&all),
        });
    }

    let mut place_highlights: Vec<PlaceHighlight> = Vec::new();
    for amenity in snapshot.amenities.iter().filter(|a| a.coordinates.is_some()) {
        let coords = amenity.coordinates.as_ref().unwrap();
        let anchor = project(coords.longitude, coords.latitude);
        let mut matches: Vec<(&PlaceCandidate, f64, f64)> = place_candidates
            .iter()
            .filter_map(|candidate| {
                let distance_m =
                    (candidate.centre[0] - anchor[0]).hypot(candidate.centre[1] - anchor[1])
                        * M_PER_UNIT;
                let score = name_score(&amenity.name, &candidate.name);
                if relevant_amenity(&amenity.category, &candidate.tags)
                    && distance_m <= 220.0
                    && (score >= 0.7 || (distance_m <= 75.0 && score >= 0.65) || distance_m <= 18.0)
                {
                    Some((candidate, distance_m, score))
                } else {
                    None
                }
            })
            .collect();
        matches.sort_by(|a, b| {
            let va = a.2 * 140.0 - a.1;
            let vb = b.2 * 140.0 - b.1;
            vb.total_cmp(&va)
        });

        if let Some((candidate, distance_m, _)) = matches.first() {
            let rings = candidate
                .rings
                .iter()
                .map(|r| {
                    let simplified = if r.len() > 48 {
                        simplify_ring(r, 0.004)
                    } else {
                        r.clone()
                    };
                    simplified
                        .into_iter()
                        .map(|[x, z]| [round_4(x), round_4(z)])
                        .collect()
                })
                .collect();
            place_highlights.push(PlaceHighlight {
                amenity_id: amenity.id.clone(),
                source: "osm-footprint".to_string(),
                source_name: Some(candidate.name.clone()),
                distance_m: Some(js_round(*distance_m) as i64),
                rings,
            });
        } else if let Some(candidates) = fallback_building_candidates.get(&amenity.id)
            && candidates.len() == 1
        {
            let candidate = &candidates[0];
            let simplified = if candidate.ring.len() > 48 {
                simplify_ring(&candidate.ring, 0.004)
            } else {
                candidate.ring.clone()
            };
            let rounded = simplified
                .into_iter()
                .map(|[x, z]| [round_4(x), round_4(z)])
                .collect();
            place_highlights.push(PlaceHighlight {
                amenity_id: amenity.id.clone(),
                source: "osm-footprint".to_string(),
                source_name: Some(
                    candidate.name.clone().unwrap_or_else(|| {
                        "OSM building footprint containing the official coordinate".to_string()
                    }),
                ),
                distance_m: Some(0),
                rings: vec![rounded],
            });
        } else {
            place_highlights.push(PlaceHighlight {
                amenity_id: amenity.id.clone(),
                source: "coordinate-fallback".to_string(),
                source_name: None,
                distance_m: None,
                rings: fallback_rings(amenity),
            });
        }
    }

    let footprint_count = place_highlights
        .iter()
        .filter(|p| p.source == "osm-footprint")
        .count();
    let place_data = PlaceHighlightData {
        version: 1,
        places: place_highlights,
    };

    fs::create_dir_all(&options.out_dir)
        .map_err(|e| format!("failed to create {}: {e}", options.out_dir.display()))?;
    for entry in fs::read_dir(&options.out_dir)
        .map_err(|e| format!("failed to list {}: {e}", options.out_dir.display()))?
    {
        let entry = entry.map_err(|e| format!("failed to inspect output dir: {e}"))?;
        let path = entry.path();
        if path.is_file() {
            fs::remove_file(&path)
                .map_err(|e| format!("failed to remove stale {}: {e}", path.display()))?;
        }
    }

    let land_bytes = encode_polygon_mesh(&land_positions, &land_indices, Some(&land_areas))?;
    let green_bytes = encode_polygon_mesh(&green_positions, &green_indices, None)?;
    let (buildings_bytes, tiles) = encode_buildings_tiles(&buildings_by_tile)?;
    let lines_bytes = encode_lines(&lines)?;

    let rail_data = RailData {
        lines: rail_refs
            .iter()
            .map(|r| RailLine {
                line_ref: r.clone(),
                colour: rail_colours[r].clone(),
            })
            .collect(),
        stations,
    };
    let rail_json = serde_json::to_string(&rail_data)
        .map_err(|e| format!("failed to serialize rail.json: {e}"))?;
    let places_json = serde_json::to_string(&place_data)
        .map_err(|e| format!("failed to serialize places.json: {e}"))?;

    let mut counts = BTreeMap::new();
    counts.insert("buildings".to_string(), kept_buildings);
    counts.insert("buildingsWithTaggedHeight".to_string(), tagged_height);
    counts.insert("buildingsWithTaggedLevels".to_string(), tagged_levels);
    counts.insert("landPolygons".to_string(), land_polygons.len());
    counts.insert("roads".to_string(), road_count);
    counts.insert("railWays".to_string(), seen_rail_ways.len());
    counts.insert("stations".to_string(), rail_data.stations.len());
    counts.insert("greenPolygons".to_string(), green_count);
    counts.insert("amenityHighlights".to_string(), place_data.places.len());
    counts.insert("amenityFootprints".to_string(), footprint_count);

    let areas: Vec<MapArea> = area_names
        .iter()
        .enumerate()
        .map(|(idx, name)| {
            let (sx, sz, w) = area_accum[idx];
            MapArea {
                name: name.clone(),
                x: if w > 0.0 {
                    js_round((sx / w) * 1000.0) / 1000.0
                } else {
                    0.0
                },
                z: if w > 0.0 {
                    js_round((sz / w) * 1000.0) / 1000.0
                } else {
                    0.0
                },
                area_km2: js_round((w / UNIT2_PER_KM2) * 100.0) / 100.0,
            }
        })
        .collect();

    let manifest = MapManifest {
        version: MANIFEST_VERSION,
        generated_at: options
            .generated_at
            .clone()
            .unwrap_or_else(utc_today_iso),
        projection: MapProjection {
            origin_latitude: SCENE_ORIGIN_LAT,
            origin_longitude: SCENE_ORIGIN_LON,
            units_per_degree: SCENE_UNITS_PER_DEGREE,
            km_per_unit: SCENE_KM_PER_UNIT,
            quant: MAP_QUANT,
        },
        bounds: MapBounds {
            x0: bx0,
            z0: bz0,
            x1: bx1,
            z1: bz1,
        },
        sources: vec![
            MapSource {
                name: "URA Master Plan 2019 Subzone Boundary (No Sea)".to_string(),
                role: "land, coastline, planning-area boundaries".to_string(),
                url: "https://data.gov.sg/datasets/d_8594ae9ff96d0c708bc2af633048edfb/view"
                    .to_string(),
                license: "Singapore Open Data Licence".to_string(),
                retrieved: "2026-08-28".to_string(),
            },
            MapSource {
                name: "OpenStreetMap (Overpass API extract)".to_string(),
                role: "building and matched amenity footprints, roads, MRT routes and stations, parks, runways".to_string(),
                url: "https://www.openstreetmap.org/copyright".to_string(),
                license: "ODbL 1.0 — © OpenStreetMap contributors".to_string(),
                retrieved: "2026-08-28".to_string(),
            },
        ],
        height_method: "OSM height tag when present; else building:levels × storey height; else deterministic band from building type, footprint area and planning area (visual approximation, not survey data).".to_string(),
        counts,
        tile_size: TILE_SIZE,
        tiles: tiles.clone(),
        areas,
        files: MapFiles {
            land: "land.bin".to_string(),
            green: "green.bin".to_string(),
            buildings: "buildings.bin".to_string(),
            lines: "lines.bin".to_string(),
            rail: "rail.json".to_string(),
            places: "places.json".to_string(),
        },
    };
    let manifest_json = serialize_pretty_indent_1(&manifest)?;

    let outputs: [(&str, &[u8]); 7] = [
        ("land.bin", &land_bytes),
        ("green.bin", &green_bytes),
        ("buildings.bin", &buildings_bytes),
        ("lines.bin", &lines_bytes),
        ("rail.json", rail_json.as_bytes()),
        ("places.json", places_json.as_bytes()),
        ("manifest.json", manifest_json.as_bytes()),
    ];

    let mut total_bytes = 0usize;
    for (name, bytes) in outputs {
        fs::write(options.out_dir.join(name), bytes)
            .map_err(|e| format!("failed to write {name}: {e}"))?;
        total_bytes += bytes.len();
    }

    Ok(CompileReport {
        land_polygons: land_polygons.len(),
        land_vertices: land_positions.len(),
        land_triangles: land_indices.len() / 3,
        green_polygons: green_count,
        green_triangles: green_indices.len() / 3,
        buildings: kept_buildings,
        building_tiles: tiles.len(),
        building_vertices,
        lines: lines.len(),
        roads: road_count,
        rail_ways: seen_rail_ways.len(),
        stations: rail_data.stations.len(),
        amenity_highlights: place_data.places.len(),
        amenity_footprints: footprint_count,
        total_bytes,
    })
}

pub fn verify_map_dir(dir: &Path) -> Result<VerifyReport, String> {
    let mut total_bytes = 0usize;
    for entry in
        fs::read_dir(dir).map_err(|e| format!("failed to read {}: {e}", dir.display()))?
    {
        let entry = entry.map_err(|e| format!("failed to read dir entry: {e}"))?;
        let name = entry.file_name().to_string_lossy().to_string();
        let lower = name.to_lowercase();
        if lower == "water.bin" {
            return Err("unexpected dead asset water.bin found".to_string());
        }
        if lower.ends_with(".geojson") || lower.ends_with(".osm") || lower.ends_with(".pbf") {
            return Err(format!("raw geospatial source file shipped: {name}"));
        }
        if let Ok(meta) = entry.metadata()
            && meta.is_file()
        {
            total_bytes += meta.len() as usize;
        }
    }

    let manifest: MapManifest = read_json_required(&dir.join("manifest.json"))?;
    if manifest.version != MANIFEST_VERSION {
        return Err(format!(
            "manifest version mismatch: {} != {MANIFEST_VERSION}",
            manifest.version
        ));
    }
    if (manifest.projection.origin_latitude - SCENE_ORIGIN_LAT).abs() > 1e-9
        || (manifest.projection.origin_longitude - SCENE_ORIGIN_LON).abs() > 1e-9
        || (manifest.projection.units_per_degree - SCENE_UNITS_PER_DEGREE).abs() > 1e-9
        || (manifest.projection.km_per_unit - SCENE_KM_PER_UNIT).abs() > 1e-9
        || manifest.projection.quant != MAP_QUANT
    {
        return Err("manifest projection constants do not match runtime contract".to_string());
    }
    if manifest.tile_size != TILE_SIZE {
        return Err(format!(
            "manifest tileSize mismatch: {} != {TILE_SIZE}",
            manifest.tile_size
        ));
    }
    if !manifest.bounds.x0.is_finite()
        || !manifest.bounds.x1.is_finite()
        || !manifest.bounds.z0.is_finite()
        || !manifest.bounds.z1.is_finite()
        || manifest.bounds.x0 >= manifest.bounds.x1
        || manifest.bounds.z0 >= manifest.bounds.z1
    {
        return Err("manifest bounds are invalid".to_string());
    }

    let land_bytes = fs::read(dir.join(&manifest.files.land))
        .map_err(|e| format!("failed to read {}: {e}", manifest.files.land))?;
    let land = decode_polygon_mesh(&land_bytes, true)?;
    let land_area_limit = manifest.areas.len();
    if let Some(areas) = &land.areas {
        for &a in areas {
            if (a as usize) >= land_area_limit {
                return Err(format!(
                    "land.bin vertex area index {a} out of bounds for {land_area_limit} areas"
                ));
            }
        }
    }
    let land_pts: Vec<Pt> = land
        .vertices
        .iter()
        .map(|&[x, z]| [unquant(x), unquant(z)])
        .collect();
    for &[x, z] in &land_pts {
        if x < manifest.bounds.x0 - 0.01
            || x > manifest.bounds.x1 + 0.01
            || z < manifest.bounds.z0 - 0.01
            || z > manifest.bounds.z1 + 0.01
        {
            return Err(format!(
                "land.bin vertex ({x}, {z}) lies outside manifest bounds"
            ));
        }
    }
    let land_rt = encode_polygon_mesh(&land_pts, &land.indices, land.areas.as_deref())?;
    if land_rt != land_bytes {
        return Err("land.bin round-trip binary mismatch".to_string());
    }

    let green_bytes = fs::read(dir.join(&manifest.files.green))
        .map_err(|e| format!("failed to read {}: {e}", manifest.files.green))?;
    let green = decode_polygon_mesh(&green_bytes, false)?;
    let green_pts: Vec<Pt> = green
        .vertices
        .iter()
        .map(|&[x, z]| [unquant(x), unquant(z)])
        .collect();
    let green_rt = encode_polygon_mesh(&green_pts, &green.indices, None)?;
    if green_rt != green_bytes {
        return Err("green.bin round-trip binary mismatch".to_string());
    }

    let buildings_bytes = fs::read(dir.join(&manifest.files.buildings))
        .map_err(|e| format!("failed to read {}: {e}", manifest.files.buildings))?;
    let mut expected_offset = 0usize;
    let mut total_buildings = 0usize;
    let mut total_building_vertices = 0usize;
    let mut roundtrip_tiles: BTreeMap<String, ((i32, i32), Vec<BuildingRecord>)> = BTreeMap::new();
    for tile in &manifest.tiles {
        if tile.byte_offset != expected_offset {
            return Err(format!(
                "tile ({},{}) byteOffset {} != expected {expected_offset}",
                tile.x0, tile.z0, tile.byte_offset
            ));
        }
        if tile.x1 - tile.x0 != manifest.tile_size || tile.z1 - tile.z0 != manifest.tile_size {
            return Err(format!(
                "tile ({},{})..({},{}) does not match tileSize {}",
                tile.x0, tile.z0, tile.x1, tile.z1, manifest.tile_size
            ));
        }
        let decoded = decode_buildings_tile(&buildings_bytes, tile)?;
        let mut max_dm = 0u16;
        let mut rt_records = Vec::with_capacity(decoded.len());
        for b in &decoded {
            if b.height_dm > 3000 {
                return Err(format!(
                    "tile ({},{}) building height {:.1}m exceeds 300m cap",
                    tile.x0,
                    tile.z0,
                    b.height_dm as f64 / 10.0
                ));
            }
            if b.height_dm > max_dm {
                max_dm = b.height_dm;
            }
            total_building_vertices += b.ring.len();
            rt_records.push(BuildingRecord {
                ring: b
                    .ring
                    .iter()
                    .map(|&[x, z]| [unquant(x), unquant(z)])
                    .collect(),
                kind: b.kind,
                height_m: b.height_dm as f64 / 10.0,
            });
        }
        let expected_max_m = js_round(max_dm as f64 / 10.0) as i32;
        if (tile.max_height_m - expected_max_m).abs() > 1 {
            return Err(format!(
                "tile ({},{}) maxHeightM {} inconsistent with decoded max {:.1}m",
                tile.x0,
                tile.z0,
                tile.max_height_m,
                max_dm as f64 / 10.0
            ));
        }
        let tx = tile.x0.div_euclid(manifest.tile_size);
        let tz = tile.z0.div_euclid(manifest.tile_size);
        roundtrip_tiles.insert(format!("{tx},{tz}"), ((tx, tz), rt_records));
        total_buildings += decoded.len();
        expected_offset += tile.byte_length;
    }
    if expected_offset != buildings_bytes.len() {
        return Err(format!(
            "buildings.bin length {} != sum of tile byteLengths {expected_offset}",
            buildings_bytes.len()
        ));
    }
    if let Some(&manifest_buildings) = manifest.counts.get("buildings")
        && manifest_buildings != total_buildings
    {
        return Err(format!(
            "manifest counts.buildings ({manifest_buildings}) != decoded buildings ({total_buildings})"
        ));
    }
    let (buildings_rt, _) = encode_buildings_tiles(&roundtrip_tiles)?;
    if buildings_rt != buildings_bytes {
        return Err("buildings.bin round-trip binary mismatch".to_string());
    }

    let rail: RailData = read_json_required(&dir.join(&manifest.files.rail))?;
    if let Some(&manifest_stations) = manifest.counts.get("stations")
        && manifest_stations != rail.stations.len()
    {
        return Err(format!(
            "manifest counts.stations ({manifest_stations}) != rail.json stations ({})",
            rail.stations.len()
        ));
    }
    for station in &rail.stations {
        if !station.x.is_finite() || !station.z.is_finite() {
            return Err(format!("rail station {} has non-finite coords", station.name));
        }
    }

    let lines_bytes = fs::read(dir.join(&manifest.files.lines))
        .map_err(|e| format!("failed to read {}: {e}", manifest.files.lines))?;
    let lines = decode_lines(&lines_bytes)?;
    let mut road_count = 0usize;
    let mut rt_lines = Vec::with_capacity(lines.len());
    for line in &lines {
        if line.cls <= line_class::LINK {
            road_count += 1;
        }
        if line.cls == line_class::RAIL && (line.line_ref as usize) >= rail.lines.len() {
            return Err(format!(
                "lines.bin rail ref {} out of bounds for {} rail lines",
                line.line_ref,
                rail.lines.len()
            ));
        }
        rt_lines.push(LineRecord {
            cls: line.cls,
            line_ref: line.line_ref,
            points: line
                .points
                .iter()
                .map(|&[x, z]| [unquant(x), unquant(z)])
                .collect(),
        });
    }
    if let Some(&manifest_roads) = manifest.counts.get("roads")
        && manifest_roads != road_count
    {
        return Err(format!(
            "manifest counts.roads ({manifest_roads}) != decoded road lines ({road_count})"
        ));
    }
    let lines_rt = encode_lines(&rt_lines)?;
    if lines_rt != lines_bytes {
        return Err("lines.bin round-trip binary mismatch".to_string());
    }

    let places: PlaceHighlightData = read_json_required(&dir.join(&manifest.files.places))?;
    if places.version != 1 {
        return Err(format!("places.json version {} != 1", places.version));
    }
    let footprint_count = places
        .places
        .iter()
        .filter(|p| p.source == "osm-footprint")
        .count();
    if let Some(&manifest_places) = manifest.counts.get("amenityHighlights")
        && manifest_places != places.places.len()
    {
        return Err(format!(
            "manifest counts.amenityHighlights ({manifest_places}) != places.json ({})",
            places.places.len()
        ));
    }
    if let Some(&manifest_footprints) = manifest.counts.get("amenityFootprints")
        && footprint_count < manifest_footprints
    {
        return Err(format!(
            "places.json footprints ({footprint_count}) below manifest counts.amenityFootprints ({manifest_footprints})"
        ));
    }
    for place in &places.places {
        if place.rings.is_empty() {
            return Err(format!("place {} has no rings", place.amenity_id));
        }
        for ring in &place.rings {
            if ring.len() < 3 {
                return Err(format!(
                    "place {} has ring with fewer than 3 points",
                    place.amenity_id
                ));
            }
            for &[x, z] in ring {
                if !x.is_finite() || !z.is_finite() {
                    return Err(format!(
                        "place {} has non-finite coordinates",
                        place.amenity_id
                    ));
                }
            }
        }
    }

    Ok(VerifyReport {
        total_bytes,
        land_vertices: land.vertices.len(),
        land_triangles: land.indices.len() / 3,
        green_vertices: green.vertices.len(),
        green_triangles: green.indices.len() / 3,
        building_tiles: manifest.tiles.len(),
        buildings: total_buildings,
        building_vertices: total_building_vertices,
        lines: lines.len(),
        roads: road_count,
        rail_lines: rail.lines.len(),
        stations: rail.stations.len(),
        places: places.places.len(),
        place_footprints: footprint_count,
        areas: manifest.areas.len(),
    })
}
