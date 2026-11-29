import { normKey } from './template-values';
import { planRegionFields, regionDestination, type ExistingField, type SyncDocument, type SyncRegion } from './region-sync-values';

/** Inject reads/writes so synchronization can be exercised without touching live records. */
export type RegionSyncAdapters = {
  documents: (method: string) => Promise<SyncDocument[]>;
  fields: (documentId: string) => Promise<ExistingField[]>;
  insert: (rows: ReturnType<typeof planRegionFields>) => Promise<void>;
};
export async function runRegionSync(templateId: string, method: string | null, rows: SyncRegion[], inherited: Map<string, string>, adapters: RegionSyncAdapters, symbols?: string[]) {
  const selected = symbols ? new Set(symbols.map(normKey)) : null;
  const changed = rows.filter(r => r.template_id === templateId && (!selected || selected.has(normKey(r.placeholder))));
  if (!changed.length) return [];
  let documentCount = 0, addedCount = 0;
  if (method) {
    for (const document of await adapters.documents(method)) {
      if (!document.tender_id || document.method !== method) continue;
      documentCount++;
      const additions = planRegionFields(changed, [document], await adapters.fields(document.id), inherited, method);
      if (additions.length) {
        await adapters.insert(additions);
        addedCount += additions.length;
      }
    }
  }
  return [...new Set(changed.map(r => regionDestination(r, rows, inherited, method))),
    method ? `Đã kiểm tra ${documentCount} hồ sơ cùng hình thức; bổ sung ${addedCount} trường trống, giữ nguyên mọi trường đã có.`
      : 'Mẫu chưa chọn hình thức: chưa bổ sung trường vào hồ sơ gói thầu.'];
}