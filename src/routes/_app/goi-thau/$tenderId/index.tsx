import { useCallback, useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Circle, FileUp, FolderOpen, Loader2, Save, Trash2, RotateCcw, Undo2, Redo2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { ScrollTabs } from "@/components/ScrollTabs";
import { StatusBadge } from "@/components/StatusBadge";
import { methodLabel } from "@/lib/methods";
import { TENDER_STATUS } from "@/lib/domain";
import {
  CONTRACTOR_ROLES,
  DATA_CENTER_GROUPS,
  SOURCE_CATEGORIES,
  STEP_STATUS,
  formatMoney,
} from "@/lib/tender";

import { formatDateTime } from "@/lib/format";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { DateField, isDateField } from "@/components/DateField";
import { formatThousands, readVietnameseMoney } from "@/lib/money";
import { cn } from "@/lib/utils";
import { Button } from '@/components/ui/button';
import { TenderCenterWord } from '@/components/TenderCenterWord';
import { TenderSignerDirectory } from '@/components/TenderSignerDirectory';
import { SIGNER_FIELDS } from '@/lib/tender-controls';
import { centerKey, resetCenterValues } from '@/lib/tender-center';
import { loadTenderSharedValues } from '@/lib/tender-shared';
import { UnsavedDataGuard, type LeaveCheck } from '@/components/UnsavedDataGuard';
import { hasUnsavedValues } from '@/lib/unsaved-values';
import { useInputHistory } from '@/hooks/useInputHistory';
import { nonwinningBidders, nonwinningCandidates } from '@/lib/tender-stats';
import { TenderDocumentChecklist } from '@/components/TenderDocumentChecklist';

export const Route = createFileRoute("/_app/goi-thau/$tenderId/")({
  head: () => ({
    meta: [
      { title: "Hồ sơ gói thầu — OfficeFlow" },
      {
        name: "description",
        content:
          "Hồ sơ một gói thầu: danh sách bước cần làm, tài liệu nguồn, dữ liệu chung và thông tin tổng hợp.",
      },
      { property: "og:title", content: "Hồ sơ gói thầu — OfficeFlow" },
      {
        property: "og:description",
        content: "Theo dõi từng bước, tài liệu nguồn và dữ liệu chung của một gói thầu.",
      },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TenderCaseDetail,
});

const TABS = [
  { key: "checklist", label: "Các bước" },
  { key: "sources", label: "Nguồn dữ liệu" },
  { key: "data", label: "Dữ liệu chung" },
  { key: "documents-checklist", label: "Checklist" },
  { key: "info", label: "Thông tin" },
] as const;

function TenderCaseDetail() {
  const { tenderId } = Route.useParams();
  const { canWrite, isAdmin } = useAuth();
  const [tab, setTab] = useState<(typeof TABS)[number]["key"]>("checklist");
  const leaveCheck = useRef<LeaveCheck | null>(null);
  const registerLeaveCheck = useCallback((check: LeaveCheck | null) => { leaveCheck.current = check; }, []);
  async function changeTab(next: (typeof TABS)[number]['key']) {
    if (next === tab) return;
    if (leaveCheck.current && !await leaveCheck.current()) return;
    setTab(next);
  }

  const tender = useQuery({
    queryKey: ["tender_case", tenderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tenders")
        .select("*")
        .eq("id", tenderId)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const steps = useQuery({
    queryKey: ["tender_steps", tenderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tender_steps")
        .select("*")
        .eq("tender_id", tenderId)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const list = steps.data ?? [];
  const done = list.filter((s) => s.status === "approved").length;

  if (tender.isLoading) {
    return <p className="py-16 text-center text-sm text-muted-foreground">Đang tải hồ sơ…</p>;
  }
  if (!tender.data) {
    return <EmptyState title="Không tìm thấy gói thầu này" />;
  }

  const t = tender.data;

  return (
    <div>
      <Link
        to="/goi-thau"
        className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Danh sách gói thầu
      </Link>

      <PageHeader
        title={t.name}
        description={`${t.code ?? "Chưa có mã"} · ${methodLabel(t.method)} · ${formatMoney(t.package_value)} · đã duyệt ${done}/${list.length} bước`}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge tone={TENDER_STATUS[t.status]?.tone}>
              {TENDER_STATUS[t.status]?.label ?? t.status}
            </StatusBadge>
            <Link
              to="/ho-so-dau-thau"
              search={{ tender: tenderId }}
              className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:bg-accent"
            >
              <FolderOpen className="size-4" />
              Xem hồ sơ
            </Link>
            <Link to="/ho-so-dau-thau/du-lieu" search={{ tender: tenderId }} className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium hover:bg-accent">
              Dữ liệu và xuất Word
            </Link>
          </div>
        }
      />

      <ScrollTabs role="tablist" aria-label="Chi tiết gói thầu" className="mb-4 gap-1 rounded-lg border border-border bg-card p-1">
        {TABS.map((x) => (
          <button
            key={x.key}
            type="button"
            onClick={() => void changeTab(x.key)}
            role="tab"
            aria-selected={x.key === tab}
            className={cn(
              "rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
              x.key === tab
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {x.label}
          </button>
        ))}
      </ScrollTabs>

      {tab === "checklist" ? (
        <Checklist tenderId={tenderId} canWrite={canWrite} isAdmin={isAdmin} />
      ) : tab === "sources" ? (
        <Sources tenderId={tenderId} canWrite={canWrite} isAdmin={isAdmin} />
      ) : tab === "data" ? (
        <DataCenter key={tenderId} tenderId={tenderId} method={t.method} canWrite={canWrite} isAdmin={isAdmin} registerLeaveCheck={registerLeaveCheck} />
      ) : tab === "documents-checklist" ? (
        <TenderDocumentChecklist key={tenderId} tenderId={tenderId} tenderName={t.name} method={t.method} canWrite={canWrite} isAdmin={isAdmin} />
      ) : (
        <Info tender={t} />
      )}
    </div>
  );
}

/* ---------------------------------- Bước ---------------------------------- */

function Checklist({
  tenderId,
  canWrite,
  isAdmin,
}: {
  tenderId: string;
  canWrite: boolean;
  isAdmin: boolean;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [busy, setBusy] = useState<string | null>(null);

  const steps = useQuery({
    queryKey: ["tender_steps", tenderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tender_steps")
        .select("*")
        .eq("tender_id", tenderId)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  const list = steps.data ?? [];
  const done = list.filter((s) => s.status === "approved").length;

  /** Xoá một bước khỏi gói thầu — chỉ quản trị viên. */
  async function removeStep(id: string) {
    const { error } = await supabase.from("tender_steps").delete().eq("id", id);
    if (error) {
      toast.error("Không xoá được bước", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["tender_steps", tenderId] });
    void queryClient.invalidateQueries({ queryKey: ["tender_cases"] });
    toast.success("Đã xoá bước");
  }

  async function setStatus(id: string, status: string) {
    setBusy(id);
    const { error } = await supabase
      .from("tender_steps")
      .update({
        status,
        approved_at: status === "approved" ? new Date().toISOString() : null,
      })
      .eq("id", id);
    setBusy(null);
    if (error) {
      toast.error("Không cập nhật được bước", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["tender_steps", tenderId] });
    void queryClient.invalidateQueries({ queryKey: ["tender_cases"] });
  }

  if (steps.isLoading) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Đang tải…</p>;
  }
  if (list.length === 0) {
    return (
      <EmptyState
        title="Gói thầu này chưa có bước nào"
        description="Hãy thiết lập quy trình cho hình thức lựa chọn nhà thầu tương ứng ở mục Quy trình mẫu."
      />
    );
  }

  return (
    <section className="panel">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
        <div>
          <h2 className="text-sm font-semibold">
            Đã duyệt {done}/{list.length} bước
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Mở từng bước để nhập dữ liệu và xuất văn bản Word tương ứng.
          </p>
        </div>
        <div className="h-1.5 w-40 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full bg-primary"
            style={{ width: `${Math.round((done / list.length) * 100)}%` }}
          />
        </div>
      </header>
      <ul className="divide-y divide-border">
        {list.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
            <span className="w-6 shrink-0 text-xs text-muted-foreground">{s.sort_order}</span>
            {s.status === "approved" ? (
              <CheckCircle2 className="size-4 shrink-0 text-success" />
            ) : (
              <Circle className="size-4 shrink-0 text-muted-foreground" />
            )}
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{s.name}</span>
              <span className="text-xs text-muted-foreground">
                {s.template_id ? "Đã gắn mẫu Word" : "Chưa gắn mẫu Word"}
                {s.required ? "" : " · không bắt buộc"}
              </span>
            </span>
            <StatusBadge tone={STEP_STATUS[s.status]?.tone}>
              {STEP_STATUS[s.status]?.label ?? s.status}
            </StatusBadge>
            <button
              type="button"
              onClick={() =>
                void navigate({
                  to: "/goi-thau/$tenderId/buoc/$stepId",
                  params: { tenderId, stepId: s.id },
                })
              }
              className="rounded-md border border-input px-3 py-1.5 text-sm font-medium hover:bg-accent"
            >
              Mở
            </button>
            <select
              value={s.status}
              disabled={!canWrite || busy === s.id}
              onChange={(e) => void setStatus(s.id, e.target.value)}
              className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary disabled:opacity-50"
            >
              {Object.entries(STEP_STATUS).map(([key, v]) => (
                <option key={key} value={key}>
                  {v.label}
                </option>
              ))}
            </select>
            {isAdmin ? (
              <ConfirmDelete
                title={`Xoá bước "${s.name}"?`}
                description="Bước này và dữ liệu đã nhập trong bước sẽ bị xoá khỏi gói thầu."
                onConfirm={() => removeStep(s.id)}
              >
                <button
                  type="button"
                  aria-label={`Xoá bước ${s.name}`}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="size-4" />
                </button>
              </ConfirmDelete>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------ Nguồn dữ liệu ------------------------------ */

function Sources({
  tenderId,
  canWrite,
  isAdmin,
}: {
  tenderId: string;
  canWrite: boolean;
  isAdmin: boolean;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [uploading, setUploading] = useState<string | null>(null);

  const sources = useQuery({
    queryKey: ["tender_sources", tenderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tender_sources")
        .select("*")
        .eq("tender_id", tenderId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  async function upload(category: string, files: FileList | null) {
    if (!files?.length) return;
    setUploading(category);
    try {
      for (const file of Array.from(files)) {
        const path = `tenders/${tenderId}/${category}/${Date.now()}_${file.name}`;
        const { error: upErr } = await supabase.storage.from("documents").upload(path, file);
        if (upErr) throw upErr;
        const { error } = await supabase.from("tender_sources").insert({
          tender_id: tenderId,
          category,
          file_name: file.name,
          storage_path: path,
          mime_type: file.type || null,
          file_size: file.size,
          status: SOURCE_CATEGORIES.find((c) => c.value === category)?.ai
            ? "cho_doc_du_lieu"
            : "uploaded",
          created_by: user?.id ?? null,
        });
        if (error) throw error;
      }
      toast.success("Đã tải tài liệu lên");
      void queryClient.invalidateQueries({ queryKey: ["tender_sources", tenderId] });
    } catch (e) {
      toast.error("Không tải lên được", { description: (e as Error).message });
    } finally {
      setUploading(null);
    }
  }

  async function remove(id: string, path: string | null) {
    if (path) await supabase.storage.from("documents").remove([path]);
    const { error } = await supabase.from("tender_sources").delete().eq("id", id);
    if (error) {
      toast.error("Không xoá được tệp", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["tender_sources", tenderId] });
  }

  const all = sources.data ?? [];

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      {SOURCE_CATEGORIES.map((cat) => {
        const files = all.filter((f) => f.category === cat.value);
        return (
          <section key={cat.value} className="panel">
            <header className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">{cat.label}</h2>
              <p className="mt-0.5 text-xs text-muted-foreground">{cat.hint}</p>
            </header>
            <div className="p-4">
              <label
                className={cn(
                  "flex cursor-pointer items-center justify-center gap-2 rounded-md border border-dashed border-border px-4 py-6 text-sm text-muted-foreground transition-colors hover:bg-accent/50",
                  !canWrite && "pointer-events-none opacity-50",
                )}
              >
                {uploading === cat.value ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileUp className="size-4" />
                )}
                Chọn tệp để tải lên ({cat.accept.replaceAll(".", "").replaceAll(",", ", ")})
                <input
                  type="file"
                  multiple
                  accept={cat.accept}
                  className="hidden"
                  disabled={!canWrite}
                  onChange={(e) => void upload(cat.value, e.target.files)}
                />
              </label>

              {files.length === 0 ? (
                <p className="mt-3 text-center text-xs text-muted-foreground">Chưa có tệp nào.</p>
              ) : (
                <ul className="mt-3 divide-y divide-border">
                  {files.map((f) => (
                    <li key={f.id} className="flex items-center gap-2 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        <span className="block truncate">{f.file_name}</span>
                        <span className="text-xs text-muted-foreground">
                          {formatDateTime(f.created_at)} ·{" "}
                          {Math.max(1, Math.round((f.file_size ?? 0) / 1024))} KB
                        </span>
                      </span>
                      {isAdmin ? (
                        <ConfirmDelete
                          title={`Xoá tệp "${f.file_name}"?`}
                          description="Tệp sẽ bị xoá khỏi gói thầu và khỏi kho lưu trữ."
                          onConfirm={() => remove(f.id, f.storage_path)}
                        >
                          <button
                            type="button"
                            className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            aria-label="Xoá tệp"
                          >
                            <Trash2 className="size-4" />
                          </button>
                        </ConfirmDelete>
                      ) : null}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/* ------------------------------- Dữ liệu chung ------------------------------ */

function DataCenter({
  tenderId,
  method,
  canWrite,
  isAdmin,
  registerLeaveCheck,
}: {
  tenderId: string;
  method: string | null;
  canWrite: boolean;
  isAdmin: boolean;
  registerLeaveCheck: (check: LeaveCheck | null) => void;
}) {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { values, setValues, loadValues, resetValues, undo, redo, canUndo, canRedo } = useInputHistory();
  const [saving, setSaving] = useState(false);
  const [savedValues, setSavedValues] = useState<Record<string, string>>({});
  const [reasons, setReasons] = useState<Record<string, string>>({});
  const [savedReasons, setSavedReasons] = useState<Record<string, string>>({});
  const dirty = hasUnsavedValues(values, savedValues) || hasUnsavedValues(reasons, savedReasons) || Object.keys(reasons).sort().join() !== Object.keys(savedReasons).sort().join();
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const saveLock = useRef(false);

  const row = useQuery({
    queryKey: ["tender_data", "center", tenderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tender_data")
        .select("*")
        .eq("tender_id", tenderId)
        .maybeSingle();
      if (error) throw error;
      const shared = await loadTenderSharedValues(tenderId);
      const defaults = Object.fromEntries(Object.entries(shared).map(([key, value]) => [centerKey(key), value]));
      return { data: { ...defaults, ...((data?.data ?? {}) as Record<string, string>) } };
    },
  });

  const contractors = useQuery({
    queryKey: ["contractors"],
    queryFn: async () => {
      const { data, error } = await supabase.from("contractors").select("*").order("name");
      if (error) throw error;
      return data;
    },
  });

  const links = useQuery({
    queryKey: ["tender_contractors", tenderId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("tender_contractors")
        .select("*, contractors(name,tax_code,representative)")
        .eq("tender_id", tenderId)
        .order("sort_order");
      if (error) throw error;
      return data;
    },
  });

  useEffect(() => {
    // Background refreshes must not replace a user's unsaved input.
    if (row.data && !dirtyRef.current) {
      const next = (row.data.data ?? {}) as Record<string, string>;
      loadValues(next);
      setSavedValues(next);
    }
  }, [row.data, loadValues]);

  // Participants are candidates; only explicitly picked ones are unsuccessful (reasons map holds picked ids).
  const candidates = nonwinningCandidates(links.data ?? []);
  useEffect(() => {
    if (!links.data || dirtyRef.current) return;
    const next = Object.fromEntries(nonwinningBidders(links.data).map(l => [l.id, l.nonwinning_reason ?? ""]));
    setReasons(next);
    setSavedReasons(next);
  }, [links.data]);

  async function save() {
    if (!canWrite || saveLock.current) return false;
    saveLock.current = true;
    const snapshot = { ...values };
    const reasonSnapshot = { ...reasons };
    setSaving(true);
    try {
    const { error } = await supabase.from("tender_data").upsert(
      {
        tender_id: tenderId,
        data: snapshot,
        updated_by: user?.id ?? null,
      },
      { onConflict: "tender_id" },
    );
    if (error) {
      toast.error("Không lưu được dữ liệu", { description: error.message });
      return false;
    }
    for (const link of candidates) {
      const picked = Object.hasOwn(reasonSnapshot, link.id);
      const next = reasonSnapshot[link.id] ?? "";
      if (picked === Object.hasOwn(savedReasons, link.id) && next === (savedReasons[link.id] ?? "")) continue;
      const result = await supabase.from("tender_contractors")
        .update({ is_nonwinning: picked, nonwinning_reason: picked ? next : null, updated_by: user?.id ?? null })
        .eq("id", link.id).eq("tender_id", tenderId).eq("role", "bid").select("id");
      if (result.error || !result.data?.length) {
        toast.error("Không lưu được lý do không trúng thầu", { description: result.error?.message ?? "Nhà thầu đã thay đổi, vui lòng tải lại." });
        return false;
      }
    }
    toast.success("Đã lưu dữ liệu chung");
    setSavedValues(snapshot);
    setSavedReasons(reasonSnapshot);
    void queryClient.invalidateQueries({ queryKey: ["tender_data"] });
    void queryClient.invalidateQueries({ queryKey: ["tender_contractors", tenderId] });
    void queryClient.invalidateQueries({ queryKey: ["tender_stats"] });
    // Trường dùng chung đã được CSDL đồng bộ sang gói thầu và các hồ sơ.
    for (const key of ["tender_case", "tender_cases", "tenders", "documents", "document_fields"])
      void queryClient.invalidateQueries({ queryKey: [key] });
    return true;
    } catch (error) {
      toast.error('Không lưu được dữ liệu', { description: error instanceof Error ? error.message : 'Vui lòng thử lại.' });
      return false;
    } finally {
      saveLock.current = false;
      setSaving(false);
    }
  }

  async function addContractor(role: string, contractorId: string) {
    if (!contractorId) return;
    const { error } = await supabase.from("tender_contractors").insert({
      tender_id: tenderId,
      contractor_id: contractorId,
      role,
      sort_order: (links.data ?? []).filter((l) => l.role === role).length + 1,
      created_by: user?.id ?? null,
    });
    if (error) {
      toast.error("Không thêm được nhà thầu", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["tender_contractors", tenderId] });
  }

  async function savePrice(id: string, raw: string, old: number | null) {
    const digits = raw.replace(/[^\d]/g, "");
    const price = digits ? Number(digits) : null;
    if (price === (old ?? null)) return;
    const { error } = await supabase.from("tender_contractors").update({ price }).eq("id", id);
    if (error) {
      toast.error("Không lưu được giá", { description: error.message });
      return;
    }
    toast.success("Đã lưu giá");
    void queryClient.invalidateQueries({ queryKey: ["tender_contractors", tenderId] });
  }

  async function removeLink(id: string) {
    const { error } = await supabase.from("tender_contractors").delete().eq("id", id);
    if (error) {
      toast.error("Không xoá được", { description: error.message });
      return;
    }
    void queryClient.invalidateQueries({ queryKey: ["tender_contractors", tenderId] });
  }

  return (
    <div className="space-y-4">
      <UnsavedDataGuard dirty={dirty} saving={saving} onSave={save} onDiscard={() => { resetValues({ ...savedValues }); setReasons({ ...savedReasons }); }} registerLeaveCheck={registerLeaveCheck} />
      <div onKeyDownCapture={event => {
        if (!canWrite || saving || row.isLoading || row.error || event.nativeEvent.isComposing || event.altKey || !(event.ctrlKey || event.metaKey)) return;
        if (event.target instanceof Element && event.target.closest('[role="dialog"]')) return;
        const key = event.key.toLowerCase();
        if (key !== 'z' && key !== 'y') return;
        event.preventDefault();
        if (key === 'y' || event.shiftKey) redo(); else undo();
      }} className="space-y-4">
      {canWrite ? <div className="flex flex-wrap gap-2">
        <Button size="icon" variant="outline" aria-label="Hoàn tác nhập" title="Hoàn tác nhập (Ctrl+Z)" disabled={!canUndo || saving || row.isLoading || !!row.error} onClick={undo}><Undo2 className="size-4" /></Button>
        <Button size="icon" variant="outline" aria-label="Làm lại nhập" title="Làm lại nhập (Ctrl+Y)" disabled={!canRedo || saving || row.isLoading || !!row.error} onClick={redo}><Redo2 className="size-4" /></Button>
        <Button disabled={saving || row.isLoading || !!row.error} onClick={() => void save()}>{saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}Lưu dữ liệu chung</Button>
        <ConfirmDelete title="Đặt lại dữ liệu gói thầu?" description="Chỉ xoá giá trị nhập trong Dữ liệu chung của gói này; giữ trường Word, hồ sơ, nhà thầu và lịch sử xuất. Các gói khác không thay đổi." confirmLabel="Đặt lại về trống" onConfirm={async () => {
          const next = resetCenterValues(values, Object.keys(values).map(key => ({key})));
          const result = await supabase.from('tender_data').upsert({ tender_id: tenderId, data: next, updated_by: user?.id ?? null }, { onConflict: 'tender_id' });
          if (result.error) { toast.error('Không đặt lại được dữ liệu', {description:result.error.message}); return; }
          resetValues(next);
          setSavedValues(next);
          void queryClient.invalidateQueries({queryKey:['tender_data']});
        }}><Button variant="outline" disabled={saving || row.isLoading || !!row.error}><RotateCcw className="size-4" />Đặt lại về trống</Button></ConfirmDelete>
      </div> : null}
      {DATA_CENTER_GROUPS.map((group) => (
        <section key={group.title} className="panel">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">{group.title}</h2>
          </header>
          <div className="grid gap-3 p-4 md:grid-cols-2">
            {group.fields.map((f) => {
              const isDate = isDateField(f.key, f.label) || /^ngay_/.test(f.key);
              const isMoney = f.key === "gia_goi_thau";
              const isWords = f.key === "gia_bang_chu";
              return (
                <label key={f.key} className={f.wide ? "md:col-span-2" : undefined}>
                  <span className="mb-1 block text-xs font-medium text-muted-foreground">
                    {f.label}
                  </span>
                  {isDate ? (
                    <DateField
                      value={values[f.key] ?? ""}
                      readOnly={!canWrite}
                      onChange={(next) => setValues({ ...values, [f.key]: next })}
                    />
                  ) : (
                    <input
                      value={values[f.key] ?? ""}
                      readOnly={!canWrite || isWords}
                      inputMode={isMoney ? "numeric" : undefined}
                      placeholder={isWords ? "Tự sinh từ giá gói thầu" : undefined}
                      onChange={(e) => {
                        if (isMoney) {
                          const next = formatThousands(e.target.value);
                          setValues({
                            ...values,
                            gia_goi_thau: next,
                            gia_bang_chu: readVietnameseMoney(next),
                          });
                          return;
                        }
                        setValues({ ...values, [f.key]: e.target.value });
                      }}
                      className="input read-only:bg-muted"
                    />
                  )}
                </label>
              );
            })}
          </div>
        </section>
      ))}

      <section className="panel">
        <header className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Nhà thầu không trúng thầu</h2></header>
        {links.error ? <p className="p-4 text-destructive">Không tải được danh sách nhà thầu.</p> : links.isLoading ? <p className="p-4 text-muted-foreground">Đang tải…</p> : !candidates.length ? <p className="p-4 text-sm text-muted-foreground">Chưa có nhà thầu tham dự (nộp chào giá / hồ sơ dự thầu) để chọn.</p> : <div className="divide-y divide-border">
          {candidates.filter(l => Object.hasOwn(reasons, l.id)).map(l => <div key={l.id} className="grid gap-2 p-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto] md:items-start">
            <span className="min-w-0 text-sm font-medium">{l.contractors?.name ?? "Nhà thầu"}</span>
            <label><span className="mb-1 block text-xs text-muted-foreground">Lý do không trúng thầu</span><textarea aria-label={`Lý do không trúng thầu: ${l.contractors?.name ?? l.id}`} rows={2} value={reasons[l.id] ?? ""} readOnly={!canWrite || saving || row.isLoading || !!row.error} onChange={e => setReasons(prev => ({ ...prev, [l.id]: e.target.value }))} className="input w-full resize-y read-only:bg-muted" /></label>
            {canWrite && <button type="button" className="rounded-md px-2 py-1 text-xs text-destructive hover:bg-destructive/10 disabled:opacity-50" disabled={saving || row.isLoading || !!row.error} onClick={() => setReasons(prev => { const n = { ...prev }; delete n[l.id]; return n; })}>Bỏ chọn</button>}
          </div>)}
          {canWrite && candidates.some(l => !Object.hasOwn(reasons, l.id)) && <div className="p-4"><select aria-label="Chọn nhà thầu không trúng thầu" className="input w-full md:w-96" value="" disabled={saving || row.isLoading || !!row.error} onChange={e => { const id = e.target.value; if (id) setReasons(prev => ({ ...prev, [id]: "" })); }}>
            <option value="">+ Chọn từ danh sách nhà thầu tham dự…</option>
            {candidates.filter(l => !Object.hasOwn(reasons, l.id)).map(l => <option key={l.id} value={l.id}>{l.contractors?.name ?? "Nhà thầu"}</option>)}
          </select></div>}
          {!candidates.some(l => Object.hasOwn(reasons, l.id)) && !canWrite && <p className="p-4 text-sm text-muted-foreground">Chưa chọn nhà thầu không trúng thầu.</p>}
        </div>}
      </section>
      <TenderSignerDirectory values={values} onChange={setValues} canWrite={canWrite && !row.isLoading && !row.error} isAdmin={isAdmin} />
      <TenderCenterWord key={method ?? 'unclassified'} tenderId={tenderId} method={method} values={values} onChange={(key,value) => setValues(prev => ({...prev,[key]:value}))} onSave={save} canWrite={canWrite && !row.isLoading && !row.error} excludedKeys={[...DATA_CENTER_GROUPS.flatMap(g => g.fields.map(f => f.key)), ...SIGNER_FIELDS.map(f => f.key)]} />
      </div>

      {CONTRACTOR_ROLES.map((role) => {
        const rows = (links.data ?? []).filter((l) => l.role === role.value);
        return (
          <section key={role.value} className="panel">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
              <h2 className="text-sm font-semibold">{role.label}</h2>
              {canWrite ? (
                <select
                  value=""
                  onChange={(e) => void addContractor(role.value, e.target.value)}
                  className="rounded-md border border-input bg-background px-2.5 py-1.5 text-sm outline-none focus:border-primary"
                >
                  <option value="">+ Thêm nhà thầu…</option>
                  {(contractors.data ?? []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              ) : null}
            </header>
            {rows.length === 0 ? (
              <p className="px-4 py-6 text-center text-xs text-muted-foreground">
                Chưa chọn nhà thầu nào.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {rows.map((l) => (
                  <li key={l.id} className="flex items-center gap-3 px-4 py-3 text-sm">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium">{l.contractors?.name}</span>
                      <span className="text-xs text-muted-foreground">
                        MST {l.contractors?.tax_code ?? "—"} ·{" "}
                        {l.contractors?.representative ?? "—"}
                      </span>
                    </span>
                    {canWrite ? (
                      <label className="flex items-center gap-1 text-xs text-muted-foreground">
                        {role.value === "winner" ? "Giá trúng" : "Giá"}
                        <input
                          key={`${l.id}-${l.price ?? ""}`}
                          defaultValue={l.price != null ? formatThousands(String(l.price)) : ""}
                          inputMode="numeric"
                          placeholder="0"
                          onChange={(e) => (e.target.value = formatThousands(e.target.value))}
                          onBlur={(e) => void savePrice(l.id, e.target.value, l.price)}
                          className="input w-36 text-right"
                        />
                        đ
                      </label>
                    ) : (
                      <span className="whitespace-nowrap text-muted-foreground">
                        {formatMoney(l.price)}
                      </span>
                    )}
                    {isAdmin ? (
                      <ConfirmDelete
                        title={`Bỏ nhà thầu "${l.contractors?.name ?? ""}" khỏi gói thầu?`}
                        description="Nhà thầu vẫn còn trong danh bạ, chỉ gỡ khỏi gói thầu này."
                        confirmLabel="Bỏ khỏi gói thầu"
                        onConfirm={() => removeLink(l.id)}
                      >
                        <button
                          type="button"
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                          aria-label="Bỏ nhà thầu"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </ConfirmDelete>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        );
      })}

      {canWrite ? (
        <button
          type="button"
          onClick={() => void save()}
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Lưu dữ liệu chung
        </button>
      ) : null}
    </div>
  );
}

/* --------------------------------- Thông tin -------------------------------- */

function Info({ tender }: { tender: Record<string, unknown> }) {
  const t = tender as {
    name: string;
    code: string | null;
    method: string | null;
    package_value: number | null;
    funding_source: string | null;
    location: string | null;
    created_at: string;
    notes: string | null;
  };
  const items = [
    ["Tên gói thầu", t.name],
    ["Mã gói thầu", t.code ?? "—"],
    ["Hình thức lựa chọn nhà thầu", methodLabel(t.method)],
    ["Giá gói thầu", formatMoney(t.package_value)],
    ["Nguồn vốn", t.funding_source ?? "—"],
    ["Địa điểm", t.location ?? "—"],
    ["Ngày tạo", formatDateTime(t.created_at)],
    ["Ghi chú", t.notes ?? "—"],
  ] as const;

  return (
    <section className="panel divide-y divide-border">
      {items.map(([label, value]) => (
        <div key={label} className="flex flex-wrap gap-2 px-4 py-3 text-sm">
          <span className="w-56 shrink-0 text-muted-foreground">{label}</span>
          <span className="min-w-0 flex-1 font-medium">{value}</span>
        </div>
      ))}
    </section>
  );
}

