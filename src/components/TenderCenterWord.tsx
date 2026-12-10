import { useEffect, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, Loader2, GripVertical, RotateCcw, Plus, Trash2, FolderOpen } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { DateField, isDateField } from '@/components/DateField';
import { DocxPreviewDialog } from '@/components/DocxPreviewDialog';
import { KHLCNT_FIELDS } from '@/lib/khlcnt';
import { centerFields, centerExportValues, centerTemplatesForMethod, orderCenterMappings, sortCenterFields, centerMoveOrder } from '@/lib/tender-center';
import { methodLabel } from '@/lib/methods';
import { tenderMappings } from '@/lib/tender-template-data';
import { fillMappings, loadInheritedSources } from '@/lib/template-resolve';
import { renderAndDownloadDocx, type DelimiterStyle } from '@/lib/docx';
import { recordExport } from '@/lib/export-history';
import { orderedTenderTemplates } from '@/lib/tender-controls';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { normKey } from '@/lib/template-values';
import { centerFieldUsage } from '@/lib/region-sync-values';

export function useTenderCenterMappings() {
  return useQuery({ queryKey: ['template_mappings', 'tender-center'], queryFn: async () => {
    const [result, inherited] = await Promise.all([
      supabase.from('template_mappings').select('template_id,placeholder,label,source_field,value,date_format,sort_order,created_at,templates!inner(module)').eq('templates.module', 'tender').order('sort_order').limit(5000),
      loadInheritedSources('tender'),
    ]);
    if (result.error) throw result.error;
    return { rows: result.data ?? [], inherited };
  }});
}

