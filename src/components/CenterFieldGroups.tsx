import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderOpen, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { ConfirmDelete } from '@/components/ConfirmDelete';
import { normKey } from '@/lib/template-values';

/** Field groups are shared per procurement method: the same rows drive tender Data Center layouts. */
export function useCenterGroups(method: string | null, userId: string | null) {
  const queryClient = useQueryClient();
  const order = useQuery({ queryKey: ['tender_center_field_order', method], enabled: !!method, queryFn: async () => {
    const r = await supabase.from('tender_center_field_order').select('method,field_key,sort_order,group_id').eq('method', method ?? '');
    if (r.error) throw r.error; return r.data ?? [];
  }});
  const groups = useQuery({ queryKey: ['tender_center_field_group', method], enabled: !!method, queryFn: async () => {
    const r = await supabase.from('tender_center_field_group').select('id,name,sort_order').eq('method', method ?? '').order('sort_order').order('created_at');
    if (r.error) throw r.error; return r.data ?? [];
  }});
  const ids = new Set((groups.data ?? []).map(g => g.id));
  const groupOf = (key: string) => { const g = (order.data ?? []).find(r => r.field_key === normKey(key))?.group_id ?? null; return g && ids.has(g) ? g : null; };
  async function run(fn: () => PromiseLike<{ error: { message: string } | null }>, ok?: string) {
    const r = await fn(); if (r.error) { toast.error('Không lưu được đầu mục', { description: r.error.message }); return; }
    await Promise.all([queryClient.invalidateQueries({ queryKey: ['tender_center_field_group', method] }), queryClient.invalidateQueries({ queryKey: ['tender_center_field_order', method] })]);
    if (ok) toast.success(ok);
  }
  function assign(key: string, groupId: string | null) {
    if (!method) return;
    const field_key = normKey(key);
    const existing = (order.data ?? []).find(r => r.field_key === field_key);
    const sort_order = existing?.sort_order ?? Math.max(0, ...(order.data ?? []).map(r => r.sort_order)) + 1;
    return run(() => supabase.from('tender_center_field_order').upsert({ method, field_key, sort_order, group_id: groupId, updated_by: userId }, { onConflict: 'method,field_key' }));
  }
  return { groups: groups.data ?? [], loading: order.isLoading || groups.isLoading, error: order.error || groups.error, groupOf, assign, run };
}

export function CenterGroupManager({ method, state, canWrite }: { method: string; state: ReturnType<typeof useCenterGroups>; canWrite: boolean }) {
  const [name, setName] = useState('');
  async function add() {
    const v = name.trim(); if (!v) return;
    await state.run(() => supabase.from('tender_center_field_group').insert({ method, name: v, sort_order: state.groups.length + 1 }), 'Đã thêm đầu mục');
    setName('');
  }
  return <div className="space-y-2 border-b border-border px-4 py-3">
    <p className="text-xs text-muted-foreground">Đầu mục dùng chung cho mọi gói thầu cùng hình thức; chọn đầu mục ở cột “Đầu mục” để xếp trường.</p>
    {canWrite ? <div className="flex gap-2"><input className="input flex-1" placeholder="Tên đầu mục lớn, ví dụ: 1. Kế hoạch lựa chọn nhà thầu" value={name} onChange={e => setName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void add(); } }} /><Button variant="outline" size="sm" disabled={!name.trim()} onClick={() => void add()}><Plus className="size-4" />Thêm đầu mục</Button></div> : null}
    <div className="flex flex-wrap gap-2">{state.groups.map(g => <span key={g.id} className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-1 text-xs">
      <FolderOpen className="size-3.5 text-muted-foreground" />
      {canWrite ? <input className="w-48 bg-transparent font-medium outline-hidden" defaultValue={g.name} aria-label="Tên đầu mục" onBlur={e => { const v = e.target.value.trim(); if (v && v !== g.name) void state.run(() => supabase.from('tender_center_field_group').update({ name: v }).eq('id', g.id)); }} /> : <span className="font-medium">{g.name}</span>}
      {canWrite ? <ConfirmDelete title="Xóa đầu mục?" description="Các trường chuyển về Chưa phân đầu mục ở mọi gói thầu cùng hình thức. Không đổi giá trị đã nhập." onConfirm={() => state.run(() => supabase.from('tender_center_field_group').delete().eq('id', g.id), 'Đã xóa đầu mục')}><Button variant="ghost" size="icon" className="size-6" aria-label={`Xóa đầu mục ${g.name}`}><Trash2 className="size-3.5" /></Button></ConfirmDelete> : null}
    </span>)}</div>
  </div>;
}
