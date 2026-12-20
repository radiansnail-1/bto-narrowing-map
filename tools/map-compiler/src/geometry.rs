use std::collections::{HashMap, HashSet};

use crate::format::{
    MAP_QUANT_F64, SCENE_ORIGIN_LAT, SCENE_ORIGIN_LON, SCENE_UNITS_PER_DEGREE,
};

pub type Pt = [f64; 2];
pub type Edge = (Pt, Pt);
pub type EdgeKey = ((i16, i16), (i16, i16));

#[derive(Debug, Clone)]
pub struct LandPolygon {
    pub area: usize,
    pub outer: Vec<Pt>,
    pub holes: Vec<Vec<Pt>>,
}

pub const MASK_CELL: f64 = 0.05;

pub fn project(lon: f64, lat: f64) -> Pt {
    [
        (lon - SCENE_ORIGIN_LON) * SCENE_UNITS_PER_DEGREE,
        (SCENE_ORIGIN_LAT - lat) * SCENE_UNITS_PER_DEGREE,
    ]
}

pub fn js_round(v: f64) -> f64 {
    (v + 0.5).floor()
}

pub fn quant(v: f64) -> i16 {
    js_round(v * MAP_QUANT_F64).clamp(-32768.0, 32767.0) as i16
}

pub fn unquant(v: i16) -> f64 {
    (v as f64) / MAP_QUANT_F64
}

pub fn hash01(id: i64) -> f64 {
    (((id as i32 as u32).wrapping_mul(2_654_435_761)) % 100_000) as f64 / 100_000.0
}

pub fn signed_area(ring: &[Pt]) -> f64 {
    let n = ring.len();
    if n < 3 {
        return 0.0;
    }
    let mut area = 0.0;
    for i in 0..n {
        let [x1, z1] = ring[i];
        let [x2, z2] = ring[(i + 1) % n];
        area += x1 * z2 - x2 * z1;
    }
    area / 2.0
}

pub fn centroid(ring: &[Pt]) -> Pt {
    if ring.is_empty() {
        return [0.0, 0.0];
    }
    let mut x = 0.0;
    let mut z = 0.0;
    for &[px, pz] in ring {
        x += px;
        z += pz;
    }
    let len = ring.len() as f64;
    [x / len, z / len]
}

pub fn dedupe_consecutive(ring: &[Pt]) -> Vec<Pt> {
    let mut out: Vec<Pt> = Vec::with_capacity(ring.len());
    for &p in ring {
        if out.last().is_none_or(|last| last[0] != p[0] || last[1] != p[1]) {
            out.push(p);
        }
    }
    if out.len() > 1 && out[0] == out[out.len() - 1] {
        out.pop();
    }
    out
}

pub fn simplify(points: &[Pt], tolerance: f64) -> Vec<Pt> {
    if points.len() <= 2 {
        return points.to_vec();
    }
    let mut keep = vec![false; points.len()];
    keep[0] = true;
    keep[points.len() - 1] = true;
    let mut stack = vec![(0usize, points.len() - 1)];
    let tol2 = tolerance * tolerance;
    while let Some((a, b)) = stack.pop() {
        if b - a < 2 {
            continue;
        }
        let [ax, az] = points[a];
        let [bx, bz] = points[b];
        let dx = bx - ax;
        let dz = bz - az;
        let len2 = dx * dx + dz * dz;
        let mut best: Option<usize> = None;
        let mut best_dist = 0.0;
        for (i, &[px, pz]) in points.iter().enumerate().take(b).skip(a + 1) {
            let dist = if len2 == 0.0 {
                (px - ax).powi(2) + (pz - az).powi(2)
            } else {
                let t = (((px - ax) * dx + (pz - az) * dz) / len2).clamp(0.0, 1.0);
                (px - (ax + t * dx)).powi(2) + (pz - (az + t * dz)).powi(2)
            };
            if dist > best_dist {
                best_dist = dist;
                best = Some(i);
            }
        }
        if best_dist > tol2
            && let Some(idx) = best
        {
            keep[idx] = true;
            stack.push((a, idx));
            stack.push((idx, b));
        }
    }
    points
        .iter()
        .enumerate()
        .filter_map(|(i, &p)| keep[i].then_some(p))
        .collect()
}

pub fn simplify_ring(ring: &[Pt], tolerance: f64) -> Vec<Pt> {
    if ring.len() < 4 {
        return ring.to_vec();
    }
    let mut closed = Vec::with_capacity(ring.len() + 1);
    closed.extend_from_slice(ring);
    closed.push(ring[0]);
    let mut simplified = simplify(&closed, tolerance);
    simplified.pop();
    if simplified.len() >= 3 {
        simplified
    } else {
        ring.to_vec()
    }
}

