use std::collections::{BTreeMap, HashMap};
use std::fs;
use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicUsize, Ordering};

use bto_map_compiler::format::{
    BuildingRecord, LineRecord, building_kind, decode_buildings_tile, decode_lines,
    decode_polygon_mesh, encode_buildings_tiles, encode_lines, encode_polygon_mesh, line_class,
};
use bto_map_compiler::geometry::{
    LandMask, chain_rings, hash01, project, quant, signed_area, simplify, simplify_ring,
    split_by_mask, unquant,
};
use bto_map_compiler::osm::{
    classify_building, height_metres, name_score, parse_metres, simplify_building_ring,
};
use bto_map_compiler::{CompileOptions, compile_map_assets, verify_map_dir};

static TEMP_COUNTER: AtomicUsize = AtomicUsize::new(0);

fn temp_dir(prefix: &str) -> PathBuf {
    let n = TEMP_COUNTER.fetch_add(1, Ordering::Relaxed);
    let dir = std::env::temp_dir().join(format!(
        "bto-map-compiler-{prefix}-{}-{n}",
        std::process::id()
    ));
    let _ = fs::remove_dir_all(&dir);
    fs::create_dir_all(&dir).unwrap();
    dir
}

fn repo_root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .parent()
        .unwrap()
        .parent()
        .unwrap()
        .to_path_buf()
}

#[test]
fn projection_quant_and_hash_match_typescript() {
    let mbs = project(103.8607, 1.2836);
    assert!((mbs[0] - (103.8607 - 103.87) * 85.0).abs() < 1e-12);
    assert!((mbs[1] - (1.37 - 1.2836) * 85.0).abs() < 1e-12);
    assert_eq!(quant(mbs[0]), -791);
    assert_eq!(quant(mbs[1]), 7344);
    assert!((unquant(-791) - (-0.791)).abs() < 1e-12);

    assert_eq!(quant(-0.0005), 0);
    assert_eq!(quant(0.0005), 1);
    assert_eq!(quant(40.0), 32767);
    assert_eq!(quant(-40.0), -32768);

    assert!((hash01(0) - 0.0).abs() < 1e-12);
    assert!((hash01(1) - 0.35761).abs() < 1e-12);
    assert!((hash01(123456789) - 0.89093).abs() < 1e-12);
    assert!((hash01(5_000_000_000) - 0.88832).abs() < 1e-12);
}

#[test]
fn polygon_mesh_binary_roundtrip_with_and_without_areas() {
    let positions = vec![[0.0, 0.0], [1.234, 0.0], [1.234, 2.5], [0.0, 2.5]];
    let indices = vec![0, 1, 2, 0, 2, 3];
    let areas = vec![3, 3, 3, 3];

    let land_bytes = encode_polygon_mesh(&positions, &indices, Some(&areas)).unwrap();
    assert_eq!(land_bytes.len(), 8 + 4 * 4 + 6 * 4 + 4);
    let decoded_land = decode_polygon_mesh(&land_bytes, true).unwrap();
    assert_eq!(decoded_land.vertices.len(), 4);
    assert_eq!(decoded_land.indices, indices);
    assert_eq!(decoded_land.areas, Some(areas));

    let green_bytes = encode_polygon_mesh(&positions, &indices, None).unwrap();
    assert_eq!(green_bytes.len(), 8 + 4 * 4 + 6 * 4);
    let decoded_green = decode_polygon_mesh(&green_bytes, false).unwrap();
    assert_eq!(decoded_green.vertices.len(), 4);
    assert_eq!(decoded_green.areas, None);

    assert!(decode_polygon_mesh(&green_bytes[..7], false).is_err());
    assert!(decode_polygon_mesh(&green_bytes, true).is_err());
}

