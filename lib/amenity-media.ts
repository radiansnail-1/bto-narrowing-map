export interface AmenityMediaRecord {
  amenityId: string;
  file: string;
  width: number;
  height: number;
  alt: string;
  creator: string;
  sourceTitle: string;
  sourceUrl: string;
  licence: string;
  licenceUrl: string;
  retrieved: string;
  depicts: 'venue' | 'area-context';
  note?: string;
}

export interface AmenityMediaBlocker {
  amenityId: string;
  reason: string;
  searched: string[];
  checked: string;
}

export interface AmenityMediaManifest {
  version: 1;
  generatedAt: string;
  policy: string;
  records: AmenityMediaRecord[];
  blockers?: AmenityMediaBlocker[];
}

export interface AmenityMediaIndex {
  mediaById: Map<string, AmenityMediaRecord>;
  blockerById: Map<string, AmenityMediaBlocker>;
}

let cachedIndex: AmenityMediaIndex | null = null;
let pendingIndex: Promise<AmenityMediaIndex> | null = null;

export function buildAmenityMediaIndex(manifest: AmenityMediaManifest): AmenityMediaIndex {
  return {
    mediaById: new Map(manifest.records.map((record) => [record.amenityId, record])),
    blockerById: new Map((manifest.blockers ?? []).map((blocker) => [blocker.amenityId, blocker])),
  };
}

export function getCachedAmenityMedia(): AmenityMediaIndex | null {
  return cachedIndex;
}

export function loadAmenityMedia(): Promise<AmenityMediaIndex> {
  if (cachedIndex) return Promise.resolve(cachedIndex);
  if (!pendingIndex) {
    pendingIndex = import('../data/amenity-media.json')
      .then((mod) => {
        const manifest = (mod.default ?? mod) as AmenityMediaManifest;
        cachedIndex = buildAmenityMediaIndex(manifest);
        return cachedIndex;
      })
      .catch((error) => {
        pendingIndex = null;
        throw error;
      });
  }
  return pendingIndex;
}
