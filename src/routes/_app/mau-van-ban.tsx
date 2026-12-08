import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  FileText,
  FileUp,
  Download,
  Loader2,
  Plus,
  Trash2,
  Lock,
  Pencil,
  MousePointerClick,
  RefreshCw,
  FileSearch,
  AlertTriangle,
  ChevronUp,
  ChevronDown,
  Undo2,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ConfirmDelete } from "@/components/ConfirmDelete";
import { PageHeader } from "@/components/PageHeader";
import { EmptyState } from "@/components/EmptyState";
import { TemplateRegionPicker } from "@/components/TemplateRegionPicker";
import { TemplateAutoDetect } from "@/components/TemplateAutoDetect";
import { AutoAssignSources } from "@/components/AutoAssignSources";
import { suggestForNewPlaceholders, loadInheritedSources, normKey, type TemplateModule } from "@/lib/template-resolve";
import { DateFormatSelect } from "@/components/DateFormatSelect";
import { detectDateVariant, isDateSource } from "@/lib/format";
import { TemplateContentEditor } from "@/components/TemplateContentEditor";
import { Button } from "@/components/ui/button";
import { ScrollTabs } from "@/components/ScrollTabs";
import {
  extractPlaceholdersFromFile,
  prettifyPlaceholder,
  renderAndDownloadDocx,
  withTimestampedName,
  type DelimiterStyle,
} from "@/lib/docx";
import { KHLCNT_FIELDS } from "@/lib/khlcnt";
import { PAYMENT_TEMPLATE_FIELDS } from "@/lib/payment";
import { NOTICE_TEMPLATE_FIELDS } from "@/lib/notice";
import { DEFAULT_METHOD, TENDER_METHODS, type TenderMethod } from "@/lib/methods";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/lib/format";
import { recallTemplateBuffer } from "@/lib/template-cache";
import { saveTemplateFile, undoTemplateFile } from "@/lib/template-file-save";
import { previousDocxPath, validateDocx } from "@/lib/docx-safety";
import { reorderedRows, tenderSourceKey } from '@/lib/tender-template-data';
import { SIGNER_FIELDS } from '@/lib/tender-controls';
import { TemplateRegionDirectory } from '@/components/TemplateRegionDirectory';
import { CenterGroupManager, useCenterGroups } from '@/components/CenterFieldGroups';
import { centerKey } from '@/lib/tender-center';
import { RegionMetadataEditor, type EditRegion } from '@/components/RegionMetadataEditor';
import { refreshRegionData, syncRegionToData } from '@/lib/region-sync';
import type { RegionPatch } from '@/lib/region-directory';

export const Route = createFileRoute("/_app/mau-van-ban")({
  validateSearch: (search: Record<string, unknown>) => ({
    module:
      search["module"] === "payment"
        ? ("payment" as const)
        : search["module"] === "notice" ? ("notice" as const) : ("tender" as const),
    tpl: typeof search["tpl"] === "string" ? (search["tpl"] as string) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Mẫu văn bản — OfficeFlow" },
      {
        name: "description",
        content:
          "Kho mẫu Word thật: tải lên tệp .docx, tự dò chỗ trống [[Ten_bien]] hoặc {{TEN_BIEN}} và xuất văn bản đã điền dữ liệu.",
      },
      { property: "og:title", content: "Mẫu văn bản — OfficeFlow" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      {
        property: "og:description",
        content: "Tải lên mẫu Word thật, gán nguồn dữ liệu cho chỗ trống và xuất file .docx đã điền sẵn.",
      },
    ],
  }),
  component: TemplatesPage,
});

type Mapping = {
  id: string;
  template_id: string;
  placeholder: string;
  label: string;
  source_field: string | null;
  date_format: string | null;
  value: string | null;
  sort_order: number;
};

const ADMIN_ONLY_NOTE = "Chỉ quản trị viên được chỉnh sửa mẫu";

