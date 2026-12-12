import { useEffect, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ArrowDown, ArrowUp, Download, FileSpreadsheet, FileText, Loader2, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { saveAs } from 'file-saver';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { DateField } from '@/components/DateField';
import { EmptyState } from '@/components/EmptyState';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { methodLabel } from '@/lib/methods';
import { loadTenderSharedValues } from '@/lib/tender-shared';
import {
  autoFillChecklistRows,
  checklistDateDisplay,
  checklistLabels,
  checklistProgress,
  checklistSourceLabel,
  normalizeChecklistDate,
  numberChecklistRows,
  reorderChecklistRows,
  type ChecklistContract,
  type ChecklistPayment,
  type ChecklistTemplate,
  type ChecklistTemplateItem,
  type TenderChecklist,
  type TenderChecklistItem,
} from '@/lib/checklist';
import { checklistFileName } from '@/lib/checklist-export';

type Bundle = {
  templates: ChecklistTemplate[];
  templateItems: ChecklistTemplateItem[];
  checklist: TenderChecklist | null;
  items: TenderChecklistItem[];
};

type SaveState = { kind: 'idle' | 'saving' | 'saved' | 'error'; message?: string };

export function TenderDocumentChecklist({ tenderId, tenderName, method, canWrite, isAdmin }: {
  tenderId: string;
  tenderName: string;
  method: string | null;
  canWrite: boolean;
  isAdmin: boolean;
}) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [rows, setRows] = useState<TenderChecklistItem[]>([]);
  const rowsRef = useRef<TenderChecklistItem[]>([]);
  const snapshots = useRef(new Map<string, string>());
  const saveQueues = useRef(new Map<string, Promise<boolean>>());
  const [busy, setBusy] = useState(false);
  const [missingOnly, setMissingOnly] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>({ kind: 'idle' });

  const bundle = useQuery<Bundle>({
    queryKey: ['tender_document_checklist', tenderId],
    queryFn: async () => {
      const [templatesResult, templateItemsResult, checklistResult] = await Promise.all([
        supabase.from('checklist_templates').select('*').order('method'),
        supabase.from('checklist_template_items').select('*').order('sort_order'),
        supabase.from('tender_checklists').select('*').eq('tender_id', tenderId).maybeSingle(),
      ]);
      if (templatesResult.error) throw templatesResult.error;
      if (templateItemsResult.error) throw templateItemsResult.error;
      if (checklistResult.error) throw checklistResult.error;
      const checklist = checklistResult.data ? { ...checklistResult.data, col_labels: checklistLabels(checklistResult.data.col_labels) } as TenderChecklist : null;
      let items: TenderChecklistItem[] = [];
      if (checklist) {
        const result = await supabase.from('tender_checklist_items').select('*').eq('checklist_id', checklist.id).order('sort_order');
        if (result.error) throw result.error;
        items = result.data as TenderChecklistItem[];
      }
      return {
        templates: (templatesResult.data ?? []).map(row => ({ ...row, col_labels: checklistLabels(row.col_labels) })) as ChecklistTemplate[],
        templateItems: templateItemsResult.data as ChecklistTemplateItem[],
        checklist,
        items,
      };
    },
  });

  useEffect(() => {
    const next = bundle.data?.items ?? [];
    if (rowsRef.current.some(row => rowFingerprint(row) !== snapshots.current.get(row.id))) return;
    rowsRef.current = next;
    setRows(next);
    snapshots.current = new Map(next.map(row => [row.id, rowFingerprint(row)]));
  }, [bundle.data?.items]);

  function replaceRows(next: TenderChecklistItem[]) {
    rowsRef.current = next;
    setRows(next);
  }
  function changeRow(id: string, patch: Partial<TenderChecklistItem>) {
    replaceRows(rowsRef.current.map(row => row.id === id ? { ...row, ...patch } : row));
    setSaveState({ kind: 'idle' });
  }
  function replaceRow(next: TenderChecklistItem) {
    snapshots.current.set(next.id, rowFingerprint(next));
  }

  async function persistRow(row: TenderChecklistItem) {
    if (!canWrite) return true;
    if (rowFingerprint(row) === snapshots.current.get(row.id)) return true;
    setSaveState({ kind: 'saving' });
    const { data, error } = await supabase.from('tender_checklist_items').update({
      label: row.label,
      doc_number: row.doc_number,
      doc_date: row.doc_date,
      note: row.note,
      auto_number: row.auto_number,
      auto_date: row.auto_date,
      updated_by: user?.id ?? null,
    }).eq('id', row.id).eq('updated_at', row.updated_at).select('*').maybeSingle();
    if (error) {
      setSaveState({ kind: 'error', message: error.message });
      toast.error('Không lưu được dòng checklist', { description: error.message });
      return false;
    }
    if (!data) {
      const message = 'Dòng này vừa được người khác thay đổi. Nội dung đang nhập vẫn được giữ trên màn hình; hãy tải lại checklist trước khi lưu tiếp.';
      setSaveState({ kind: 'error', message });
      toast.error('Có thay đổi đồng thời', { description: message });
      return false;
    }
    replaceRow(data as TenderChecklistItem);
    replaceRows(rowsRef.current.map(current => current.id !== row.id ? current : rowFingerprint(current) === rowFingerprint(row) ? data as TenderChecklistItem : { ...current, updated_at: data.updated_at }));
    setSaveState({ kind: 'saved' });
    return true;
  }

  async function saveRow(id: string) {
    const previous = saveQueues.current.get(id) ?? Promise.resolve(true);
    const next = previous.then(async () => {
      const row = rowsRef.current.find(item => item.id === id);
      return row ? persistRow(row) : true;
    });
    saveQueues.current.set(id, next);
    return next;
  }

  async function savePending() {
    for (const row of rowsRef.current) if (!await saveRow(row.id)) return false;
    return true;
  }

  async function refresh() {
    if (!await savePending()) return;
    setSaveState({ kind: 'idle' });
    await bundle.refetch();
  }

  async function createChecklist() {
    setBusy(true);
    const { error } = await supabase.rpc('create_tender_checklist', { _tender_id: tenderId });
    setBusy(false);
    if (error) return void toast.error('Không tạo được checklist', { description: error.message });
    await queryClient.invalidateQueries({ queryKey: ['tender_document_checklist', tenderId] });
    toast.success(`Đã tạo checklist theo mẫu ${methodLabel(method)}`);
  }

  async function removeChecklist() {
    const checklist = bundle.data?.checklist;
    if (!checklist) return;
    setBusy(true);
    const { error } = await supabase.from('tender_checklists').delete().eq('id', checklist.id);
    setBusy(false);
    if (error) return void toast.error('Không xoá được checklist', { description: error.message });
    await queryClient.invalidateQueries({ queryKey: ['tender_document_checklist', tenderId] });
    toast.success('Đã xoá checklist; mẫu và dữ liệu chung không thay đổi');
  }

  async function addRow(kind: 'section' | 'item') {
    const checklist = bundle.data?.checklist;
    if (!checklist) return;
    if (!await savePending()) return;
    setBusy(true);
    const sortOrder = Math.max(0, ...rowsRef.current.map(row => row.sort_order)) + 1;
    const { error } = await supabase.from('tender_checklist_items').insert({
      checklist_id: checklist.id,
      template_item_id: null,
      kind,
      sort_order: sortOrder,
      label: kind === 'section' ? 'PHẦN MỚI' : 'Nội dung mới',
      updated_by: user?.id ?? null,
    });
    setBusy(false);
    if (error) return void toast.error('Không thêm được dòng', { description: error.message });
    await queryClient.invalidateQueries({ queryKey: ['tender_document_checklist', tenderId] });
  }

  async function removeRow(row: TenderChecklistItem) {
    if (!await savePending()) return;
    setBusy(true);
    const { error } = await supabase.from('tender_checklist_items').delete().eq('id', row.id);
    setBusy(false);
    if (error) return void toast.error('Không xoá được dòng', { description: error.message });
    await queryClient.invalidateQueries({ queryKey: ['tender_document_checklist', tenderId] });
    toast.success('Đã xoá dòng khỏi checklist của gói; mẫu không thay đổi');
  }

  async function moveRow(row: TenderChecklistItem, direction: -1 | 1) {
    if (!await savePending()) return;
    const ordered = [...rowsRef.current].sort((a, b) => a.sort_order - b.sort_order);
    const index = ordered.findIndex(item => item.id === row.id);
    const target = index + direction;
    if (index < 0 || target < 0 || target >= ordered.length) return;
    const next = reorderChecklistRows(ordered, row.id, target);
    setBusy(true);
    const { error } = await supabase.rpc('reorder_tender_checklist', {
      _checklist_id: row.checklist_id,
      _item_ids: next.map(item => item.id),
    });
    setBusy(false);
    if (error) return void toast.error('Không đổi được thứ tự', { description: error.message });
    replaceRows(next);
    await queryClient.invalidateQueries({ queryKey: ['tender_document_checklist', tenderId] });
  }

  async function fillFromTender() {
    const checklist = bundle.data?.checklist;
    if (!checklist) return;
    if (!await savePending()) return;
    setBusy(true);
    try {
      const [shared, documentsResult, contractsResult] = await Promise.all([
        loadTenderSharedValues(tenderId),
        supabase.from('documents').select('id').eq('tender_id', tenderId),
        supabase.from('contracts').select('id,contract_number,sign_date').eq('tender_id', tenderId).order('sign_date'),
      ]);
      if (documentsResult.error) throw documentsResult.error;
      if (contractsResult.error) throw contractsResult.error;
      const documentValues: Record<string, string> = {};
      const documentIds = (documentsResult.data ?? []).map(row => row.id);
      if (documentIds.length) {
        const fieldsResult = await supabase.from('document_fields').select('field_key,value').in('document_id', documentIds);
        if (fieldsResult.error) throw fieldsResult.error;
        for (const field of fieldsResult.data ?? []) if (field.value?.trim()) documentValues[field.field_key] = field.value.trim();
      }
      const values = { ...documentValues };
      for (const [key, value] of Object.entries(shared)) values[key] = value;
      const contracts = (contractsResult.data ?? []) as ChecklistContract[];
      const contractIds = contracts.map(contract => contract.id);
      let payments: ChecklistPayment[] = [];
      if (contractIds.length) {
        const paymentsResult = await supabase.from('payments').select('contract_id,request_date').in('contract_id', contractIds).order('request_date', { ascending: false });
        if (paymentsResult.error) throw paymentsResult.error;
        payments = paymentsResult.data as ChecklistPayment[];
      }
      const result = autoFillChecklistRows(rowsRef.current, bundle.data?.templateItems ?? [], values, contracts, payments);
      replaceRows(result.rows);
      let saved = 0;
      let failed = 0;
      for (const row of result.rows) {
        const before = rowsRef.current.find(item => item.id === row.id);
        if (rowFingerprint(row) !== rowFingerprint(before ?? row) || rowFingerprint(row) !== snapshots.current.get(row.id)) {
          if (await saveRow(row.id)) saved += 1;
          else failed += 1;
        }
      }
      if (result.invalidDates.length) toast.warning('Một số ngày không đọc được nên đã bỏ qua', { description: result.invalidDates.join('; ') });
      toast.success(`Đã tự điền ${saved} giá trị`, { description: failed ? `${failed} dòng chưa lưu do lỗi hoặc thay đổi đồng thời.` : 'Chỉ các ô trống được điền; dữ liệu nhập tay không thay đổi.' });
    } catch (error) {
      toast.error('Không lấy được dữ liệu gói thầu', { description: (error as Error).message });
    } finally {
      setBusy(false);
    }
  }

  async function exportFile(extension: 'docx' | 'xlsx') {
    const checklist = bundle.data?.checklist;
    if (!checklist || !await savePending()) return;
    const labels = checklist.col_labels ?? checklistLabels(null);
    setBusy(true);
    try {
      const exportedAt = new Date();
      const exporter = await import('@/lib/checklist-export');
      const blob = extension === 'docx'
        ? await exporter.createChecklistDocxBlob(checklist, tenderName, labels, rowsRef.current)
        : await exporter.createChecklistXlsxBlob(checklist, tenderName, labels, rowsRef.current, exportedAt);
      saveAs(blob, checklistFileName(tenderName, extension, exportedAt));
      toast.success(`Đã xuất ${extension === 'docx' ? 'Word' : 'Excel'}`);
    } catch (error) {
      toast.error('Không xuất được file', { description: (error as Error) .message });
    } finally {
      setBusy(false);
    }
  }

  const checklist = bundle.data?.checklist;
  const template = bundle.data?.templates.find(item => item.method === method);
  const activeTemplate = bundle.data?.templates.find(item => item.id === checklist?.template_id);
  const labels = checklist?.col_labels ?? activeTemplate?.col_labels ?? checklistLabels(null);
  const progress = useMemo(() => checklistProgress(rows), [rows]);
  const numbered = useMemo(() => numberChecklistRows(rows), [rows]);
  const visible = useMemo(() => {
    if (!missingOnly) return numbered;
    const sectionVisible = new Map<string, boolean>();
    let sectionId: string | null = null;
    for (const { row } of numbered) {
      if (row.kind === 'section') { sectionId = row.id; sectionVisible.set(sectionId, false); }
      else if (!row.doc_number.trim() && !row.doc_date && sectionId) sectionVisible.set(sectionId, true);
    }
    return numbered.filter(({ row }) => row.kind === 'section' ? sectionVisible.get(row.id) : !row.doc_number.trim() && !row.doc_date);
  }, [numbered, missingOnly]);

  if (bundle.isLoading) return <p className="py-12 text-center text-sm text-muted-foreground">Đang tải checklist…</p>;
  if (bundle.error) return <EmptyState title="Không tải được checklist" description={(bundle.error as Error).message} />;
  if (!method && !checklist) return <EmptyState title="Gói thầu chưa chọn hình thức" description="Chọn hình thức lựa chọn nhà thầu ở tab Thông tin trước khi tạo checklist." />;
  if (!checklist) {
    if (!template) return <EmptyState title={`Chưa có mẫu cho ${methodLabel(method)}`} description="Quản trị viên cần tạo mới hoặc nhân bản mẫu từ hình thức khác." action={isAdmin ? <Button asChild><Link to="/quan-tri/mau-checklist" search={{ method: method ?? '' }}>Tạo mẫu checklist</Link></Button> : undefined} />;
    return <EmptyState title={`Chưa có checklist cho gói thầu này`} description={`Mẫu ${methodLabel(method)} gồm ${bundle.data?.templateItems.filter(item => item.template_id === template.id && item.kind === 'item').length ?? 0} văn bản theo các giai đoạn.`} action={canWrite ? <Button disabled={busy} onClick={() => void createChecklist()}>{busy ? <Loader2 className="animate-spin" /> : <Plus />}Tạo checklist theo mẫu {methodLabel(method)}</Button> : undefined} />;
  }

  return (
    <section className="panel overflow-hidden">
      <header className="space-y-3 border-b border-border px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold">Đã có {progress.done}/{progress.total} văn bản</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">Dòng được tính khi có số văn bản hoặc ngày.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void exportFile('docx')}><FileText />Xuất Word</Button>
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void exportFile('xlsx')}><FileSpreadsheet />Xuất Excel</Button>
            {isAdmin ? <ConfirmDelete title="Xoá checklist của gói thầu?" description="Toàn bộ số, ngày và ghi chú đã nhập trong checklist này sẽ bị xoá. Mẫu checklist và dữ liệu chung không thay đổi." onConfirm={removeChecklist}><Button variant="outline" size="sm" disabled={busy}><Trash2 />Xoá checklist</Button></ConfirmDelete> : null}
          </div>
        </div>
        <div className="h-1.5 overflow-hidden rounded-full bg-muted"><div className="h-full bg-primary transition-all" style={{ width: `${progress.total ? progress.done / progress.total * 100 : 0}%` }} /></div>
        <div className="flex flex-wrap items-center gap-2">
          {canWrite ? <Button size="sm" disabled={busy} onClick={() => void fillFromTender()}><Download />Lấy từ dữ liệu gói thầu</Button> : null}
          <Button variant={missingOnly ? 'default' : 'outline'} size="sm" onClick={() => setMissingOnly(value => !value)}>Chỉ mục còn thiếu</Button>
          {canWrite ? <><Button variant="outline" size="sm" disabled={busy} onClick={() => void addRow('item')}><Plus />Thêm dòng</Button><Button variant="outline" size="sm" disabled={busy} onClick={() => void addRow('section')}><Plus />Thêm phần</Button></> : null}
          <Button variant="ghost" size="sm" disabled={busy || bundle.isFetching} onClick={() => void refresh()}><RefreshCw />Tải lại</Button>
          <span aria-live="polite" className={`text-xs ${saveState.kind === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
            {saveState.kind === 'saving' ? 'Đang lưu…' : saveState.kind === 'saved' ? 'Đã lưu' : saveState.kind === 'error' ? saveState.message : canWrite ? 'Tự lưu khi rời ô' : 'Chế độ chỉ xem'}
          </span>
        </div>
        {checklist.method !== method ? <p className="rounded-md border border-warning/40 bg-warning/10 px-3 py-2 text-sm text-warning-foreground">Checklist đang theo mẫu {methodLabel(checklist.method)}. Gói thầu hiện là {methodLabel(method)}; hệ thống không tự đổi hoặc xoá dữ liệu. Admin có thể xoá checklist cũ rồi tạo lại.</p> : null}
      </header>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1050px] border-collapse text-sm">
          <thead>
            <tr><th colSpan={6} className="border-b border-border px-4 py-5 text-center font-serif text-lg font-bold">{checklist.title}</th></tr>
            <tr><th colSpan={6} className="border-b border-border px-4 py-3 text-left font-serif text-sm font-bold">TÊN GÓI THẦU: {tenderName}</th></tr>
            <tr className="border-b border-border bg-muted/40 text-left text-xs uppercase tracking-wide text-muted-foreground">
              <th className="w-14 px-3 py-2.5 font-medium">{labels.stt}</th>
              <th className="min-w-[330px] px-3 py-2.5 font-medium">{labels.content}</th>
              <th className="min-w-[190px] px-3 py-2.5 font-medium">{labels.number}</th>
              <th className="w-[160px] px-3 py-2.5 font-medium">{labels.date}</th>
              <th className="min-w-[170px] px-3 py-2.5 font-medium">{labels.note}</th>
              <th className="w-[130px] px-3 py-2.5 font-medium">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {visible.map(({ row, number }, index) => row.kind === 'section' ? (
              <tr key={row.id} className="bg-muted/30">
                <td className="px-3 py-2 text-center font-bold">{number}</td>
                <td colSpan={4} className="px-3 py-2">
                  <input aria-label={`Tên phần ${number}`} readOnly={!canWrite} value={row.label} onChange={event => changeRow(row.id, { label: event.target.value })} onBlur={() => void saveRow(row.id)} className="w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 font-bold outline-none focus:border-input read-only:cursor-default" />
                </td>
                <td className="px-2 py-2"><RowActions row={row} index={numbered.findIndex(item => item.row.id === row.id)} count={numbered.length} canWrite={canWrite} isAdmin={isAdmin} busy={busy} onMove={moveRow} onDelete={removeRow} /></td>
              </tr>
            ) : (
              <tr key={row.id}>
                <td className="px-3 py-2 text-center text-muted-foreground">{number}</td>
                <td className="px-3 py-2"><textarea aria-label={`Nội dung ${number}`} readOnly={!canWrite} rows={2} value={row.label} onChange={event => changeRow(row.id, { label: event.target.value })} onBlur={() => void saveRow(row.id)} className="w-full resize-y rounded-md border border-transparent bg-transparent px-2 py-1.5 outline-none focus:border-input read-only:cursor-default" /></td>
                <td className="px-3 py-2">
                  <input aria-label={`Số văn bản ${number}`} readOnly={!canWrite} value={row.doc_number} onChange={event => changeRow(row.id, { doc_number: event.target.value, auto_number: false })} onBlur={() => void saveRow(row.id)} className="input read-only:bg-muted" />
                  {row.auto_number ? <span className="mt-1 block text-[11px] text-muted-foreground">tự lấy · {checklistSourceLabel(row.number_key ?? null)}</span> : null}
                </td>
                <td className="px-3 py-2">
                  <DateField readOnly={!canWrite} value={checklistDateDisplay(row.doc_date)} onChange={value => { changeRow(row.id, { doc_date: normalizeChecklistDate(value), auto_date: false }); void saveRow(row.id); }} />
                  {row.auto_date ? <span className="mt-1 block text-[11px] text-muted-foreground">tự lấy · {checklistSourceLabel(row.date_key ?? null)}</span> : null}
                </td>
                <td className="px-3 py-2"><textarea aria-label={`Ghi chú ${number}`} readOnly={!canWrite} rows={2} value={row.note} onChange={event => changeRow(row.id, { note: event.target.value })} onBlur={() => void saveRow(row.id)} className="w-full resize-y rounded-md border border-input bg-background px-2 py-1.5 outline-none focus:border-primary read-only:bg-muted" /></td>
                <td className="px-2 py-2"><RowActions row={row} index={numbered.findIndex(item => item.row.id === row.id)} count={numbered.length} canWrite={canWrite} isAdmin={isAdmin} busy={busy} onMove={moveRow} onDelete={removeRow} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!visible.length ? <p className="px-4 py-10 text-center text-sm text-muted-foreground">Không còn mục nào thiếu.</p> : null}
      <footer className="border-t border-border px-4 py-2 text-xs text-muted-foreground">Mẫu: {activeTemplate?.name ?? methodLabel(checklist.method)} · Số thứ tự tự đánh lại trong từng phần.</footer>
    </section>
  );
}

function rowFingerprint(row: TenderChecklistItem) {
  return JSON.stringify([row.label, row.doc_number, row.doc_date, row.note, row.auto_number, row.auto_date]);
}

function RowActions({ row, index, count, canWrite, isAdmin, busy, onMove, onDelete }: {
  row: TenderChecklistItem;
  index: number;
  count: number;
  canWrite: boolean;
  isAdmin: boolean;
  busy: boolean;
  onMove: (row: TenderChecklistItem, direction: -1 | 1) => Promise<void>;
  onDelete: (row: TenderChecklistItem) => Promise<void>;
}) {
  return <div className="flex items-center justify-end gap-0.5">
    {canWrite ? <><Button variant="ghost" size="icon" className="size-7" disabled={busy || index <= 0} aria-label="Đưa dòng lên" onClick={() => void onMove(row, -1)}><ArrowUp /></Button><Button variant="ghost" size="icon" className="size-7" disabled={busy || index >= count - 1} aria-label="Đưa dòng xuống" onClick={() => void onMove(row, 1)}><ArrowDown /></Button></> : null}
    {isAdmin ? <ConfirmDelete title={`Xoá ${row.kind === 'section' ? 'phần' : 'dòng'} này?`} description="Chỉ xoá khỏi checklist của gói thầu này; mẫu checklist không thay đổi." onConfirm={() => onDelete(row)}><Button variant="ghost" size="icon" className="size-7" disabled={busy} aria-label="Xoá dòng checklist"><Trash2 className="text-destructive" /></Button></ConfirmDelete> : null}
  </div>;
}
