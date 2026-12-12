import { KHLCNT_FIELDS } from './khlcnt';
import { SIGNER_FIELDS } from './tender-controls';

export type ChecklistKind = 'section' | 'item';
export type ChecklistLabels = { stt: string; content: string; number: string; date: string; note: string };
export type ChecklistTemplate = {
  id: string;
  method: string;
  name: string;
  title: string;
  col_labels: ChecklistLabels;
  updated_at: string;
  updated_by: string | null;
};
export type ChecklistTemplateItem = {
  id: string;
  template_id: string;
  kind: ChecklistKind;
  sort_order: number;
  label: string;
  number_key: string | null;
  date_key: string | null;
  updated_at: string;
};
export type TenderChecklist = {
  id: string;
  tender_id: string;
  template_id: string;
  method: string;
  title: string;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  col_labels?: ChecklistLabels;
};
export type TenderChecklistItem = {
  id: string;
  checklist_id: string;
  template_item_id: string | null;
  kind: ChecklistKind;
  sort_order: number;
  label: string;
  doc_number: string;
  doc_date: string | null;
  note: string;
  auto_number: boolean;
  auto_date: boolean;
  updated_at: string;
  updated_by: string | null;
  number_key?: string | null;
  date_key?: string | null;
};
export type ChecklistContract = { id: string; contract_number: string; sign_date: string | null };
export type ChecklistPayment = { contract_id: string; request_date: string | null };

export const DEFAULT_CHECKLIST_LABELS: ChecklistLabels = {
  stt: 'STT', content: 'Nội dung', number: 'Số văn bản', date: 'Ngày', note: 'Ghi chú',
};

export function checklistLabels(value: unknown): ChecklistLabels {
  const row = value && typeof value === 'object' ? value as Partial<Record<keyof ChecklistLabels, unknown>> : {};
  return Object.fromEntries(Object.entries(DEFAULT_CHECKLIST_LABELS).map(([key, fallback]) => {
    const text = row[key as keyof ChecklistLabels];
    return [key, typeof text === 'string' && text.trim() ? text : fallback];
  })) as unknown as ChecklistLabels;
}

export function copyChecklistTemplate(templateId: string, checklistId: string, rows: readonly ChecklistTemplateItem[], userId: string | null) {
  return [...rows].filter(row => row.template_id === templateId).sort((a, b) => a.sort_order - b.sort_order).map(row => ({
    checklist_id: checklistId,
    template_item_id: row.id,
    kind: row.kind,
    sort_order: row.sort_order,
    label: row.label,
    doc_number: '',
    doc_date: null,
    note: '',
    auto_number: false,
    auto_date: false,
    updated_by: userId,
  }));
}

const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX'];
export function romanNumber(value: number) {
  const known = ROMANS[value - 1];
  if (value > 0 && known) return known;
  const digits: [number, string][] = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let rest = value;
  let out = '';
  for (const [amount, glyph] of digits) while (rest >= amount) { out += glyph; rest -= amount; }
  return out || String(value);
}

export type NumberedChecklistRow = { row: TenderChecklistItem; number: string };
export function numberChecklistRows(rows: readonly TenderChecklistItem[]): NumberedChecklistRow[] {
  let section = 0;
  let item = 0;
  return [...rows].sort((a, b) => a.sort_order - b.sort_order).map(row => {
    if (row.kind === 'section') { section += 1; item = 0; return { row, number: romanNumber(section) }; }
    item += 1;
    return { row, number: String(item) };
  });
}

export function reorderChecklistRows(rows: readonly TenderChecklistItem[], id: string, targetIndex: number) {
  const ordered = [...rows].sort((a, b) => a.sort_order - b.sort_order);
  const from = ordered.findIndex(row => row.id === id);
  if (from < 0) return ordered;
  const [moving] = ordered.splice(from, 1);
  if (!moving) return ordered;
  const at = Math.max(0, Math.min(targetIndex, ordered.length));
  ordered.splice(at, 0, moving);
  return ordered.map((row, index) => ({ ...row, sort_order: index + 1 }));
}

