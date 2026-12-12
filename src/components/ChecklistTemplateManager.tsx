import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Copy, Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { EmptyState } from '@/components/EmptyState';
import { PageHeader } from '@/components/PageHeader';
import { TENDER_METHODS, methodLabel } from '@/lib/methods';
import { checklistLabels, DEFAULT_CHECKLIST_LABELS, romanNumber, type ChecklistLabels, type ChecklistTemplate, type ChecklistTemplateItem } from '@/lib/checklist';
import { KHLCNT_FIELDS } from '@/lib/khlcnt';
import { SIGNER_FIELDS } from '@/lib/tender-controls';

export function ChecklistTemplateManager({ initialMethod }: { initialMethod: string }) {
  const { isAdmin, canTender, user } = useAuth();
  const queryClient = useQueryClient();
  const [method, setMethod] = useState(initialMethod);
  const [source, setSource] = useState('');
  const [busy, setBusy] = useState(false);
  const templates = useQuery({
    queryKey: ['checklist_templates'], enabled: isAdmin && canTender,
    queryFn: async () => {
      const result = await supabase.from('checklist_templates').select('*').order('method');
      if (result.error) throw result.error;
      return result.data.map(row => ({ ...row, col_labels: checklistLabels(row.col_labels) })) as ChecklistTemplate[];
    },
  });
  const template = templates.data?.find(row => row.method === method);
  async function refresh() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ['checklist_templates'] }),
      queryClient.invalidateQueries({ queryKey: ['checklist_template_items'] }),
      queryClient.invalidateQueries({ queryKey: ['tender_document_checklist'] }),
    ]);
  }
  async function create(copy: boolean) {
    if (!isAdmin || !canTender) return;
    setBusy(true);
    try {
      if (copy) {
        if (!source) throw new Error('Chọn hình thức có mẫu để nhân bản.');
        const result = await supabase.rpc('copy_checklist_template', { _source_id: source, _method: method });
        if (result.error) throw result.error;
      } else {
        const result = await supabase.from('checklist_templates').insert({ method, name: `Checklist ${methodLabel(method)}`, title: `CHECKLIST VĂN BẢN — ${methodLabel(method).toLocaleUpperCase('vi')}`, col_labels: DEFAULT_CHECKLIST_LABELS, updated_by: user?.id ?? null });
        if (result.error) throw result.error;
      }
      await refresh();
      toast.success(copy ? 'Đã nhân bản mẫu sang hình thức này' : 'Đã tạo mẫu checklist');
    } catch (error) { toast.error('Không tạo được mẫu', { description: (error as Error).message }); }
    finally { setBusy(false); }
  }
  if (!isAdmin || !canTender) return <EmptyState title="Chỉ quản trị viên có quyền Đấu thầu được quản lý mẫu checklist" />;
  return <div className="space-y-5">
    <PageHeader title="Mẫu checklist văn bản" description="Mẫu riêng theo hình thức lựa chọn nhà thầu. Checklist đã tạo ở các gói thầu không thay đổi khi sửa mẫu." />
    <label className="flex max-w-xl flex-col gap-2 text-sm font-medium">Hình thức lựa chọn nhà thầu
      <select aria-label="Hình thức mẫu checklist" className="input" value={method} onChange={event => setMethod(event.target.value)} disabled={busy}>
        {TENDER_METHODS.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
      </select>
    </label>
    {templates.isLoading ? <p className="text-muted-foreground">Đang tải mẫu…</p> : templates.error ? <EmptyState title="Không tải được mẫu" description={templates.error.message} /> : template ?
      <TemplateEditor key={template.id + template.updated_at} template={template} onRefresh={refresh} /> :
      <div className="space-y-4 border-y border-border py-6">
        <h2 className="font-semibold">Chưa có mẫu cho {methodLabel(method)}</h2>
        <Button disabled={busy} onClick={() => void create(false)}><Plus />Tạo mẫu trống</Button>
        <div className="flex max-w-2xl flex-wrap items-center gap-2">
          <select aria-label="Hình thức nguồn để nhân bản" className="input min-w-0 flex-1" value={source} onChange={event => setSource(event.target.value)} disabled={busy}>
            <option value="">Chọn hình thức có mẫu…</option>
            {templates.data?.filter(row => row.method !== method).map(row => <option key={row.id} value={row.id}>{methodLabel(row.method)}</option>)}
          </select>
          <Button variant="outline" disabled={busy || !source} onClick={() => void create(true)}>{busy ? <Loader2 className="animate-spin" /> : <Copy />}Nhân bản từ hình thức khác</Button>
        </div>
      </div>}
  </div>;
}

