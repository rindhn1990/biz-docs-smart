import { useMemo, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { TENDER_METHODS } from "@/lib/methods";
import { formatCurrency } from "@/lib/format";
import { buildStatsRows, summarize } from "@/lib/tender-stats";

export const Route = createFileRoute("/_app/thong-ke")({
  head: () => ({ meta: [{ title: "Thống kê — OfficeFlow" }, { name: "description", content: "Thống kê gói thầu theo năm và hình thức lựa chọn nhà thầu." }] }),
  component: ThongKePage,
});

function ThongKePage() {
  const [year, setYear] = useState("all");
  const [method, setMethod] = useState("all");
  const data = useQuery({ queryKey: ["tender_stats"], queryFn: async () => {
    const [t, l] = await Promise.all([
      supabase.from("tenders").select("id,code,name,method,status,package_value,won_value,issue_date,open_date,result_date,created_at"),
      supabase.from("tender_contractors").select("tender_id,role,price,contractors(name)"),
    ]);
    if (t.error) throw t.error; if (l.error) throw l.error;
    return buildStatsRows(t.data ?? [], (l.data ?? []).map((x) => ({ tender_id: x.tender_id, role: x.role, price: x.price, contractor_name: x.contractors?.name ?? null })));
  }});
  const all = data.data ?? [];
  const years = [...new Set(all.map((r) => r.year))].sort((a, b) => b - a);
  const rows = useMemo(() => all.filter((r) => (year === "all" || String(r.year) === year) && (method === "all" || r.method === method)), [all, year, method]);
  const summary = summarize(rows);
  const money = (v: number | null) => (v == null ? "—" : formatCurrency(v));

  function exportExcel() {
    const wb = XLSX.utils.book_new();
    const s = XLSX.utils.json_to_sheet(summary.map((g) => ({ "Năm": g.year, "Hình thức": g.methodName, "Số gói": g.count, "Số gói có nhà thầu trúng": g.wonCount, "Tổng giá gói thầu (VNĐ)": g.packageValue, "Tổng giá trúng thầu (VNĐ)": g.wonValue })));
    const d = XLSX.utils.json_to_sheet(rows.map((r, i) => ({ "STT": i + 1, "Năm": r.year, "Hình thức": r.methodName, "Mã gói": r.code, "Tên gói thầu": r.name, "Giá gói thầu (VNĐ)": r.packageValue ?? "", "Nhà thầu trúng thầu": r.winners, "Giá trúng thầu (VNĐ)": r.wonValue ?? "" })));
    s["!cols"] = [{ wch: 8 }, { wch: 34 }, { wch: 10 }, { wch: 22 }, { wch: 24 }, { wch: 24 }];
    d["!cols"] = [{ wch: 6 }, { wch: 8 }, { wch: 34 }, { wch: 14 }, { wch: 60 }, { wch: 20 }, { wch: 40 }, { wch: 20 }];
    XLSX.utils.book_append_sheet(wb, s, "Tổng hợp");
    XLSX.utils.book_append_sheet(wb, d, "Chi tiết gói thầu");
    XLSX.writeFile(wb, `thong-ke-goi-thau${year === "all" ? "" : `-${year}`}.xlsx`);
  }

  const sel = "h-9 rounded-md border border-input bg-background px-3 text-sm";
  return (
    <div>
      <PageHeader title="Thống kê" description="Tổng hợp gói thầu theo năm và hình thức lựa chọn nhà thầu." actions={<Button onClick={exportExcel} disabled={!rows.length}><FileSpreadsheet className="size-4" />Xuất Excel</Button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <select aria-label="Năm" className={sel} value={year} onChange={(e) => setYear(e.target.value)}><option value="all">Tất cả các năm</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}</select>
        <select aria-label="Hình thức" className={sel} value={method} onChange={(e) => setMethod(e.target.value)}><option value="all">Tất cả hình thức</option>{TENDER_METHODS.map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}</select>
      </div>
      {data.error ? <p className="text-destructive">Không tải được dữ liệu thống kê.</p> : data.isLoading ? <p className="text-muted-foreground">Đang tải…</p> : <>
        <section className="panel mb-6 overflow-x-auto">
          <header className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Tổng hợp theo năm và hình thức</h2></header>
          <table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="px-4 py-2">Năm</th><th className="px-4 py-2">Hình thức</th><th className="px-4 py-2 text-right">Số gói</th><th className="px-4 py-2 text-right">Có trúng thầu</th><th className="px-4 py-2 text-right">Tổng giá gói thầu</th><th className="px-4 py-2 text-right">Tổng giá trúng thầu</th></tr></thead>
            <tbody>{summary.length ? summary.map((g) => <tr key={`${g.year}${g.methodName}`} className="border-t border-border"><td className="px-4 py-2">{g.year}</td><td className="px-4 py-2">{g.methodName}</td><td className="px-4 py-2 text-right">{g.count}</td><td className="px-4 py-2 text-right">{g.wonCount}</td><td className="px-4 py-2 text-right tabular-nums">{money(g.packageValue)}</td><td className="px-4 py-2 text-right tabular-nums">{money(g.wonValue)}</td></tr>) : <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Không có gói thầu phù hợp.</td></tr>}</tbody></table>
        </section>
        <section className="panel overflow-x-auto">
          <header className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Chi tiết từng gói thầu ({rows.length})</h2></header>
          <table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="px-4 py-2">Năm</th><th className="px-4 py-2">Hình thức</th><th className="px-4 py-2">Tên gói thầu</th><th className="px-4 py-2 text-right">Giá gói thầu</th><th className="px-4 py-2">Nhà thầu trúng thầu</th><th className="px-4 py-2 text-right">Giá trúng thầu</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-border align-top"><td className="px-4 py-2">{r.year}</td><td className="px-4 py-2">{r.methodName}</td><td className="min-w-64 px-4 py-2">{r.code ? <span className="text-muted-foreground">{r.code} · </span> : null}{r.name}</td><td className="px-4 py-2 text-right tabular-nums">{money(r.packageValue)}</td><td className="px-4 py-2">{r.winners || <span className="text-muted-foreground">Chưa có</span>}</td><td className="px-4 py-2 text-right tabular-nums">{money(r.wonValue)}</td></tr>)}</tbody></table>
        </section>
      </>}
    </div>
  );
}