pub fn point_in_ring(p: Pt, ring: &[Pt]) -> bool {
    let n = ring.len();
    if n < 3 {
        return false;
    }
    let mut inside = false;
    let mut j = n - 1;
    for i in 0..n {
        let [xi, zi] = ring[i];
        let [xj, zj] = ring[j];
        if (zi > p[1]) != (zj > p[1]) && p[0] < ((xj - xi) * (p[1] - zi)) / (zj - zi) + xi {
            inside = !inside;
        }
        j = i;
    }
    inside
}

#[derive(Debug, Clone)]
pub struct LandMask {
    pub x0: f64,
    pub z0: f64,
    pub cols: usize,
    pub rows: usize,
    pub cells: Vec<u8>,
}

impl LandMask {
    pub fn new(x0: f64, z0: f64, x1: f64, z1: f64) -> Self {
        let cols = ((x1 - x0) / MASK_CELL).ceil().max(1.0) as usize;
        let rows = ((z1 - z0) / MASK_CELL).ceil().max(1.0) as usize;
        Self {
            x0,
            z0,
            cols,
            rows,
            cells: vec![0; cols * rows],
        }
    }

    pub fn paint(&mut self, outer: &[Pt], holes: &[Vec<Pt>], value: u8) {
        if outer.len() < 3 {
            return;
        }
        let mut min_x = f64::INFINITY;
        let mut max_x = f64::NEG_INFINITY;
        let mut min_z = f64::INFINITY;
        let mut max_z = f64::NEG_INFINITY;
        for &[x, z] in outer {
            min_x = min_x.min(x);
            max_x = max_x.max(x);
            min_z = min_z.min(z);
            max_z = max_z.max(z);
        }
        let c0 = (((min_x - self.x0) / MASK_CELL).floor() as isize).max(0) as usize;
        let c1 = (((max_x - self.x0) / MASK_CELL).ceil() as isize)
            .min(self.cols as isize - 1)
            .max(0) as usize;
        let r0 = (((min_z - self.z0) / MASK_CELL).floor() as isize).max(0) as usize;
        let r1 = (((max_z - self.z0) / MASK_CELL).ceil() as isize)
            .min(self.rows as isize - 1)
            .max(0) as usize;
        for r in r0..=r1 {
            let pz = self.z0 + (r as f64 + 0.5) * MASK_CELL;
            for c in c0..=c1 {
                let p = [self.x0 + (c as f64 + 0.5) * MASK_CELL, pz];
                if point_in_ring(p, outer) && !holes.iter().any(|hole| point_in_ring(p, hole)) {
                    self.cells[r * self.cols + c] = value;
                }
            }
        }
    }

    pub fn at(&self, p: Pt) -> u8 {
        let c = ((p[0] - self.x0) / MASK_CELL).floor() as isize;
        let r = ((p[1] - self.z0) / MASK_CELL).floor() as isize;
        if c < 0 || r < 0 || (c as usize) >= self.cols || (r as usize) >= self.rows {
            return 0;
        }
        self.cells[(r as usize) * self.cols + (c as usize)]
    }

    pub fn dilated(&self, radius_cells: isize) -> Self {
        let mut out = Self {
            x0: self.x0,
            z0: self.z0,
            cols: self.cols,
            rows: self.rows,
            cells: vec![0; self.cols * self.rows],
        };
        let r2 = radius_cells * radius_cells;
        for r in 0..self.rows {
            for c in 0..self.cols {
                if self.cells[r * self.cols + c] == 0 {
                    continue;
                }
                for dr in -radius_cells..=radius_cells {
                    for dc in -radius_cells..=radius_cells {
                        if dr * dr + dc * dc > r2 {
                            continue;
                        }
                        let rr = r as isize + dr;
                        let cc = c as isize + dc;
                        if rr >= 0
                            && cc >= 0
                            && (rr as usize) < self.rows
                            && (cc as usize) < self.cols
                        {
                            out.cells[(rr as usize) * self.cols + (cc as usize)] = 1;
                        }
                    }
                }
            }
        }
        out
    }
}

pub fn chain_rings(ways: Vec<Vec<Pt>>) -> Vec<Vec<Pt>> {
    let mut pending: Vec<Vec<Pt>> = ways.into_iter().filter(|w| w.len() >= 2).collect();
    let mut rings = Vec::new();
    let same = |a: Pt, b: Pt| (a[0] - b[0]).abs() < 1e-6 && (a[1] - b[1]).abs() < 1e-6;
    while !pending.is_empty() {
        let mut ring = pending.remove(0);
        let mut extended = true;
        while extended && !same(ring[0], *ring.last().unwrap()) {
            extended = false;
            let tail = *ring.last().unwrap();
            for i in 0..pending.len() {
                if same(pending[i][0], tail) {
                    let candidate = pending.remove(i);
                    ring.extend_from_slice(&candidate[1..]);
                    extended = true;
                    break;
                }
                if same(*pending[i].last().unwrap(), tail) {
                    let candidate = pending.remove(i);
                    ring.extend(candidate[..candidate.len() - 1].iter().rev().copied());
                    extended = true;
                    break;
                }
            }
        }
        if same(ring[0], *ring.last().unwrap()) {
            ring.pop();
        }
        if ring.len() >= 3 {
            rings.push(ring);
        }
    }
    rings
}

