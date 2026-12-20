import snapshot from '@/data/official-data-snapshot.json';

interface OfficialSource { id: string; agency: string; title: string; url: string; checkedDate: string; usage?: string }

export const officialSources: OfficialSource[] = snapshot.sources as OfficialSource[];
export const officialSourceById = new Map(officialSources.map((source) => [source.id, source]));
export const DATA_CHECKED_DATE: string = (snapshot as { lastAuditDate?: string }).lastAuditDate ?? snapshot.snapshotDate;