export function normalizeChecklistDate(value: string | null | undefined): string | null {
  const text = (value ?? '').trim();
  if (!text) return null;
  let day = 0, month = 0, year = 0;
  let match = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[T\s]|$)/.exec(text);
  if (match) { year = Number(match[1]); month = Number(match[2]); day = Number(match[3]); }
  else {
    match = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
    if (match) { day = Number(match[1]); month = Number(match[2]); year = Number(match[3]); }
    else {
      match = /(?:ngày\s*)?(\d{1,2})\s*tháng\s*(\d{1,2})\s*năm\s*(\d{4})/iu.exec(text);
      if (match) { day = Number(match[1]); month = Number(match[2]); year = Number(match[3]); }
    }
  }
  if (!day || !month || !year) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) return null;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function checklistDateDisplay(value: string | null | undefined) {
  const iso = normalizeChecklistDate(value);
  if (!iso) return '';
  const [year, month, day] = iso.split('-');
  return `${day}/${month}/${year}`;
}

function valueForKey(values: Record<string, string>, key: string) {
  const entry = Object.entries(values).find(([candidate]) => candidate.toLocaleLowerCase('vi') === key.toLocaleLowerCase('vi'));
  return entry?.[1]?.trim() ?? '';
}

export function checklistSourceLabel(key: string | null) {
  if (key === 'contract') return 'Hợp đồng của gói';
  if (key === 'payment_request') return 'Ngày đề nghị thanh toán mới nhất';
  const field = [...KHLCNT_FIELDS, ...SIGNER_FIELDS].find(item => item.key.toLocaleLowerCase('vi') === (key ?? '').toLocaleLowerCase('vi'));
  return field ? `Dữ liệu chung · ${field.label}` : key ? `Dữ liệu chung · ${key}` : '';
}

export function autoFillChecklistRows(
  rows: readonly TenderChecklistItem[],
  templateRows: readonly ChecklistTemplateItem[],
  values: Record<string, string>,
  contracts: readonly ChecklistContract[],
  payments: readonly ChecklistPayment[],
) {
  const templates = new Map(templateRows.map(row => [row.id, row]));
  const invalidDates = new Set<string>();
  let filled = 0;
  const next = rows.map(original => {
    if (original.kind !== 'item') return { ...original };
    const template = 'number_key' in original || 'date_key' in original
      ? original
      : original.template_item_id ? templates.get(original.template_item_id) : undefined;
    if (!template) return { ...original };
    const row = { ...original };
    const fillNumber = (value: string) => {
      if (!value || row.doc_number.trim()) return;
      row.doc_number = value;
      row.auto_number = true;
      filled += 1;
    };
    const fillDate = (value: string | null) => {
      if (row.doc_date || !value) return;
      row.doc_date = value;
      row.auto_date = true;
      filled += 1;
    };
    if (template.number_key === 'contract') {
      fillNumber(contracts.map(contract => contract.contract_number.trim()).filter(Boolean).join('; '));
    } else if (template.number_key) {
      fillNumber(valueForKey(values, template.number_key));
    }
    if (template.date_key === 'contract') {
      if (contracts.length === 1) {
        const raw = contracts[0]?.sign_date;
        const parsed = normalizeChecklistDate(raw);
        if (raw && !parsed) invalidDates.add(template.label);
        fillDate(parsed);
      } else if (contracts.length > 1 && !row.note.trim()) {
        row.note = `${contracts.length} hợp đồng`;
        filled += 1;
      }
    } else if (template.date_key === 'payment_request') {
      const latest = payments.map(payment => payment.request_date).filter((value): value is string => !!value).sort().at(-1) ?? null;
      fillDate(normalizeChecklistDate(latest));
    } else if (template.date_key) {
      const raw = valueForKey(values, template.date_key);
      const parsed = normalizeChecklistDate(raw);
      if (raw && !parsed) invalidDates.add(template.label);
      fillDate(parsed);
    }
    return row;
  });
  return { rows: next, filled, invalidDates: [...invalidDates] };
}

export function checklistProgress(rows: readonly TenderChecklistItem[]) {
  const items = rows.filter(row => row.kind === 'item');
  return { done: items.filter(row => row.doc_number.trim() || row.doc_date).length, total: items.length };
}

export function checklistItemMissing(row: TenderChecklistItem) {
  return row.kind === 'item' && !row.doc_number.trim() && !row.doc_date;
}