#[test]
fn buildings_and_lines_binary_roundtrip_and_deterministic_tile_sorting() {
    let mut tiles: BTreeMap<String, ((i32, i32), Vec<BuildingRecord>)> = BTreeMap::new();
    let square = vec![[0.1, 0.1], [0.2, 0.1], [0.2, 0.2], [0.1, 0.2]];
    tiles.insert(
        "0,-1".to_string(),
        (
            (0, -1),
            vec![BuildingRecord {
                ring: square.clone(),
                kind: building_kind::COMMERCIAL,
                height_m: 123.4,
            }],
        ),
    );
    tiles.insert(
        "-2,-1".to_string(),
        (
            (-2, -1),
            vec![BuildingRecord {
                ring: square.clone(),
                kind: building_kind::RESIDENTIAL,
                height_m: 45.0,
            }],
        ),
    );
    tiles.insert(
        "-1,-2".to_string(),
        (
            (-1, -2),
            vec![BuildingRecord {
                ring: square.clone(),
                kind: building_kind::HOUSE,
                height_m: 9.6,
            }],
        ),
    );
    tiles.insert(
        "-1,-1".to_string(),
        (
            (-1, -1),
            vec![BuildingRecord {
                ring: square,
                kind: building_kind::CIVIC,
                height_m: 18.0,
            }],
        ),
    );

    let (buf, manifest_tiles) = encode_buildings_tiles(&tiles).unwrap();
    let ordered_origins: Vec<(i32, i32)> = manifest_tiles.iter().map(|t| (t.x0, t.z0)).collect();
    assert_eq!(ordered_origins, vec![(-3, -3), (-3, -6), (-6, -3), (0, -3)]);

    for tile in &manifest_tiles {
        let decoded = decode_buildings_tile(&buf, tile).unwrap();
        assert_eq!(decoded.len(), tile.count);
        assert_eq!(decoded[0].ring.len(), 4);
    }
    assert_eq!(
        decode_buildings_tile(&buf, &manifest_tiles[3]).unwrap()[0].height_dm,
        1234
    );

    let line_records = vec![
        LineRecord {
            cls: line_class::MOTORWAY,
            line_ref: 0,
            points: vec![[0.0, 0.0], [1.5, -0.5], [3.0, 1.0]],
        },
        LineRecord {
            cls: line_class::RAIL,
            line_ref: 2,
            points: vec![[-2.0, 1.0], [-1.0, 1.0]],
        },
    ];
    let line_buf = encode_lines(&line_records).unwrap();
    let decoded_lines = decode_lines(&line_buf).unwrap();
    assert_eq!(decoded_lines.len(), 2);
    assert_eq!(decoded_lines[0].cls, line_class::MOTORWAY);
    assert_eq!(decoded_lines[0].points.len(), 3);
    assert_eq!(decoded_lines[1].cls, line_class::RAIL);
    assert_eq!(decoded_lines[1].line_ref, 2);

    let mut bad_lines = line_buf.clone();
    bad_lines.push(0);
    assert!(decode_lines(&bad_lines).is_err());
}

#[test]
fn douglas_peucker_and_height_estimation_behave_as_expected() {
    let line = vec![
        [0.0, 0.0],
        [0.5, 0.0002],
        [1.0, 0.0],
        [1.5, 0.2],
        [2.0, 0.0],
    ];
    let simplified = simplify(&line, 0.01);
    assert_eq!(simplified, vec![[0.0, 0.0], [1.0, 0.0], [1.5, 0.2], [2.0, 0.0]]);

    let mut detailed_circle = Vec::new();
    for i in 0..40 {
        let angle = (i as f64 / 40.0) * std::f64::consts::TAU;
        detailed_circle.push([angle.cos() * 0.05, angle.sin() * 0.05]);
    }
    let default_ring = simplify_building_ring(&detailed_circle, None);
    let coarse_ring = simplify_building_ring(&detailed_circle, Some(25.0));
    assert!(default_ring.len() >= 3 && default_ring.len() <= 32);
    assert!(coarse_ring.len() >= 3 && coarse_ring.len() < default_ring.len());
    assert!(signed_area(&default_ring) > 0.0);

    let tiny = vec![[0.0, 0.0], [1.0, 0.0], [0.5, 1.0]];
    assert_eq!(simplify_ring(&tiny, 10.0).len(), 3);

    assert_eq!(parse_metres(Some("42.5 m")), Some(42.5));
    assert_eq!(parse_metres(Some("12.5.3")), Some(12.5));
    assert_eq!(parse_metres(Some("abc")), None);

    let mut tags = HashMap::new();
    tags.insert("building".to_string(), "commercial".to_string());
    tags.insert("height".to_string(), "450 m".to_string());
    assert_eq!(classify_building(&tags), building_kind::COMMERCIAL);
    assert_eq!(
        height_metres(10, &tags, building_kind::COMMERCIAL, 1000.0, "DOWNTOWN CORE"),
        300.0
    );

    tags.remove("height");
    tags.insert("building:levels".to_string(), "10".to_string());
    assert!((height_metres(10, &tags, building_kind::COMMERCIAL, 1000.0, "BEDOK") - 37.5).abs() < 1e-9);

    assert!(name_score("St Andrew's Junior College", "St. Andrew's Junior College") >= 0.99);
    assert!(name_score("Tampines Mall", "Tampines Mall") >= 0.99);
}