export function TenderCenterWord({ tenderId, method, values, onChange, onSave, canWrite, excludedKeys }: {
  tenderId: string; method: string | null; values: Record<string, string>; onChange: (key: string, value: string) => void;
  onSave: () => Promise<boolean>; canWrite: boolean; excludedKeys: string[];
}) {
  const mappings = useTenderCenterMappings();
  const { user, profile } = useAuth();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);
  const [ordering, setOrdering] = useState(false);
  const [selectedTemplateId, setSelectedTemplateId] = useState('all');
  const [fieldOrdering, setFieldOrdering] = useState(false);
  const [dragKey, setDragKey] = useState<string | null>(null);
  const [dropAt, setDropAt] = useState<{ key: string; after: boolean } | null>(null);
  const [dropTpl, setDropTpl] = useState<{ id: string; after: boolean } | null>(null);
  const fieldOrder = useQuery({queryKey:['tender_center_field_order',method],enabled:!!method,queryFn:async()=>{
    const result=await supabase.from('tender_center_field_order').select('method,field_key,sort_order,group_id').eq('method',method ?? '');
    if(result.error) throw result.error; return result.data ?? [];
  }});
  const groups = useQuery({queryKey:['tender_center_field_group',method],enabled:!!method,queryFn:async()=>{
    const result=await supabase.from('tender_center_field_group').select('id,name,sort_order').eq('method',method ?? '').order('sort_order').order('created_at');
    if(result.error) throw result.error; return result.data ?? [];
  }});
  const [newGroup, setNewGroup] = useState('');
  const [dragGroupId, setDragGroupId] = useState<string | null>(null);
  const [now, setNow] = useState(0);
  useEffect(() => { setNow(Date.now()); }, []);
  const [preview, setPreview] = useState<{ templateId: string; title: string; fileName: string; source: ArrayBuffer; style: DelimiterStyle; data: Record<string, string> } | null>(null);
  const templates = useQuery({ queryKey: ['templates', 'tender-center'], queryFn: async () => {
    const result = await supabase.from('templates').select('id,name,source_docx_path,delimiter_style,method').eq('module','tender').order('sort_order');
    if (result.error) throw result.error;
    return result.data ?? [];
  }});
  const order = useQuery({ queryKey: ['tender_template_order', tenderId], queryFn: async () => {
    const {data,error} = await supabase.from('tender_template_order').select('template_id,sort_order').eq('tender_id',tenderId);
    if(error) throw error;
    return data;
  }});
  const methodTemplates = orderedTenderTemplates(centerTemplatesForMethod(templates.data ?? [], method), order.data ?? []);
  const [dragTemplateId, setDragTemplateId] = useState<string | null>(null);
  async function move(templateId: string, targetId: string, after = false) {
    if (!canWrite || ordering || busy || order.isLoading || order.error || templateId === targetId) return;
    const index = methodTemplates.findIndex(t => t.id === templateId);
    const target = methodTemplates.findIndex(t => t.id === targetId);
    if (index < 0 || target < 0) return;
    const next = [...methodTemplates];
    const [current] = next.splice(index, 1);
    if (!current) return;
    const at = next.findIndex(t => t.id === targetId);
    next.splice(at + (after ? 1 : 0), 0, current);
    if (next.every((t, i) => t.id === methodTemplates[i]?.id)) return;
    setOrdering(true);
    const {error} = await supabase.from('tender_template_order').upsert(next.map((t,i) => ({tender_id:tenderId,template_id:t.id,sort_order:i+1})),{onConflict:'tender_id,template_id'});
    if(error) toast.error('Không lưu được thứ tự', {description:error.message});
    else await queryClient.invalidateQueries({queryKey:['tender_template_order',tenderId]});
    setOrdering(false);
  }
  const selectedTemplates = methodTemplates.filter(t => selectedTemplateId === 'all' || t.id === selectedTemplateId);
  const selectedMappings = orderCenterMappings(mappings.data?.rows ?? [], selectedTemplates);
  const allDefaultFields = centerFields(orderCenterMappings(mappings.data?.rows ?? [], methodTemplates), mappings.data?.inherited ?? new Map(), KHLCNT_FIELDS).filter(f => !excludedKeys.includes(f.key));
  const allFields = sortCenterFields(allDefaultFields,fieldOrder.data ?? [],method);
  const visibleKeys = new Set(centerFields(selectedMappings,mappings.data?.inherited ?? new Map(),KHLCNT_FIELDS).map(f=>normKey(f.key)));
  const fields = allFields.filter(f=>visibleKeys.has(normKey(f.key)));
  const groupOf = new Map((fieldOrder.data ?? []).map(r=>[normKey(r.field_key), r.group_id as string | null]));
  async function moveField(key: string, target: string | null, groupId: string | null, after = false) {
    if(!canWrite || !method || fieldOrdering || fieldOrder.isLoading || fieldOrder.error || key===target) return;
    setFieldOrdering(true);
    try {
      const rows=centerMoveOrder(method,allFields,fieldOrder.data ?? [],key,target,groupId,user?.id ?? null,after);
      const result=await supabase.from('tender_center_field_order').upsert(rows,{onConflict:'method,field_key'});
      if(result.error) throw result.error;
      await queryClient.invalidateQueries({queryKey:['tender_center_field_order',method]});
    }catch(e){toast.error('Không lưu được vị trí trường',{description:(e as Error).message});}finally{setFieldOrdering(false);setDragKey(null);setDropAt(null);}
  }
  async function groupAction(run: () => PromiseLike<{ error: { message: string } | null }>, ok?: string) {
    const result=await run(); if(result.error){toast.error('Không lưu được đầu mục',{description:result.error.message});return;}
    await queryClient.invalidateQueries({queryKey:['tender_center_field_group',method]});
    await queryClient.invalidateQueries({queryKey:['tender_center_field_order',method]});
    if(ok) toast.success(ok);
  }
  async function addGroup() {
    const name=newGroup.trim(); if(!name||!method||!canWrite) return;
    await groupAction(()=>supabase.from('tender_center_field_group').insert({method,name,sort_order:(groups.data?.length ?? 0)+1}),'Đã thêm đầu mục');
    setNewGroup('');
  }
  async function moveGroup(id: string, targetId: string) {
    const list=[...(groups.data ?? [])]; const from=list.findIndex(g=>g.id===id); const to=list.findIndex(g=>g.id===targetId);
    if(from<0||to<0||from===to||!method) return; const [g]=list.splice(from,1); if(!g) return; list.splice(to,0,g);
    await groupAction(()=>supabase.from('tender_center_field_group').upsert(list.map((x,i)=>({id:x.id,method,name:x.name,sort_order:i+1}))));
  }
  async function resetFieldOrder() {
    if(!method || !canWrite || fieldOrdering) return;setFieldOrdering(true);
    try {const result=await supabase.from('tender_center_field_order').delete().eq('method',method);if(result.error)throw result.error;await queryClient.invalidateQueries({queryKey:['tender_center_field_order',method]});toast.success('Đã đặt lại thứ tự mặc định');}
    catch(e){toast.error('Không đặt lại được thứ tự',{description:(e as Error).message});}finally{setFieldOrdering(false);}
  }
  async function record(ready: NonNullable<typeof preview>) {
    await recordExport({ module: 'tender', tenderId, templateId: ready.templateId, templateName: ready.title,
      fileName: ready.fileName, data: ready.data, userId: user?.id ?? null, userEmail: profile?.email ?? user?.email ?? null });
    void queryClient.invalidateQueries({ queryKey: ['export_history'] });
  }
  async function open(template: NonNullable<typeof templates.data>[number], download: boolean) {
    if (busy || template.method !== method) return;
    setBusy(template.id);
    try {
      if (!template.source_docx_path) throw new Error('Mẫu chưa có file Word gốc');
      if (canWrite && !await onSave()) return;
      const fresh = await mappings.refetch();
      if (fresh.error) throw fresh.error;
      const data = fillMappings(tenderMappings((fresh.data?.rows ?? []).filter(m => m.template_id === template.id)), centerExportValues(values), fresh.data?.inherited ?? new Map());
      const result = await supabase.storage.from('templates').download(template.source_docx_path);
      if (result.error) throw result.error;
      const ready = { templateId: template.id, title: template.name, fileName: `${template.name}_${new Date().toISOString().replace(/[:.]/g,'-')}.docx`, source: await result.data.arrayBuffer(), style: (template.delimiter_style as DelimiterStyle) ?? 'curly', data };
      if (download) {
        await renderAndDownloadDocx(ready.source, ready.style, ready.data, ready.fileName);
        await record(ready);
        toast.success('Đã xuất file Word');
      } else setPreview(ready);
    } catch (e) { toast.error('Không xuất được mẫu', { description: (e as Error).message }); }
    finally { setBusy(null); }
  }
  return <>
    <section className="panel">
      <header className="border-b border-border px-4 py-3"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Trường dữ liệu từ mẫu Word</h2>{canWrite?<ConfirmDelete title="Đặt lại thứ tự trường mặc định?" description={`Áp dụng cho mọi gói thầu hình thức ${methodLabel(method)}. Không đổi giá trị đã nhập.`} confirmLabel="Đặt lại" onConfirm={resetFieldOrder}><Button variant="outline" size="sm" disabled={fieldOrdering||fieldOrder.isLoading||!!fieldOrder.error}><RotateCcw className="size-4"/>Đặt lại thứ tự mặc định</Button></ConfirmDelete>:null}</div><p className="mt-1 text-xs text-muted-foreground">Thứ tự áp dụng cho mọi gói thầu hình thức {methodLabel(method)}</p></header>
      <div className="px-4 pt-4">
        <label className="mb-1 block text-xs font-medium text-muted-foreground" htmlFor="tender-word-template">Mẫu Word</label>
        <select id="tender-word-template" className="input w-full" value={selectedTemplateId} onChange={e => setSelectedTemplateId(e.target.value)}>
          <option value="all">Tất cả mẫu theo hình thức</option>
          {methodTemplates.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
      </div>
      {!templates.isLoading && !templates.error && methodTemplates.length === 0 ? <p className="px-4 pt-3 text-sm text-muted-foreground">{method ? 'Chưa có mẫu Word cho hình thức này.' : 'Gói thầu chưa chọn hình thức lựa chọn nhà thầu.'}</p> : null}
      {fieldOrder.error ? <p className="p-4 text-sm text-destructive">Không tải được thứ tự trường.</p> : null}
      {mappings.error ? <p className="p-4 text-sm text-destructive">Không tải được trường dữ liệu từ mẫu.</p> : mappings.isLoading ? <Loader2 className="m-4 size-4 animate-spin" /> :
        <div className="space-y-4 p-4">
        {canWrite && method ? <div className="flex gap-2"><input className="input flex-1" placeholder="Tên đầu mục lớn, ví dụ: 1. Kế hoạch lựa chọn nhà thầu" value={newGroup} onChange={e=>setNewGroup(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void addGroup();}}}/><Button variant="outline" disabled={!newGroup.trim()} onClick={()=>void addGroup()}><Plus className="size-4"/>Thêm đầu mục</Button></div> : null}
        {canWrite ? <p className="text-xs text-muted-foreground">Giữ và kéo ô dữ liệu để đổi vị trí hoặc thả vào đầu mục.</p> : null}
        {[...(groups.data ?? []).map(g=>({id:g.id as string|null,name:g.name})), {id:null,name:(groups.data?.length ? 'Chưa phân đầu mục' : '')}].map(group => {
          const groupFields=fields.filter(f=>{const g=groupOf.get(normKey(f.key)) ?? null;const eff=g&&(groups.data ?? []).some(x=>x.id===g)?g:null;return eff===group.id;});
          if(group.id===null && groupFields.length===0 && groups.data?.length) return null;
          return <div key={group.id ?? 'none'} className={group.id || groups.data?.length ? 'rounded-lg border border-border' : ''} onDragOver={e=>{if(canWrite&&(dragKey||dragGroupId))e.preventDefault();}} onDrop={e=>{e.preventDefault();if(dragKey)void moveField(dragKey,null,group.id);else if(dragGroupId&&group.id)void moveGroup(dragGroupId,group.id);setDropAt(null);setDragGroupId(null);}}>
            {group.name ? <div className={`flex items-center gap-2 border-b border-border bg-muted/40 px-3 py-2 ${canWrite&&group.id?'cursor-grab':''}`} draggable={canWrite&&!!group.id} onDragStart={e=>{if(!group.id)return;setDragGroupId(group.id);e.dataTransfer.setData('text/plain',group.id);}} onDragEnd={()=>setDragGroupId(null)}>
              <FolderOpen className="size-4 text-muted-foreground"/>
              {canWrite&&group.id ? <input className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-hidden" defaultValue={group.name} aria-label="Tên đầu mục" onBlur={e=>{const v=e.target.value.trim();if(v&&v!==group.name&&group.id)void groupAction(()=>supabase.from('tender_center_field_group').update({name:v}).eq('id',group.id as string));}}/> : <span className="flex-1 text-sm font-semibold">{group.name}</span>}
              <span className="text-xs text-muted-foreground">{groupFields.length} trường</span>
              {canWrite&&group.id ? <ConfirmDelete title="Xóa đầu mục?" description="Các trường trong đầu mục chuyển về Chưa phân đầu mục. Không đổi giá trị đã nhập." onConfirm={()=>groupAction(()=>supabase.from('tender_center_field_group').delete().eq('id',group.id as string),'Đã xóa đầu mục')}><Button variant="ghost" size="icon" className="size-7" aria-label={`Xóa đầu mục ${group.name}`}><Trash2 className="size-4"/></Button></ConfirmDelete> : null}
            </div> : null}
            <div className={`grid min-h-12 gap-3 md:grid-cols-2 ${group.name?'p-3':''}`}>
            {groupFields.length===0 ? <p className="text-xs text-muted-foreground md:col-span-2">Kéo ô dữ liệu vào đây.</p> : null}
            {groupFields.map(f => { const usage = centerFieldUsage(f.key, selectedMappings, mappings.data?.inherited ?? new Map(), now); const can=canWrite&&!fieldOrdering&&!fieldOrder.isLoading&&!fieldOrder.error; return <div key={f.key} data-field-key={f.key} draggable={can} title={can?'Giữ và kéo để di chuyển':undefined}
              className={`rounded-md border border-transparent p-2 transition-colors ${can?'cursor-grab hover:border-border hover:bg-muted/30 active:cursor-grabbing':''} ${dragKey===f.key?'opacity-40':''} ${dropAt?.key===f.key&&dragKey&&dragKey!==f.key?(dropAt.after?'shadow-[4px_0_0_0_var(--color-primary)] bg-primary/5':'shadow-[-4px_0_0_0_var(--color-primary)] bg-primary/5'):''}`}
              onDragStart={e=>{if((e.target as HTMLElement).closest('input,textarea,select,summary')){e.preventDefault();return;}e.stopPropagation();setDragKey(f.key);e.dataTransfer.setData('text/plain',f.key);e.dataTransfer.effectAllowed='move';}} onDragEnd={()=>{setDragKey(null);setDropAt(null);}}
              onDragOver={e=>{if(!canWrite||!dragKey)return;e.preventDefault();e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();const after=e.clientX>r.left+r.width/2;if(dropAt?.key!==f.key||dropAt.after!==after)setDropAt({key:f.key,after});}} onDrop={e=>{e.preventDefault();e.stopPropagation();const r=e.currentTarget.getBoundingClientRect();const after=e.clientX>r.left+r.width/2;if(dragKey)void moveField(dragKey,f.key,group.id,after);setDropAt(null);}}>
          <label><span className="mb-1 block text-xs font-medium text-muted-foreground">{f.label} {usage.isNew ? <span className="ml-1 text-primary">Mới</span> : null}</span>
          {isDateField(f.key, f.label) ? <DateField value={values[f.key] ?? ''} readOnly={!canWrite} onChange={v => onChange(f.key, v)} /> :
            <input className="input" value={values[f.key] ?? ''} readOnly={!canWrite} onChange={e => onChange(f.key,e.target.value)} />}
          </label><details className="mt-1 text-xs text-muted-foreground"><summary className="cursor-pointer">Dùng ở {usage.symbols} ký hiệu / {usage.templates} mẫu</summary><ul className="mt-1 space-y-1">{usage.rows.map((r,i) => <li key={`${r.template_id}:${r.placeholder}:${i}`}>{r.placeholder} → {r.source_field || f.key} · {r.label} – {methodTemplates.find(t=>t.id===r.template_id)?.name}</li>)}</ul></details>
        </div>; })}</div></div>; })}
        </div>}
    </section>
    <section className="panel">
      <header className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Xuất Word theo gói thầu</h2></header>
      {order.error ? <p className="p-4 text-destructive">Không tải được thứ tự mẫu theo gói.</p> : null}
      {templates.error ? <p className="p-4 text-destructive">Không tải được mẫu Word.</p> : <ul className="divide-y divide-border px-4">{selectedTemplates.map(t => <li className={`flex flex-wrap items-center gap-2 py-3 ${dragTemplateId===t.id?'opacity-50':''} ${dropTpl?.id===t.id&&dragTemplateId&&dragTemplateId!==t.id?(dropTpl.after?'shadow-[0_3px_0_0_var(--color-primary)]':'shadow-[0_-3px_0_0_var(--color-primary)]'):''}`} key={t.id} onDragOver={e=>{if(!canWrite||!dragTemplateId)return;e.preventDefault();const r=e.currentTarget.getBoundingClientRect();const after=e.clientY>r.top+r.height/2;if(dropTpl?.id!==t.id||dropTpl.after!==after)setDropTpl({id:t.id,after});}} onDrop={e=>{e.preventDefault();const r=e.currentTarget.getBoundingClientRect();const after=e.clientY>r.top+r.height/2;if(dragTemplateId)void move(dragTemplateId,t.id,after);setDragTemplateId(null);setDropTpl(null);}}>
        {canWrite ? <Button size="icon" variant="ghost" className="cursor-grab" title="Kéo để đổi thứ tự" aria-label={`Kéo mẫu ${t.name}`} draggable={!ordering && !busy && !order.isLoading && !order.error} disabled={ordering || !!busy || order.isLoading || !!order.error} onDragStart={e=>{setDragTemplateId(t.id);e.dataTransfer.setData('text/plain',t.id);e.dataTransfer.effectAllowed='move';}} onDragEnd={()=>{setDragTemplateId(null);setDropTpl(null);}}><GripVertical className="size-4" /></Button> : null}
        <span className="w-6 text-sm text-muted-foreground">{methodTemplates.findIndex(item => item.id === t.id)+1}.</span>
        <span className="min-w-0 flex-1 text-sm font-medium">{t.name}</span>
        
        <Button variant="outline" disabled={!!busy || mappings.isLoading || !!mappings.error} onClick={() => void open(t,false)}><Eye className="size-4" />Xem trước</Button>
        {canWrite ? <Button disabled={!!busy || mappings.isLoading || !!mappings.error} onClick={() => void open(t,true)}>{busy === t.id ? <Loader2 className="size-4 animate-spin" /> : <Download className="size-4" />}Xuất Word</Button> : null}
      </li>)}</ul>}
    </section>
    {preview ? <DocxPreviewDialog {...preview} readOnly={!canWrite} onClose={() => setPreview(null)} onExport={async () => {
      await renderAndDownloadDocx(preview.source, preview.style, preview.data, preview.fileName);
      await record(preview);
    }} /> : null}
  </>;
}