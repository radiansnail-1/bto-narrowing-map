import type { MapManifest, PlaceHighlightData, RailData } from '@/lib/map-format';

export interface RawMapAssets {
  manifest: MapManifest;
  rail: RailData;
  places: PlaceHighlightData;
  landBuffer: ArrayBuffer;
  greenBuffer: ArrayBuffer;
  linesBuffer: ArrayBuffer;
  buildingsBuffer: ArrayBuffer;
}

const rawCache = new Map<string, Promise<RawMapAssets>>();

export function prefetchMapAssets(base = '/map'): Promise<RawMapAssets> {
  const existing = rawCache.get(base);
  if (existing) return existing;
  const pending = Promise.all([
    fetch(`${base}/manifest.json`).then((r) => r.json() as Promise<MapManifest>),
    fetch(`${base}/rail.json`).then((r) => r.json() as Promise<RailData>),
    fetch(`${base}/places.json`).then((r) => r.json() as Promise<PlaceHighlightData>),
    fetch(`${base}/land.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}/green.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}/lines.bin`).then((r) => r.arrayBuffer()),
    fetch(`${base}/buildings.bin`).then((r) => r.arrayBuffer()),
  ]).then(([manifest, rail, places, landBuffer, greenBuffer, linesBuffer, buildingsBuffer]) => ({
    manifest,
    rail,
    places,
    landBuffer,
    greenBuffer,
    linesBuffer,
    buildingsBuffer,
  }));
  rawCache.set(base, pending);
  pending.catch(() => { rawCache.delete(base); });
  return pending;
}