#[test]
fn offline_fixture_compile_verify_and_simplify_tolerance() {
    let fixture_dir = temp_dir("fixture-in");
    let out_default = temp_dir("fixture-out-default");
    let out_repeat = temp_dir("fixture-out-repeat");
    let out_coarse = temp_dir("fixture-out-coarse");
    fs::create_dir_all(fixture_dir.join("buildings")).unwrap();

    let subzones = r#"{
      "type": "FeatureCollection",
      "features": [
        {
          "type": "Feature",
          "properties": { "PLN_AREA_N": "TAMPINES", "SUBZONE_N": "TAMPINES EAST", "REGION_N": "EAST" },
          "geometry": {
            "type": "Polygon",
            "coordinates": [[[103.85, 1.35], [103.89, 1.35], [103.89, 1.39], [103.85, 1.39], [103.85, 1.35]]]
          }
        },
        {
          "type": "Feature",
          "properties": { "PLN_AREA_N": "BEDOK", "SUBZONE_N": "BEDOK NORTH", "REGION_N": "EAST" },
          "geometry": {
            "type": "Polygon",
            "coordinates": [[[103.89, 1.35], [103.93, 1.35], [103.93, 1.39], [103.89, 1.39], [103.89, 1.35]]]
          }
        }
      ]
    }"#;
    fs::write(fixture_dir.join("subzones.geojson"), subzones).unwrap();

    let mut poly_pts = Vec::new();
    for i in 0..24 {
        let a = (i as f64 / 24.0) * std::f64::consts::TAU;
        let lat = 1.370 + a.sin() * 0.00045;
        let lon = 103.870 + a.cos() * 0.00045;
        poly_pts.push(format!(r#"{{"lat":{lat:.7},"lon":{lon:.7}}}"#));
    }
    poly_pts.push(poly_pts[0].clone());
    let detailed_geom = poly_pts.join(",");

    let buildings = format!(
        r#"{{
      "elements": [
        {{
          "type": "way",
          "id": 1001,
          "tags": {{ "building": "apartments", "building:levels": "16" }},
          "geometry": [
            {{ "lat": 1.3650, "lon": 103.8650 }},
            {{ "lat": 1.3650, "lon": 103.8654 }},
            {{ "lat": 1.3654, "lon": 103.8654 }},
            {{ "lat": 1.3654, "lon": 103.8650 }},
            {{ "lat": 1.3650, "lon": 103.8650 }}
          ]
        }},
        {{
          "type": "way",
          "id": 1002,
          "tags": {{ "building": "commercial", "height": "88 m", "name": "Fixture Tower" }},
          "geometry": [{detailed_geom}]
        }},
        {{
          "type": "way",
          "id": 1003,
          "tags": {{ "building": "roof" }},
          "geometry": [
            {{ "lat": 1.3660, "lon": 103.8660 }},
            {{ "lat": 1.3660, "lon": 103.8663 }},
            {{ "lat": 1.3663, "lon": 103.8663 }},
            {{ "lat": 1.3663, "lon": 103.8660 }},
            {{ "lat": 1.3660, "lon": 103.8660 }}
          ]
        }},
        {{
          "type": "way",
          "id": 1004,
          "tags": {{ "building": "yes" }},
          "geometry": [
            {{ "lat": 1.1000, "lon": 103.5000 }},
            {{ "lat": 1.1000, "lon": 103.5010 }},
            {{ "lat": 1.1010, "lon": 103.5010 }},
            {{ "lat": 1.1010, "lon": 103.5000 }},
            {{ "lat": 1.1000, "lon": 103.5000 }}
          ]
        }}
      ]
    }}"#
    );
    fs::write(fixture_dir.join("buildings/tile-0.json"), buildings).unwrap();

    let roads = r#"{
      "elements": [
        {
          "type": "way",
          "id": 2001,
          "tags": { "highway": "motorway" },
          "geometry": [
            { "lat": 1.360, "lon": 103.860 },
            { "lat": 1.370, "lon": 103.880 },
            { "lat": 1.380, "lon": 103.910 }
          ]
        },
        {
          "type": "way",
          "id": 2002,
          "tags": { "highway": "primary" },
          "geometry": [
            { "lat": 1.362, "lon": 103.865 },
            { "lat": 1.375, "lon": 103.895 }
          ]
        }
      ]
    }"#;
    fs::write(fixture_dir.join("roads.json"), roads).unwrap();

    let mrt = r##"{
      "elements": [
        {
          "type": "relation",
          "id": 3001,
          "tags": { "ref": "EWL", "colour": "#009645" },
          "members": [
            {
              "type": "way",
              "ref": 3101,
              "role": "",
              "geometry": [
                { "lat": 1.368, "lon": 103.862 },
                { "lat": 1.372, "lon": 103.905 }
              ]
            }
          ]
        },
        {
          "type": "relation",
          "id": 3002,
          "tags": { "ref": "JRL", "colour": "#0099aa" },
          "members": []
        }
      ]
    }"##;
    fs::write(fixture_dir.join("mrt.json"), mrt).unwrap();

    let stations = r#"{
      "elements": [
        {
          "type": "node",
          "id": 4001,
          "lat": 1.370,
          "lon": 103.875,
          "tags": { "railway": "station", "station": "subway", "name": "Tampines" }
        }
      ]
    }"#;
    fs::write(fixture_dir.join("stations-lrt-runways.json"), stations).unwrap();

    let runways = r#"{
      "elements": [
        {
          "type": "way",
          "id": 5001,
          "geometry": [
            { "lat": 1.360, "lon": 103.910 },
            { "lat": 1.380, "lon": 103.920 }
          ]
        }
      ]
    }"#;
    fs::write(fixture_dir.join("runways.json"), runways).unwrap();

    let green = r#"{
      "elements": [
        {
          "type": "way",
          "id": 6001,
          "tags": { "leisure": "park" },
          "geometry": [
            { "lat": 1.360, "lon": 103.895 },
            { "lat": 1.360, "lon": 103.905 },
            { "lat": 1.370, "lon": 103.905 },
            { "lat": 1.370, "lon": 103.895 },
            { "lat": 1.360, "lon": 103.895 }
          ]
        }
      ]
    }"#;
    fs::write(fixture_dir.join("green.json"), green).unwrap();

    let places = r#"{
      "elements": [
        {
          "type": "way",
          "id": 7001,
          "tags": { "name": "Tampines Mall", "shop": "mall" },
          "geometry": [
            { "lat": 1.3710, "lon": 103.8710 },
            { "lat": 1.3710, "lon": 103.8716 },
            { "lat": 1.3716, "lon": 103.8716 },
            { "lat": 1.3716, "lon": 103.8710 },
            { "lat": 1.3710, "lon": 103.8710 }
          ]
        }
      ]
    }"#;
    fs::write(fixture_dir.join("places.json"), places).unwrap();

    let snapshot = r#"{
      "amenities": [
        {
          "id": "shopping-tampines-mall",
          "category": "shopping",
          "name": "Tampines Mall",
          "coordinates": { "latitude": 1.3713, "longitude": 103.8713 }
        },
        {
          "id": "park-unmatched",
          "category": "park",
          "name": "Missing Park",
          "coordinates": { "latitude": 1.3800, "longitude": 103.9100 }
        }
      ]
    }"#;
    let snapshot_path = fixture_dir.join("official-data-snapshot.json");
    fs::write(&snapshot_path, snapshot).unwrap();

    let opts = CompileOptions {
        input_dir: fixture_dir.clone(),
        out_dir: out_default.clone(),
        snapshot_path: Some(snapshot_path.clone()),
        simplify_tolerance_m: None,
        generated_at: Some("2026-12-20".to_string()),
    };
    let report_a = compile_map_assets(&opts).unwrap();
    assert_eq!(report_a.buildings, 2);
    assert_eq!(report_a.land_polygons, 2);
    assert_eq!(report_a.roads, 2);
    assert_eq!(report_a.rail_ways, 1);
    assert_eq!(report_a.stations, 1);
    assert_eq!(report_a.green_polygons, 1);
    assert_eq!(report_a.amenity_highlights, 2);
    assert_eq!(report_a.amenity_footprints, 1);
    assert!(!out_default.join("water.bin").exists());

    let verified = verify_map_dir(&out_default).unwrap();
    assert_eq!(verified.buildings, 2);
    assert_eq!(verified.roads, 2);
    assert_eq!(verified.stations, 1);
    assert_eq!(verified.places, 2);
    assert_eq!(verified.place_footprints, 1);
    assert_eq!(verified.areas, 2);

    let opts_repeat = CompileOptions {
        out_dir: out_repeat.clone(),
        ..opts.clone()
    };
    compile_map_assets(&opts_repeat).unwrap();
    for file in [
        "land.bin",
        "green.bin",
        "buildings.bin",
        "lines.bin",
        "rail.json",
        "places.json",
        "manifest.json",
    ] {
        assert_eq!(
            fs::read(out_default.join(file)).unwrap(),
            fs::read(out_repeat.join(file)).unwrap(),
            "non-deterministic output for {file}"
        );
    }

    let opts_coarse = CompileOptions {
        out_dir: out_coarse.clone(),
        simplify_tolerance_m: Some(25.0),
        ..opts
    };
    let report_coarse = compile_map_assets(&opts_coarse).unwrap();
    assert!(report_coarse.building_vertices < report_a.building_vertices);
    verify_map_dir(&out_coarse).unwrap();

    fs::write(out_coarse.join("water.bin"), b"stale").unwrap();
    assert!(verify_map_dir(&out_coarse).is_err());

    let _ = fs::remove_dir_all(&fixture_dir);
    let _ = fs::remove_dir_all(&out_default);
    let _ = fs::remove_dir_all(&out_repeat);
    let _ = fs::remove_dir_all(&out_coarse);
}