function TemplateEditor({ template, onRefresh }: { template: ChecklistTemplate; onRefresh: () => Promise<void> }) {
  const { user } = useAuth();
  const [name, setName] = useState(template.name);
  const [title, setTitle] = useState(template.title);
  const [labels, setLabels] = useState<ChecklistLabels>(template.col_labels);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const queryClient = useQueryClient();
  const rows = useQuery({
    queryKey: ['checklist_template_items', template.id],
    queryFn: async () => {
      const result = await supabase.from('checklist_template_items').select('*').eq('template_id', template.id).order('sort_order');
      if (result.error) throw result.error;
      return result.data as ChecklistTemplateItem[];
    },
  });
  const mappings = useQuery({
    queryKey: ['checklist_source_keys', template.method],
    queryFn: async () => {
      const result = await supabase.from('template_mappings').select('placeholder,source_field,label,templates!inner(method,module)').eq('templates.method', template.method).eq('templates.module', 'tender');
      if (result.error) throw result.error;
      return result.data;
    },
  });
  const keys = new Map<string, string>([...KHLCNT_FIELDS, ...SIGNER_FIELDS].map(field => [field.key, field.label]));
  for (const mapping of mappings.data ?? []) keys.set(mapping.source_field || mapping.placeholder, mapping.label);
  keys.set('contract', 'Hợp đồng của gói');
  keys.set('payment_request', 'Ngày đề nghị thanh toán mới nhất');
  const list = rows.data ?? [];
  async function run(action: () => Promise<void>) {
    setBusy(true); setStatus('Đang lưu…');
    try { await action(); setStatus('Đã lưu'); }
    catch (error) { setStatus('Chưa lưu được'); toast.error('Không lưu được mẫu checklist', { description: (error as Error).message }); }
    finally { setBusy(false); }
  }
  async function refreshRows() {
    await queryClient.invalidateQueries({ queryKey: ['checklist_template_items', template.id] });
  }
  async function saveMetadata() {
    if (!name.trim() || !title.trim()) throw new Error('Tên mẫu và tiêu đề không được để trống.');
    const result = await supabase.from('checklist_templates').update({ name: name.trim(), title: title.trim(), col_labels: checklistLabels(labels), updated_by: user?.id ?? null }).eq('id', template.id).eq('updated_at', template.updated_at).select('id').maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw new Error('Mẫu vừa được người khác sửa; hãy tải lại trước khi lưu.');
    await onRefresh();
    toast.success('Đã lưu tiêu đề và nhãn cột');
  }
  async function edit(row: ChecklistTemplateItem, patch: Partial<Pick<ChecklistTemplateItem, 'label' | 'number_key' | 'date_key'>>) {
    const result = await supabase.from('checklist_template_items').update(patch).eq('id', row.id).eq('updated_at', row.updated_at).select('id').maybeSingle();
    if (result.error) throw result.error;
    if (!result.data) throw new Error('Dòng vừa được thay đổi; hãy tải lại mẫu trước khi lưu.');
    await refreshRows();
  }
  async function add(kind: 'section' | 'item') {
    const result = await supabase.from('checklist_template_items').insert({ template_id: template.id, kind, label: kind === 'section' ? 'PHẦN MỚI' : 'Văn bản mới', sort_order: Math.max(0, ...list.map(row => row.sort_order)) + 1 });
    if (result.error) throw result.error;
    await refreshRows();
  }
  async function remove(row: ChecklistTemplateItem) {
    const result = await supabase.from('checklist_template_items').delete().eq('id', row.id);
    if (result.error) throw result.error;
    await refreshRows();
  }
  async function move(index: number, direction: -1 | 1) {
    const ordered = list.map(row => row.id);
    const row = ordered[index];
    if (!row || index + direction < 0 || index + direction >= ordered.length) return;
    ordered.splice(index, 1); ordered.splice(index + direction, 0, row);
    const result = await supabase.rpc('reorder_checklist_template_items', { _template_id: template.id, _item_ids: ordered });
    if (result.error) throw result.error;
    await refreshRows();
  }
  let section = 0, item = 0;
  return <section className="space-y-4">
    <div className="grid gap-4 md:grid-cols-2">
      <label className="space-y-1 text-sm font-medium">Tên mẫu<input className="input" value={name} onChange={event => setName(event.target.value)} /></label>
      <label className="space-y-1 text-sm font-medium">Tiêu đề checklist<input className="input" value={title} onChange={event => setTitle(event.target.value)} /></label>
    </div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
      {(Object.keys(DEFAULT_CHECKLIST_LABELS) as (keyof ChecklistLabels)[]).map(key => <label key={key} className="space-y-1 text-xs font-medium">Nhãn cột {DEFAULT_CHECKLIST_LABELS[key]}<input className="input" value={labels[key]} onChange={event => setLabels(current => ({ ...current, [key]: event.target.value }))} /></label>)}
    </div>
    <div className="flex flex-wrap items-center gap-2">
      <Button disabled={busy} onClick={() => void run(saveMetadata)}><Save />Lưu tiêu đề và nhãn cột</Button>
      <Button variant="outline" disabled={busy} onClick={() => void run(() => add('section'))}><Plus />Thêm phần</Button>
      <Button variant="outline" disabled={busy} onClick={() => void run(() => add('item'))}><Plus />Thêm dòng</Button>
      <span className="text-xs text-muted-foreground" aria-live="polite">{status}</span>
    </div>
    <datalist id="checklist-source-keys">{[...keys].map(([key, label]) => <option key={key} value={key}>{label}</option>)}</datalist>
    {rows.error ? <p role="alert" className="text-destructive">{rows.error.message}</p> : null}
    <div className="overflow-x-auto border-y border-border">
      <table className="w-full min-w-[850px] text-sm">
        <thead className="bg-muted/40 text-left"><tr><th className="p-3">STT</th><th className="p-3">Nội dung</th><th className="p-3">Khóa số văn bản</th><th className="p-3">Khóa ngày</th><th className="p-3">Thao tác</th></tr></thead>
        <tbody>{list.map((row, index) => {
          if (row.kind === 'section') { section += 1; item = 0; } else item += 1;
          const number = row.kind === 'section' ? romanNumber(section) : String(item);
          return <tr key={row.id} className={row.kind === 'section' ? 'border-t border-border bg-muted/30' : 'border-t border-border'}>
            <td className="p-3 text-center">{number}</td>
            <td className="w-[40%] p-2"><textarea key={row.updated_at} aria-label={`Nội dung mẫu ${index + 1}`} className="input min-h-14" defaultValue={row.label} onBlur={event => { if (event.target.value !== row.label) void run(() => edit(row, { label: event.target.value })); }} /></td>
            {(['number_key', 'date_key'] as const).map(key => <td className="p-2" key={key}>{row.kind === 'item' ? <input key={row.updated_at} aria-label={`${key === 'number_key' ? 'Khóa số' : 'Khóa ngày'} ${index + 1}`} className="input" list="checklist-source-keys" defaultValue={row[key] ?? ''} onBlur={event => { const value = event.target.value.trim() || null; if (value !== row[key]) void run(() => edit(row, { [key]: value })); }} /> : null}</td>)}
            <td className="p-2"><div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" title="Đưa dòng lên" aria-label="Đưa dòng mẫu lên" disabled={busy || index === 0} onClick={() => void run(() => move(index, -1))}><ArrowUp /></Button>
              <Button variant="ghost" size="icon" title="Đưa dòng xuống" aria-label="Đưa dòng mẫu xuống" disabled={busy || index === list.length - 1} onClick={() => void run(() => move(index, 1))}><ArrowDown /></Button>
              <ConfirmDelete title={`Xóa ${row.kind === 'section' ? 'phần' : 'dòng'} khỏi mẫu?`} description="Chỉ xóa dòng mẫu này. Các dòng khác và checklist đã tạo của các gói thầu được giữ nguyên." onConfirm={() => run(() => remove(row))}><Button variant="ghost" size="icon" disabled={busy} aria-label="Xóa dòng mẫu"><Trash2 className="text-destructive" /></Button></ConfirmDelete>
            </div></td>
          </tr>;
        })}</tbody>
      </table>
    </div>
    {!list.length ? <p className="py-8 text-center text-muted-foreground">Chưa có dòng. Hãy thêm phần và các văn bản cho mẫu này.</p> : null}
  </section>;
}