pub fn chain_edges(edges: &[(Pt, Pt)]) -> Vec<Vec<Pt>> {
    let key = |p: Pt| -> (i16, i16) { (quant(p[0]), quant(p[1])) };
    let mut adjacency: HashMap<(i16, i16), Vec<usize>> = HashMap::new();
    for (idx, &(a, b)) in edges.iter().enumerate() {
        adjacency.entry(key(a)).or_default().push(idx);
        adjacency.entry(key(b)).or_default().push(idx);
    }
    let mut used = vec![false; edges.len()];
    let mut lines = Vec::new();
    for start_idx in 0..edges.len() {
        if used[start_idx] {
            continue;
        }
        used[start_idx] = true;
        let (a, b) = edges[start_idx];
        let mut line = vec![a, b];
        for direction in [1i8, -1i8] {
            for _ in 0..100_000 {
                let end = if direction == 1 {
                    *line.last().unwrap()
                } else {
                    line[0]
                };
                let end_key = key(end);
                let next_idx = adjacency
                    .get(&end_key)
                    .and_then(|list| list.iter().copied().find(|&candidate| !used[candidate]));
                let Some(next_idx) = next_idx else {
                    break;
                };
                used[next_idx] = true;
                let (na, nb) = edges[next_idx];
                let other = if key(na) == end_key { nb } else { na };
                if direction == 1 {
                    line.push(other);
                } else {
                    line.insert(0, other);
                }
            }
        }
        lines.push(line);
    }
    lines
}

pub fn split_by_mask(points: &[Pt], mask: &LandMask) -> Vec<Vec<Pt>> {
    let mut runs = Vec::new();
    let mut current = Vec::new();
    for &p in points {
        if mask.at(p) != 0 {
            current.push(p);
        } else {
            if current.len() >= 2 {
                runs.push(std::mem::take(&mut current));
            } else {
                current.clear();
            }
        }
    }
    if current.len() >= 2 {
        runs.push(current);
    }
    runs
}

pub fn triangulate_polygon(outer: &[Pt], holes: &[Vec<Pt>]) -> Vec<[usize; 3]> {
    if outer.len() < 3 {
        return Vec::new();
    }
    let total_pts: usize = outer.len() + holes.iter().map(Vec::len).sum::<usize>();
    let mut flat = Vec::with_capacity(total_pts * 2);
    let mut hole_indices = Vec::with_capacity(holes.len());

    for &[x, z] in outer {
        flat.push(x);
        flat.push(z);
    }
    let mut offset = outer.len();
    for hole in holes {
        if hole.len() < 3 {
            continue;
        }
        hole_indices.push(offset);
        for &[x, z] in hole {
            flat.push(x);
            flat.push(z);
        }
        offset += hole.len();
    }

    let Ok(indices) = earcutr::earcut(&flat, &hole_indices, 2) else {
        return Vec::new();
    };
    indices.as_chunks::<3>().0.to_vec()
}

pub fn extract_land_boundary_edges(polygons: &[LandPolygon]) -> (Vec<Edge>, Vec<Edge>) {
    struct EdgeUse {
        count: usize,
        areas: HashSet<usize>,
        a: Pt,
        b: Pt,
    }

    let mut order: Vec<EdgeKey> = Vec::new();
    let mut map: HashMap<EdgeKey, EdgeUse> = HashMap::new();

    for poly in polygons {
        for ring in std::iter::once(&poly.outer).chain(poly.holes.iter()) {
            let n = ring.len();
            if n < 2 {
                continue;
            }
            for i in 0..n {
                let a = ring[i];
                let b = ring[(i + 1) % n];
                let ka = (quant(a[0]), quant(a[1]));
                let kb = (quant(b[0]), quant(b[1]));
                let edge_key = if ka < kb { (ka, kb) } else { (kb, ka) };
                if let Some(entry) = map.get_mut(&edge_key) {
                    entry.count += 1;
                    entry.areas.insert(poly.area);
                } else {
                    let mut areas = HashSet::new();
                    areas.insert(poly.area);
                    order.push(edge_key);
                    map.insert(
                        edge_key,
                        EdgeUse {
                            count: 1,
                            areas,
                            a,
                            b,
                        },
                    );
                }
            }
        }
    }

    let mut coast = Vec::new();
    let mut district = Vec::new();
    for key in order {
        let entry = &map[&key];
        if entry.count == 1 {
            coast.push((entry.a, entry.b));
        } else if entry.areas.len() > 1 {
            district.push((entry.a, entry.b));
        }
    }
    (coast, district)
}