function TemplatesPage() {
  const navigate = useNavigate();
  const { module, tpl } = Route.useSearch();
  const queryClient = useQueryClient();
  const { user, isAdmin, canWrite } = useAuth();
  const [selectedId, setSelectedId] = useState<string | null>(tpl ?? null);
  const [method, setMethod] = useState<TenderMethod>(DEFAULT_METHOD);
  const [busy, setBusy] = useState<"upload" | "export" | "replace" | "delete" | null>(null);
  const [adding, setAdding] = useState(false);
  const [movingMapping, setMovingMapping] = useState(false);
  const [regionEdit, setRegionEdit] = useState<{region: EditRegion; patch?: RegionPatch} | null>(null);
  async function regionSaved(id: string, symbols?: string[]) {
    try { const messages = await syncRegionToData(id, symbols); if(messages.length) toast.success("Vị trí dữ liệu vùng", {description: [...new Set(messages)].join("\n"), duration: 12000}); }
    catch(e) { toast.warning("Cấu hình đã lưu; chưa bổ sung được trường hồ sơ", {description:(e as Error).message}); }
    await refreshRegionData(queryClient);
  }
  const [newPlaceholder, setNewPlaceholder] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [newSource, setNewSource] = useState("");
  const [editing, setEditing] = useState(false);
  const [picking, setPicking] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [contentSource, setContentSource] = useState<ArrayBuffer | null>(null);
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editMethod, setEditMethod] = useState<TenderMethod>(DEFAULT_METHOD);
  const fileInput = useRef<HTMLInputElement>(null);
  const replaceInput = useRef<HTMLInputElement>(null);

  const templates = useQuery({
    queryKey: ["templates", "with-mappings"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("templates")
        .select("id,name,category,description,body,source_docx_path,delimiter_style,method,module,sort_order,created_at")
        .order("sort_order")
        .order("created_at");
      if (error) throw error;
      return data;
    },
  });

  const list = useMemo(
    () =>
      (templates.data ?? []).filter(
        (t) => t.module === module && (module !== "tender" || t.method === method),
      ),
    [templates.data, method, module],
  );

  // Khi mở từ nhãn cảnh báo (có tpl), tự chuyển tab hình thức sang đúng hình thức của mẫu đó.
  useEffect(() => {
    if (!tpl || module !== "tender") return;
    const t = (templates.data ?? []).find((x) => x.id === tpl);
    if (t?.method && t.method !== method) setMethod(t.method as TenderMethod);
  }, [tpl, module, templates.data, method]);
  const currentId = list.some((t) => t.id === selectedId) ? selectedId : (list[0]?.id ?? null);

  const mappings = useQuery({
    queryKey: ["template_mappings", currentId],
    enabled: !!currentId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("template_mappings")
        .select("*")
        .eq("template_id", currentId ?? "")
        .order("sort_order");
      if (error) throw error;
      return data as Mapping[];
    },
  });

  const current = list.find((t) => t.id === currentId) ?? null;
  const rawRows = mappings.data ?? [];
  const inheritedSources = useQuery({
    queryKey: ["template_mappings", "inherited-sources", module],
    queryFn: () => loadInheritedSources(module),
  });
  const groupMethod = module === 'tender' ? current?.method ?? null : null;
  const centerGroups = useCenterGroups(groupMethod, user?.id ?? null);
  const fieldKeyOf = (m: Mapping) => centerKey(m.source_field || inheritedSources.data?.get(normKey(m.placeholder)) || m.placeholder);
  const groupRank = new Map(centerGroups.groups.map((g, i) => [g.id, i]));
  const rankOf = (m: Mapping) => { const g = groupMethod ? centerGroups.groupOf(fieldKeyOf(m)) : null; return g ? groupRank.get(g) ?? 1e9 : 1e9; };
  const rows = groupMethod && centerGroups.groups.length ? rawRows.map((m, i) => ({ m, i })).sort((a, b) => rankOf(a.m) - rankOf(b.m) || a.i - b.i).map(x => x.m) : rawRows;
  const sourceFields =
    module === "payment"
      ? PAYMENT_TEMPLATE_FIELDS
      : module === "notice" ? NOTICE_TEMPLATE_FIELDS : [...KHLCNT_FIELDS, ...SIGNER_FIELDS.map(f => ({...f, group:'Khác' as const, value:'', conf:0.3}))];
  const sourceOptions = [...sourceFields];
  for (const row of rows) {
    const key = row.source_field || (module === 'tender' ? tenderSourceKey(row.placeholder) : row.placeholder);
    if (!sourceOptions.some(f => f.key === key)) sourceOptions.push({ key, label: row.label } as typeof sourceOptions[number]);
  }
  const wrap: [string, string] =
    current?.delimiter_style === "square" ? ["[[", "]]"] : ["{{", "}}"];

  // Mẫu văn bản không có dữ liệu thật: mọi vùng giữ nguyên {{TÊN}} khi xuất/xem trước.
  // Không lấy dữ liệu của hồ sơ khác, không dùng giá trị ví dụ.
  const resolved = useMemo(() => {
    const out: Record<string, string> = {};
    for (const m of rows) out[m.placeholder] = "";
    return out;
  }, [rows]);

  useEffect(() => {
    setBusy(null);
    setAdding(false);
    setEditing(false);
    setPicking(false);
    setDetecting(false);
  }, [currentId]);

  useEffect(() => {
    if (!current) return;
    setEditName(current.name);
    setEditDescription(current.description ?? "");
    setEditMethod((current.method as TenderMethod) ?? DEFAULT_METHOD);
  }, [current?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  async function uploadOneDocx(file: File) {
      validateDocx(await file.arrayBuffer());
      const { placeholders, style } = await extractPlaceholdersFromFile(file);
      const name = file.name.replace(/\.docx$/i, "");

      const { data: tpl, error } = await supabase
        .from("templates")
        .insert({
          name,
          category: "Tải lên",
          description: `Mẫu Word gốc do người dùng tải lên · ${placeholders.length} chỗ trống`,
          delimiter_style: style,
          // Mẫu luôn thuộc đúng hình thức của tab đang mở.
          method: module === "tender" ? method : null,
          module,
          file_name: file.name,
          mime_type: file.type || "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
          created_by: user?.id ?? null,
          updated_by: user?.id ?? null,
        })
        .select("id")
        .single();
      if (error) throw error;

      const path = `templates/${tpl.id}/source.docx`;
      const up = await supabase.storage.from("templates").upload(path, file, { upsert: true });
      if (up.error) throw up.error;

      await supabase.from("templates").update({ source_docx_path: path }).eq("id", tpl.id);

      if (placeholders.length > 0) {
        const sug = await suggestForNewPlaceholders(module as TemplateModule, placeholders);
        const { error: mappingError } = await supabase.from("template_mappings").insert(
          placeholders.map((p, i) => ({
            template_id: tpl.id,
            placeholder: p,
            label: sug.get(p)?.label || prettifyPlaceholder(p),
            source_field: sug.get(p)?.source_field ?? null,
            sort_order: i + 1,
          })),
        );
        if (mappingError) throw mappingError;
      }

      await regionSaved(tpl.id, placeholders);
      return { id: tpl.id };
  }

  async function handleUploadDocx(files: File[]) {
    if (!files.length) return;
    setBusy("upload");
    const results = await Promise.allSettled(files.map(uploadOneDocx));
    const succeeded = results.filter((result) => result.status === "fulfilled");
    const failed = results.length - succeeded.length;
    await queryClient.invalidateQueries({ queryKey: ["templates"] });
    await queryClient.invalidateQueries({ queryKey: ["template_mappings"] });
    const last = succeeded.at(-1);
    if (last?.status === "fulfilled") setSelectedId(last.value.id);
    if (succeeded.length) toast.success(`Đã tải lên ${succeeded.length} mẫu Word`);
    if (failed) toast.error(`${failed} file không tải lên được`, { description: "Các file hợp lệ còn lại đã được lưu." });
    setBusy(null);
  }

  async function handleAddMapping() {
    if (!currentId) return;
    const placeholder = newPlaceholder.trim().replace(/^[[{]+|[\]}]+$/g, "");
    if (!/^[A-Za-z0-9_]+$/.test(placeholder)) {
      toast.error("Tên chỗ trống chỉ gồm chữ, số và dấu gạch dưới");
      return;
    }
    if (rows.some((r) => normKey(r.placeholder) === normKey(placeholder))) {
      toast.error("Chỗ trống này đã có trong mẫu");
      return;
    }
    const { error } = await supabase.from("template_mappings").insert({
      template_id: currentId,
      placeholder,
      label: newLabel.trim() || prettifyPlaceholder(placeholder),
      source_field: newSource || null,
      sort_order: (rows.at(-1)?.sort_order ?? 0) + 1,
      created_by: user?.id ?? null,
      updated_by: user?.id ?? null,
    });
    if (error) {
      toast.error("Không thêm được chỗ trống", { description: error.message });
      return;
    }
    await regionSaved(currentId, [placeholder]);
    setNewPlaceholder("");
    setNewLabel("");
    setNewSource("");
    setAdding(false);
    await queryClient.invalidateQueries({ queryKey: ["template_mappings"] });
    await queryClient.invalidateQueries({ queryKey: ["template_custom_fields"] });
    toast.success("Đã thêm chỗ trống", {
      description: `Nhớ chèn ${wrap[0]}${placeholder}${wrap[1]} vào file Word rồi tải lại.`,
    });
  }

  async function handleDeleteMapping(id: string) {
    if (!isAdmin) return;
    const { error } = await supabase.from("template_mappings").delete().eq("id", id);
    if (error) {
      toast.error("Không xoá được dòng", { description: error.message });
      return;
    }
    await refreshRegionData(queryClient);
  }

  function editRegion(id: string, patch?: RegionPatch) {
    if (!isAdmin) return;
    const region = rows.find(r => r.id === id);
    if (region) setRegionEdit({region, ...(patch ? {patch} : {})});
  }
  async function saveDateFormat(id: string, next: string | null) { editRegion(id, {date_format:next}); }
  async function saveSource(id: string, next: string) { editRegion(id, {source_field:next || null}); }

  async function moveMapping(from: number, to: number) {
    if (!isAdmin || movingMapping || to < 0 || to >= rows.length) return;
    setMovingMapping(true);
    try {
      const next = reorderedRows(rows, from, to);
      for (const row of next) {
        const { error } = await supabase.from('template_mappings').update({ sort_order: row.sort_order }).eq('id', row.id).eq('template_id', currentId ?? '');
        if (error) throw error;
      }
    } catch (error) { toast.error('Không lưu được thứ tự vùng', { description: (error as Error).message }); }
    finally {
      await queryClient.invalidateQueries({ queryKey: ['template_mappings'] });
      setMovingMapping(false);
    }
  }

  async function handleExport() {
    if (!current) return;
    if (!current.source_docx_path) {
      toast.error("Mẫu này chưa có tệp Word gốc", {
        description: "Hãy tải lên tệp .docx để xuất văn bản đúng định dạng.",
      });
      return;
    }
    setBusy("export");
    try {
      const { data, error } = await supabase.storage
        .from("templates")
        .download(current.source_docx_path);
      if (error) throw error;
      await renderAndDownloadDocx(
        await data.arrayBuffer(),
        (current.delimiter_style as DelimiterStyle) ?? "curly",
        resolved,
        `${current.name}.docx`,
      );
      toast.success("Đã xuất file Word", { description: `${current.name}.docx` });
    } catch (e) {
      toast.error("Không xuất được file", { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }

  async function handleSaveTemplateInfo() {
    if (!current) return;
    const name = editName.trim();
    if (!name) {
      toast.error("Tên mẫu không được để trống");
      return;
    }
    const { error } = await supabase
      .from("templates")
      .update({
        name,
        description: editDescription.trim() || null,
        method: module === "tender" ? editMethod : null,
        updated_by: user?.id ?? null,
      })
      .eq("id", current.id);
    if (error) {
      toast.error("Không lưu được thông tin mẫu", { description: error.message });
      return;
    }
    setEditing(false);
    if (module === "tender" && editMethod !== method) setMethod(editMethod);
    setSelectedId(current.id);
    await queryClient.invalidateQueries({ queryKey: ["templates"] });
    toast.success("Đã lưu thông tin mẫu");
  }

  function sourceFileName() {
    const raw = (current as { file_name?: string | null } | undefined)?.file_name;
    if (raw && raw.toLowerCase().endsWith(".docx")) return raw;
    return `${current?.name ?? "mau"}.docx`;
  }

  async function moveTemplate(from: number, to: number) {
    if (from === to || to < 0 || to >= list.length) return;
    const next = [...list];
    const [item] = next.splice(from, 1);
    if (!item) return;
    next.splice(to, 0, item);
    const base = Math.min(...list.map((t) => t.sort_order ?? 0));
    const updates = next.map((t, i) => ({ id: t.id, sort_order: base + i }));
    queryClient.setQueryData(["templates", "with-mappings"], (old: typeof templates.data) =>
      (old ?? [])
        .map((t) => ({ ...t, sort_order: updates.find((u) => u.id === t.id)?.sort_order ?? t.sort_order }))
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)),
    );
    const results = await Promise.all(
      updates.map((u) => supabase.from("templates").update({ sort_order: u.sort_order }).eq("id", u.id)),
    );
    const failed = results.find((r) => r.error);
    if (failed?.error) toast.error("Không lưu được thứ tự mẫu", { description: failed.error.message });
    void queryClient.invalidateQueries({ queryKey: ["templates"] });
  }

  async function fetchSource(): Promise<Blob> {
    if (!current?.source_docx_path) throw new Error("Mẫu này chưa có tệp Word gốc");
    const cached = recallTemplateBuffer(current.source_docx_path);
    if (cached) {
      return new Blob([cached], {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });
    }
    const { data, error } = await supabase.storage
      .from("templates")
      .download(current.source_docx_path);
    if (error || !data) throw error ?? new Error("Không tải được tệp");
    return data;
  }

  async function downloadSource() {
    try {
      const blob = await fetchSource();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = withTimestampedName(sourceFileName());
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) {
      toast.error("Không tải được file mẫu", { description: (e as Error).message });
    }
  }

  async function openContentEditor() {
    try {
      setContentSource(await (await fetchSource()).arrayBuffer());
    } catch (e) {
      toast.error("Không mở được file mẫu", { description: (e as Error).message });
    }
  }

  async function handleReplaceDocx(file: File, expectedSource?: ArrayBuffer) {
    if (!current || !isAdmin) return;
    setBusy("replace");
    try {
      const { placeholders, style } = await extractPlaceholdersFromFile(file);
      const path = current.source_docx_path ?? `templates/${current.id}/source.docx`;
      await saveTemplateFile(path, await file.arrayBuffer(), !!current.source_docx_path, expectedSource);

      const { error } = await supabase
        .from("templates")
        .update({
          source_docx_path: path,
          delimiter_style: style,
          file_name: file.name,
          updated_by: user?.id ?? null,
        })
        .eq("id", current.id);
      if (error) throw error;

      const known = new Set(rows.map((r) => normKey(r.placeholder)));
      const fresh = placeholders.filter((p) => !known.has(normKey(p)));
      const present = new Set(placeholders);
      const removed = rows.map((r) => r.placeholder).filter((p) => !present.has(p));
      if (fresh.length > 0) {
        const sug = await suggestForNewPlaceholders(module as TemplateModule, fresh);
        const { error: mappingError } = await supabase.from("template_mappings").insert(
          fresh.map((p, i) => ({
            template_id: current.id,
            placeholder: p,
            label: sug.get(p)?.label || prettifyPlaceholder(p),
            source_field: sug.get(p)?.source_field ?? null,
            sort_order: (rows.at(-1)?.sort_order ?? 0) + i + 1,
          })),
        );
        if (mappingError) throw mappingError;
      }

      await queryClient.invalidateQueries({ queryKey: ["templates"] });
      await regionSaved(current.id, fresh);
      toast.success("Đã cập nhật file Word của mẫu", {
        description:
          fresh.length > 0 ? `Thêm ${fresh.length} chỗ trống mới.` : "Giữ nguyên các nguồn dữ liệu cũ.",
      });
      if (removed.length > 0) {
        toast.warning(`${removed.length} chỗ trống không còn trong văn bản`, {
          description: `${removed.join(", ")}. Nguồn dữ liệu cũ của các vùng này vẫn được giữ lại — hãy tự xoá nếu không cần nữa.`,
          duration: 12000,
        });
      }

    } catch (e) {
      toast.error("Không thay được file", { description: (e as Error).message });
      throw e;
    } finally {
      setBusy(null);
    }
  }

  async function handleUndo() {
    if (!current?.source_docx_path || !isAdmin) return;
    setBusy("replace");
    try {
      const buffer = await undoTemplateFile(current.source_docx_path);
      const detected = await extractPlaceholdersFromFile(new Blob([buffer]));
      const { error } = await supabase.from("templates").update({ delimiter_style: detected.style, updated_by: user?.id ?? null }).eq("id", current.id);
      if (error) throw error;
      setPicking(false);
      setContentSource(null);
      await queryClient.invalidateQueries({ queryKey: ["templates"] });
      await refreshRegionData(queryClient);
      toast.success("Đã hoàn tác lần sửa gần nhất", { description: "Nguồn dữ liệu đã khai báo vẫn được giữ lại." });
    } catch (e) {
      toast.error("Không hoàn tác được", { description: (e as Error).message });
    } finally { setBusy(null); }
  }

  async function handleDeleteTemplate() {
    if (!current) return;
    setBusy("delete");
    try {
      await supabase.from("template_mappings").delete().eq("template_id", current.id);
      const { error } = await supabase.from("templates").delete().eq("id", current.id);
      if (error) throw error;
      if (current.source_docx_path) {
        await supabase.storage.from("templates").remove([current.source_docx_path, previousDocxPath(current.source_docx_path)]);
      }
      setSelectedId(null);
      await queryClient.invalidateQueries({ queryKey: ["templates"] });
      toast.success("Đã xoá mẫu văn bản");
    } catch (e) {
      toast.error("Không xoá được mẫu", { description: (e as Error).message });
    } finally {
      setBusy(null);
    }
  }


  return (
    <div>
      <PageHeader
        title="Mẫu văn bản"
        description={
          module === "payment"
            ? "Kho mẫu Word dành riêng cho hồ sơ thanh toán, dữ liệu lấy từ thông tin nhà thầu."
            : module === "notice" ? "Mẫu thông báo nhà thầu." : "Chọn hình thức lựa chọn nhà thầu, rồi tải một hoặc nhiều mẫu Word lên."
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept=".docx"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? []);
                e.target.value = "";
                if (files.length) void handleUploadDocx(files);
              }}
            />
            {isAdmin ? (
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => fileInput.current?.click()}
                className="inline-flex items-center gap-2 rounded-md border border-input px-3.5 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
              >
                {busy === "upload" ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <FileUp className="size-4" />
                )}
                Tải lên nhiều mẫu
              </button>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <Lock className="size-3.5" />
                {ADMIN_ONLY_NOTE}
              </span>
            )}
            <button
              type="button"
              disabled={!current || busy !== null}
              onClick={() => void handleExport()}
              className="inline-flex items-center gap-2 rounded-md bg-primary px-3.5 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
            >
              {busy === "export" ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Download className="size-4" />
              )}
              Xuất file Word
            </button>
          </div>
        }
      />

      <div className="mb-4 flex flex-wrap gap-2" aria-label="Kho mẫu theo phân hệ">
        {([['tender', 'Đấu thầu'], ['payment', 'Thanh toán'], ['notice', 'Thông báo nhà thầu']] as const).map(([key, label]) => <Button key={key} variant={module === key ? 'secondary' : 'outline'} size="sm" onClick={() => void navigate({ to: '/mau-van-ban', search: {module:key, tpl:undefined} })}>{label}</Button>)}
      </div>
      {module === "tender" ? <ScrollTabs
        role="tablist"
        aria-label="Hình thức lựa chọn nhà thầu"
        className="mb-4 gap-1 rounded-lg border border-border bg-card p-1"
      >
        {TENDER_METHODS.map((m) => (
          <button
            key={m.value}
            type="button"
            role="tab"
            aria-selected={m.value === method}
            onClick={() => {
              setMethod(m.value);
              setSelectedId(null);
            }}
            className={cn(
              "rounded-md px-3.5 py-2 text-sm font-medium transition-colors",
              m.value === method
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            {m.label}
          </button>
        ))}
      </ScrollTabs> : null}

      <TemplateRegionDirectory key={`${module}:${method}`} module={module} method={module === 'tender' ? method : null} templates={templates.data ?? []} />

      <div className="grid gap-4 2xl:grid-cols-[260px_minmax(0,1fr)]">
        <section className="panel h-fit">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Danh sách mẫu</h2>
          </header>
          {templates.isLoading ? (
            <p className="px-4 py-8 text-center text-sm text-muted-foreground">Đang tải…</p>
          ) : list.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="Chưa có mẫu cho hình thức này"
              description="Tải lên file .docx để bắt đầu."
            />
          ) : (
            <ul className="divide-y divide-border">
              {list.map((t, idx) => (
                <li
                  key={t.id}
                  draggable={isAdmin}
                  onDragStart={(e) => {
                    e.dataTransfer.setData("text/plain", t.id);
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDragOver={(e) => {
                    if (isAdmin) e.preventDefault();
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const from = list.findIndex((x) => x.id === e.dataTransfer.getData("text/plain"));
                    if (from >= 0) void moveTemplate(from, idx);
                  }}
                  className="group flex items-stretch"
                >
                  {isAdmin ? (
                    <span className="flex flex-col justify-center pl-1">
                      <button
                        type="button"
                        aria-label="Đưa lên"
                        disabled={idx === 0}
                        onClick={() => void moveTemplate(idx, idx - 1)}
                        className="rounded p-0.5 text-muted-foreground hover:bg-accent disabled:opacity-30"
                      >
                        <ChevronUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Đưa xuống"
                        disabled={idx === list.length - 1}
                        onClick={() => void moveTemplate(idx, idx + 1)}
                        className="rounded p-0.5 text-muted-foreground hover:bg-accent disabled:opacity-30"
                      >
                        <ChevronDown className="size-3.5" />
                      </button>
                    </span>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={cn(
                      "flex w-full min-w-0 items-start gap-2 px-4 py-3 text-left transition-colors",
                      isAdmin && "cursor-grab pl-2",
                      t.id === currentId ? "bg-accent" : "hover:bg-accent/50",
                    )}
                  >
                    <FileText className="mt-0.5 size-4 shrink-0 text-primary" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{t.name}</span>
                      <span className="block truncate text-xs text-muted-foreground">
                        {t.category ?? "—"}
                        {t.source_docx_path ? " · có tệp Word" : " · chỉ văn bản"}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">
                        Tải lên: <time dateTime={t.created_at}>{formatDateTime(t.created_at)}</time>
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel">
          {isAdmin && current ? (
            <div className="border-b border-border bg-muted/30 px-4 py-3">
              <input
                ref={replaceInput}
                type="file"
                accept=".docx"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  e.target.value = "";
                  if (file) void handleReplaceDocx(file).catch(() => undefined);
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditing((v) => !v)}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
                >
                  <Pencil className="size-3.5" />
                  Sửa thông tin mẫu
                </button>
                <button
                  type="button"
                  disabled={!current.source_docx_path}
                  onClick={() => setPicking(true)}
                  title={current.source_docx_path ? undefined : "Mẫu này chưa có tệp Word gốc"}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <MousePointerClick className="size-3.5" />
                  Định nghĩa vùng dữ liệu
                </button>
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => replaceInput.current?.click()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  {busy === "replace" ? (
                    <Loader2 className="size-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="size-3.5" />
                  )}
                  Thay file Word
                </button>
                <button
                  type="button"
                  disabled={!current.source_docx_path || busy !== null}
                  onClick={() => void downloadSource()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <Download className="size-3.5" />
                  Tải file mẫu
                </button>
                <button
                  type="button"
                  disabled={!current.source_docx_path || busy !== null}
                  onClick={() => void openContentEditor()}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <FileText className="size-3.5" />
                  Chỉnh sửa nội dung mẫu
                </button>
                {contentSource && current ? (
                  <TemplateContentEditor
                    title={current.name}
                    fileName={sourceFileName()}
                    source={contentSource}
                    onClose={() => setContentSource(null)}
                    onSave={(file) => handleReplaceDocx(file, contentSource)}
                  />
                ) : null}
                <ConfirmDelete title="Hoàn tác lần sửa gần nhất?" description="Khôi phục file Word trước lần sửa gần nhất. Các nguồn dữ liệu đã khai báo vẫn được giữ lại." onConfirm={handleUndo}>
                  <Button variant="outline" size="sm" disabled={!current.source_docx_path || busy !== null}>
                    <Undo2 /> Hoàn tác lần sửa gần nhất
                  </Button>
                </ConfirmDelete>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!current.source_docx_path || rows.length === 0}
                  onClick={() => setDetecting(true)}
                >
                  <FileSearch />
                  Quét file hoàn chỉnh
                </Button>
                {isAdmin ? (
                  <ConfirmDelete
                    title={`Xoá mẫu "${current.name}"?`}
                    description="Mẫu, các vùng dữ liệu đã khai báo và tệp Word gốc sẽ bị xoá. Thao tác này không thể hoàn tác."
                    onConfirm={() => handleDeleteTemplate()}
                  >
                    <button
                      type="button"
                      disabled={busy !== null}
                      className="inline-flex items-center gap-1.5 rounded-md border border-destructive/40 px-2.5 py-1.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/10 disabled:opacity-50"
                    >
                      {busy === "delete" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                      Xoá mẫu
                    </button>
                  </ConfirmDelete>
                ) : null}
              </div>

              {editing ? (
                <div className="mt-3 space-y-2">
                  <div className="grid gap-2 sm:grid-cols-3">
                    <input
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      aria-label="Tên mẫu"
                      placeholder="Tên mẫu"
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                    />
                    <input
                      value={editDescription}
                      onChange={(e) => setEditDescription(e.target.value)}
                      aria-label="Mô tả mẫu"
                      placeholder="Mô tả"
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                    />
                    {module === "tender" ? <select
                      value={editMethod}
                      onChange={(e) => setEditMethod(e.target.value as TenderMethod)}
                      aria-label="Hình thức lựa chọn nhà thầu"
                      className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                    >
                      {TENDER_METHODS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </select> : null}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleSaveTemplateInfo()}
                      className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                    >
                      Lưu thông tin
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(false)}
                      className="rounded-md border border-input px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
                    >
                      Huỷ
                    </button>
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          <header className="border-b border-border px-4 py-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h2 className="text-sm font-semibold">Nguồn dữ liệu</h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Muốn file tự điền: vào Gói thầu → mở gói → mục “Trường dữ liệu từ mẫu Word”, nhập rồi bấm Xem trước/Xuất Word (dữ liệu lưu riêng từng gói). Cột “Gợi ý nhập” chỉ là chữ mờ hướng dẫn, không điền vào file; vùng chưa có
                  dữ liệu khi xuất sẽ giữ nguyên {`${wrap[0]}TÊN${wrap[1]}`} trong file.
                </p>
              </div>
              {isAdmin ? (
                <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
                <AutoAssignSources
                  rows={rows}
                  module={module}
                  templateId={currentId ?? ""}
                  onSaved={() => { void refreshRegionData(queryClient); }}
                />
                <button
                  type="button"
                  disabled={!currentId}
                  onClick={() => setAdding((v) => !v)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-input px-2.5 py-1.5 text-xs font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <Plus className="size-3.5" />
                  Thêm chỗ trống
                </button>
                </div>
              ) : (
                <span className="inline-flex shrink-0 items-center gap-1 text-xs text-muted-foreground">
                  <Lock className="size-3.5" />
                  {ADMIN_ONLY_NOTE}
                </span>
              )}
            </div>
            {current?.description ? (
              <p className="mt-1 text-xs italic text-muted-foreground">{current.description}</p>
            ) : null}
          </header>

          {adding && isAdmin ? (
            <div className="space-y-2 border-b border-border bg-muted/40 px-4 py-3">
              <div className="grid gap-2 sm:grid-cols-3">
                <input
                  value={newPlaceholder}
                  onChange={(e) => setNewPlaceholder(e.target.value)}
                  placeholder="TEN_GOI_THAU"
                  aria-label="Tên chỗ trống"
                  className="num rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                />
                <input
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="Nhãn hiển thị"
                  aria-label="Nhãn hiển thị"
                  className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                />
                <select
                  value={newSource}
                  onChange={(e) => setNewSource(e.target.value)}
                  aria-label="Trường nguồn"
                  className="rounded-md border border-input bg-background px-2 py-1.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30"
                >
                  <option value="">Chưa chọn nguồn (chưa điền khi xuất)</option>
                  {sourceFields.map((f) => (
                    <option key={f.key} value={f.key}>
                      {f.label} ({f.key})
                    </option>
                  ))}
                </select>
              </div>
              {!newSource ? (
                <p className="text-xs text-muted-foreground">
                  Chưa chọn nguồn: khi xuất file, vùng này giữ nguyên {`${wrap[0]}TÊN${wrap[1]}`}{" "}
                  trong mẫu. Giá trị ví dụ không được điền vào file.
                </p>
              ) : null}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleAddMapping()}
                  className="rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
                >
                  Lưu chỗ trống
                </button>
                <button
                  type="button"
                  onClick={() => setAdding(false)}
                  className="rounded-md border border-input px-3 py-1.5 text-xs font-medium transition-colors hover:bg-accent"
                >
                  Huỷ
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                Chèn đúng {`${wrap[0]}${newPlaceholder.trim() || "TEN_GOI_THAU"}${wrap[1]}`} (hoặc{" "}
                {`[[${newPlaceholder.trim() || "TEN_GOI_THAU"}]]`} tuỳ mẫu) vào nội dung file Word
                rồi tải lại để xuất chính xác.
              </p>
            </div>
          ) : null}

          {groupMethod ? <CenterGroupManager method={groupMethod} state={centerGroups} canWrite={canWrite} /> : null}
          <div className="max-h-[70vh] overflow-auto">
            <table className="w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">Chỗ trống</th>
                  {groupMethod ? <th className="px-4 py-2.5 font-medium">Đầu mục</th> : null}
                  <th className="px-4 py-2.5 font-medium">Trường nguồn</th>
                  <th className="px-4 py-2.5 font-medium">Kiểu ngày</th>
                  <th className="px-4 py-2.5 font-medium">Gợi ý nhập (chỉ hướng dẫn, không điền vào file)</th>
                  {isAdmin ? <th className="px-2 py-2.5" /> : null}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((m, index) => { const gid = groupMethod ? centerGroups.groupOf(fieldKeyOf(m)) : null; const prevGid = index > 0 && groupMethod ? centerGroups.groupOf(fieldKeyOf(rows[index - 1] as Mapping)) : undefined; const showHead = !!groupMethod && centerGroups.groups.length > 0 && (index === 0 || gid !== prevGid); return (
                  <Fragment key={m.id}>
                  {showHead ? <tr className="bg-muted/40"><td colSpan={isAdmin ? 6 : 5} className="px-4 py-2 text-xs font-semibold">{centerGroups.groups.find(g => g.id === gid)?.name ?? 'Chưa phân đầu mục'}</td></tr> : null}
                  <tr>
                    <td className="px-4 py-2.5">
                      <span className="num rounded bg-muted px-1.5 py-0.5 text-xs">
                        {`${wrap[0]}${m.placeholder}${wrap[1]}`}
                      </span>
                      <span className="mt-1 block text-xs text-muted-foreground">{m.label}</span>{isAdmin ? <Button size="icon" variant="ghost" title="Sửa cấu hình vùng" aria-label={`Sửa cấu hình ${m.placeholder}`} onClick={() => editRegion(m.id)}><Pencil className="size-3.5" /></Button> : null}
                    </td>
                    {groupMethod ? <td className="px-4 py-2.5"><select aria-label={`Đầu mục ${m.placeholder}`} className="max-w-48 rounded-md border border-input bg-background px-2 py-1.5 text-xs" value={gid ?? ''} disabled={!canWrite || centerGroups.loading} onChange={e => void centerGroups.assign(fieldKeyOf(m), e.target.value || null)}><option value="">Chưa phân đầu mục</option>{centerGroups.groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}</select></td> : null}
                    <td className="num px-4 py-2.5 text-xs text-muted-foreground">
                      <select aria-label={`Nguồn dữ liệu ${m.placeholder}`} value={m.source_field ?? ''} disabled={!isAdmin}
                        onChange={e => void saveSource(m.id, e.target.value)}
                        className="max-w-64 rounded-md border border-input bg-background px-2 py-1.5 text-xs">
                        <option value="">{module === 'tender' && tenderSourceKey(m.placeholder) !== m.placeholder ? `Tự nhận: ${tenderSourceKey(m.placeholder)}` : 'Tự nhận theo tên vùng'}</option>
                        {sourceOptions.map(f => <option key={f.key} value={f.key}>{f.label} ({f.key})</option>)}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      {isDateSource(m.source_field || inheritedSources.data?.get(normKey(m.placeholder)) || m.placeholder, m.label) || detectDateVariant(m.label) !== null ?
                        <DateFormatSelect name={m.placeholder} label={m.label} value={m.date_format} disabled={!isAdmin} onChange={(next) => void saveDateFormat(m.id, next)} /> : <span className="text-muted-foreground">—</span>}
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        key={`${m.id}:${m.value ?? ""}`}
                        defaultValue={m.value ?? ""}
                        readOnly={!isAdmin}
                        title={isAdmin ? undefined : ADMIN_ONLY_NOTE}
                        placeholder="Nhập ví dụ, vd 13/KT"
                        onBlur={(e) => {
                          const next = e.target.value;
                          if (next !== (m.value ?? "")) { editRegion(m.id,{value:next || null}); e.target.value=m.value ?? ""; }
                        }}
                        className="w-full rounded-md border border-input bg-background px-2 py-1 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-ring/30 read-only:bg-muted placeholder:text-muted-foreground placeholder:italic"
                      />
                      {!m.source_field && !(module === 'tender' && tenderSourceKey(m.placeholder) !== m.placeholder) ? (
                        <p className="mt-1 flex items-start gap-1.5 text-xs text-muted-foreground">
                          <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
                          Chưa chọn trường nguồn: khi xuất file, vùng này giữ nguyên{" "}
                          {`${wrap[0]}${m.placeholder}${wrap[1]}`} trong mẫu.
                          Giá trị ở đây chỉ là ví dụ, không tự điền vào file.
                        </p>
                      ) : null}
                    </td>
                    {isAdmin ? (
                      <td className="px-2 py-2.5">
                        <div className="flex items-center gap-1">
                        <Button variant="ghost" size="icon" className="size-7" title="Đưa vùng lên" aria-label={`Đưa ${m.placeholder} lên`} disabled={movingMapping || index === 0} onClick={() => void moveMapping(index, index - 1)}><ChevronUp className="size-4" /></Button>
                        <Button variant="ghost" size="icon" className="size-7" title="Đưa vùng xuống" aria-label={`Đưa ${m.placeholder} xuống`} disabled={movingMapping || index === rows.length - 1} onClick={() => void moveMapping(index, index + 1)}><ChevronDown className="size-4" /></Button>
                        <ConfirmDelete title={`Xoá định nghĩa ${m.placeholder}?`} description="Chỉ xoá cấu hình ở mẫu này; không xoá chỗ trống trong Word, dữ liệu hồ sơ hoặc mẫu khác." onConfirm={() => handleDeleteMapping(m.id)}>
                        <Button variant="ghost" size="icon" aria-label={`Xoá chỗ trống ${m.placeholder}`} title="Xoá định nghĩa ở mẫu này">
                          <Trash2 className="size-4" />
                        </Button>
                        </ConfirmDelete>
                        </div>
                      </td>
                    ) : null}
                  </tr>
                  </Fragment>
                ); })}
                {rows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={(isAdmin ? 5 : 4) + (groupMethod ? 1 : 0)}
                      className="px-4 py-8 text-center text-sm text-muted-foreground"
                    >
                      Mẫu này chưa khai báo chỗ trống nào.
                      {isAdmin ? ' Bấm "Thêm chỗ trống" để khai báo thủ công.' : ""}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </section>

        <section className="panel">
          <header className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold">Xem trước</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Phần nền hổ phách là dữ liệu được điền tự động.
            </p>
          </header>
          <div className="min-w-0 max-h-[70vh] overflow-auto px-5 py-4">
            {!current ? (
              <p className="text-sm text-muted-foreground">Chọn một mẫu để xem trước.</p>
            ) : current.body ? (
              <pre className="whitespace-pre-wrap font-sans text-sm leading-relaxed">
                {renderPreview(current.body, resolved)}
              </pre>
            ) : (
              <div className="space-y-3">
                <p className="text-sm text-muted-foreground">
                  Mẫu này là tệp Word tải lên. Mở bản xem trước để đọc nội dung và bôi đen từng
                  vùng cần điền dữ liệu.
                </p>
                <button
                  type="button"
                  disabled={!current.source_docx_path || !isAdmin}
                  onClick={() => setPicking(true)}
                  title={isAdmin ? undefined : ADMIN_ONLY_NOTE}
                  className="inline-flex items-center gap-1.5 rounded-md border border-input px-3 py-2 text-sm font-medium transition-colors hover:bg-accent disabled:opacity-50"
                >
                  <MousePointerClick className="size-4" />
                  Mở bản xem trước
                </button>
              </div>
            )}
          </div>
        </section>
      </div>

      {regionEdit ? <RegionMetadataEditor region={regionEdit.region} {...(regionEdit.patch ? {initialPatch: regionEdit.patch} : {})} module={module} method={current?.method ?? null} onClose={() => setRegionEdit(null)} /> : null}
      {picking && isAdmin && current?.source_docx_path ? (
        <TemplateRegionPicker
          templateId={current.id}
          templateName={current.name}
          storagePath={current.source_docx_path}
          style={(current.delimiter_style as DelimiterStyle) ?? "curly"}
          module={module}
          onClose={() => setPicking(false)}
          onSaved={() => {
            void queryClient.invalidateQueries({ queryKey: ["template_mappings"] });
          }}
        />
      ) : null}
      {detecting && current?.source_docx_path ? (
        <TemplateAutoDetect
          storagePath={current.source_docx_path}
          mappings={rows}
          onClose={() => setDetecting(false)}
          onSaved={async symbols => { if(currentId) await regionSaved(currentId, symbols); }}
        />
      ) : null}
    </div>
  );
}

function renderPreview(body: string, values: Record<string, string>) {
  const parts = body.split(/(\{\{[A-Za-z0-9_]+\}\}|\[\[[A-Za-z0-9_]+\]\])/g);
  return parts.map((part, i) => {
    const match = part.match(/^(?:\{\{|\[\[)([A-Za-z0-9_]+)(?:\}\}|\]\])$/);
    if (!match) return <Fragment key={i}>{part}</Fragment>;
    const key = match[1] ?? "";
    const value = values[key]?.trim();
    return (
      <mark
        key={i}
        className={cn(
          "rounded px-1 py-0.5",
          value
            ? "bg-warning/25 text-foreground"
            : "bg-destructive/10 text-destructive line-through",
        )}
      >
        {value || `Chưa có: ${key}`}
      </mark>
    );
  });
}