#[test]
fn verifies_committed_public_map_assets() {
    let map_dir = repo_root().join("public").join("map");
    let report = verify_map_dir(&map_dir).unwrap();
    assert_eq!(report.buildings, 118_415);
    assert_eq!(report.building_tiles, 78);
    assert_eq!(report.roads, 28_852);
    assert_eq!(report.stations, 187);
    assert_eq!(report.places, 52);
    assert_eq!(report.place_footprints, 47);
    assert_eq!(report.areas, 55);
    assert_eq!(report.rail_lines, 7);
    assert!(report.land_vertices > 1000);
    assert!(report.green_vertices > 1000);
    assert!(report.total_bytes < 6 * 1024 * 1024);
}

#[test]
fn land_mask_chain_rings_and_split_by_mask_work() {
    let mut mask = LandMask::new(0.0, 0.0, 2.0, 2.0);
    let outer = vec![[0.2, 0.2], [1.8, 0.2], [1.8, 1.8], [0.2, 1.8]];
    let hole = vec![[0.8, 0.8], [1.2, 0.8], [1.2, 1.2], [0.8, 1.2]];
    mask.paint(&outer, &[hole], 5);

    assert_eq!(mask.at([0.5, 0.5]), 5);
    assert_eq!(mask.at([1.0, 1.0]), 0);
    assert_eq!(mask.at([0.05, 0.05]), 0);

    let dilated = mask.dilated(4);
    assert_eq!(dilated.at([0.1, 0.1]), 1);

    let runs = split_by_mask(
        &[
            [0.05, 0.5],
            [0.4, 0.5],
            [0.6, 0.5],
            [1.0, 1.0],
            [1.4, 1.5],
            [1.6, 1.5],
        ],
        &mask,
    );
    assert_eq!(runs.len(), 2);
    assert_eq!(runs[0].len(), 2);
    assert_eq!(runs[1].len(), 2);

    let ways = vec![
        vec![[0.0, 0.0], [1.0, 0.0]],
        vec![[1.0, 1.0], [1.0, 0.0]],
        vec![[1.0, 1.0], [0.0, 1.0], [0.0, 0.0]],
    ];
    let rings = chain_rings(ways);
    assert_eq!(rings.len(), 1);
    assert_eq!(rings[0].len(), 4);
}
