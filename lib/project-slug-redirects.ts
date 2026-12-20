export const LEGACY_PROJECT_SLUG_REDIRECTS = [
  ['nov-2026-bedok-unnamed', 'bayshore-sails'],
  ['nov-2026-geylang-unnamed', 'merpati-meadow'],
  ['nov-2026-sembawang-unnamed', 'sembawang-anchor'],
  ['nov-2026-tengah-unnamed', 'plantation-dew'],
  ['nov-2026-yishun-unnamed', 'chencharu-acres'],
  ['nov-2026-toa-payoh-west-caldecott', 'toa-payoh-hillside'],
] as const;

const LEGACY_PROJECT_SLUG_MAP = new Map<string, string>(LEGACY_PROJECT_SLUG_REDIRECTS);

export function normalizeProjectId(id: string): string {
  return LEGACY_PROJECT_SLUG_MAP.get(id) ?? id;
}
