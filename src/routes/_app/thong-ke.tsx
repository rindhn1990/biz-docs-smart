import { useMemo } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { FileSpreadsheet } from "lucide-react";
import * as XLSX from "xlsx";
import { PageHeader } from "@/components/PageHeader";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TENDER_METHODS } from "@/lib/methods";
import { formatCurrency } from "@/lib/format";
import { summarize } from "@/lib/tender-stats";
import { tenderStatsOptions } from "@/lib/tender-stats-data";

export const Route = createFileRoute("/_app/thong-ke")({
  head: () => ({ meta: [
    { title: "Thống kê gói thầu — OfficeFlow" },
    { name: "description", content: "Tổng hợp giá gói thầu, nhà thầu trúng thầu và giá trúng thầu theo năm, hình thức lựa chọn nhà thầu." },
    { property: "og:title", content: "Thống kê gói thầu — OfficeFlow" },
    { property: "og:description", content: "Tổng hợp theo năm và hình thức lựa chọn nhà thầu, xuất báo cáo Excel." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
  ] }),
  validateSearch: (search: Record<string, unknown>) => ({
    year: typeof search["year"] === "string" ? search["year"] : "all",
    method: typeof search["method"] === "string" ? search["method"] : "all",
  }),
  component: ThongKePage,
});

function ThongKePage() {
  const { year, method } = Route.useSearch();
  const navigate = Route.useNavigate();
  const data = useQuery(tenderStatsOptions);
  const all = data.data ?? [];
  const years = [...new Set(all.map((r) => r.year))].sort((a, b) => b - a);
  const rows = useMemo(() => all.filter((r) => (year === "all" || String(r.year) === year) && (method === "all" || r.method === (method === "unclassified" ? "" : method))), [all, year, method]);
  const summary = summarize(rows);
  const money = (v: number | null) => (v == null ? "—" : formatCurrency(v));

  function exportExcel() {
    const wb = XLSX.utils.book_new();
    const s = XLSX.utils.json_to_sheet(summary.map((g) => ({ "Năm": g.year, "Hình thức": g.methodName, "Số gói": g.count, "Số gói có nhà thầu trúng": g.wonCount, "Tổng giá gói thầu (VNĐ)": g.packageValue, "Tổng giá trúng thầu (VNĐ)": g.wonValue })));
    const d = XLSX.utils.json_to_sheet(rows.map((r, i) => ({ "STT": i + 1, "Năm": r.year, "Hình thức": r.methodName, "Mã gói": r.code, "Tên gói thầu": r.name, "Giá gói thầu (VNĐ)": r.packageValue ?? "", "Nhà thầu trúng thầu": r.winners, "Giá trúng thầu (VNĐ)": r.wonValue ?? "" })));
    s["!cols"] = [{ wch: 8 }, { wch: 34 }, { wch: 10 }, { wch: 22 }, { wch: 24 }, { wch: 24 }];
    d["!cols"] = [{ wch: 6 }, { wch: 8 }, { wch: 34 }, { wch: 14 }, { wch: 60 }, { wch: 20 }, { wch: 40 }, { wch: 20 }];
    const lastSummaryRow = summary.length + 1;
    XLSX.utils.sheet_add_aoa(s, [["Tổng cộng", "", ...["C", "D", "E", "F"].map((col) => ({ t: "n", f: `SUM(${col}2:${col}${lastSummaryRow})` }))]], { origin: -1 });
    const lastDetailRow = rows.length + 1;
    XLSX.utils.sheet_add_aoa(d, [["Tổng cộng", "", "", "", "", { t: "n", f: `SUM(F2:F${lastDetailRow})` }, "", { t: "n", f: `SUM(H2:H${lastDetailRow})` }]], { origin: -1 });
    for (const [sheet, cols] of [[s, [4, 5]], [d, [5, 7]]] as const) {
      const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
      for (let row = 1; row <= range.e.r; row++) {
        for (const col of cols) {
          const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
          if (cell?.t === "n") cell.z = '#,##0;(#,##0);"-"';
        }
      }
      sheet["!autofilter"] = { ref: XLSX.utils.encode_range({ s: range.s, e: { r: range.e.r - 1, c: range.e.c } }) };
    }
    XLSX.utils.book_append_sheet(wb, s, "Tổng hợp");
    XLSX.utils.book_append_sheet(wb, d, "Chi tiết gói thầu");
    XLSX.writeFile(wb, `thong-ke-goi-thau${year === "all" ? "" : `-${year}`}.xlsx`);
  }

  return (
    <div className="min-w-0 max-w-full overflow-hidden">
      <PageHeader title="Thống kê" description="Tổng hợp gói thầu theo năm và hình thức lựa chọn nhà thầu." actions={<Button onClick={exportExcel} disabled={!rows.length}><FileSpreadsheet className="size-4" />Xuất Excel</Button>} />
      <div className="mb-4 flex flex-wrap gap-3">
        <Select value={year} onValueChange={(value) => void navigate({ search: (prev) => ({ ...prev, year: value }) })}><SelectTrigger aria-label="Năm" className="w-full sm:w-44"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả các năm</SelectItem>{years.map((y) => <SelectItem key={y} value={String(y)}>{y}</SelectItem>)}</SelectContent></Select>
        <Select value={method} onValueChange={(value) => void navigate({ search: (prev) => ({ ...prev, method: value }) })}><SelectTrigger aria-label="Hình thức" className="w-full sm:w-96"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">Tất cả hình thức</SelectItem>{TENDER_METHODS.map((m) => <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>)}<SelectItem value="unclassified">Chưa phân loại</SelectItem></SelectContent></Select>
      </div>
      {data.error ? <div className="flex items-center gap-3"><p className="text-destructive">Không tải được dữ liệu thống kê.</p><Button variant="outline" onClick={() => void data.refetch()}>Thử lại</Button></div> : data.isLoading ? <p className="text-muted-foreground">Đang tải…</p> : <>
        <section className="panel mb-6 min-w-0 max-w-full overflow-x-auto">
          <header className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Tổng hợp theo năm và hình thức</h2></header>
          <table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="px-4 py-2">Năm</th><th className="px-4 py-2">Hình thức</th><th className="px-4 py-2 text-right">Số gói</th><th className="px-4 py-2 text-right">Có trúng thầu</th><th className="px-4 py-2 text-right">Tổng giá gói thầu</th><th className="px-4 py-2 text-right">Tổng giá trúng thầu</th></tr></thead>
            <tbody>{summary.length ? summary.map((g) => <tr key={`${g.year}${g.methodName}`} className="border-t border-border"><td className="px-4 py-2">{g.year}</td><td className="px-4 py-2">{g.methodName}</td><td className="px-4 py-2 text-right">{g.count}</td><td className="px-4 py-2 text-right">{g.wonCount}</td><td className="px-4 py-2 text-right tabular-nums">{money(g.packageValue)}</td><td className="px-4 py-2 text-right tabular-nums">{money(g.wonValue)}</td></tr>) : <tr><td colSpan={6} className="px-4 py-6 text-center text-muted-foreground">Không có gói thầu phù hợp.</td></tr>}</tbody></table>
        </section>
        <section className="panel min-w-0 max-w-full overflow-x-auto">
          <header className="border-b border-border px-4 py-3"><h2 className="text-sm font-semibold">Chi tiết từng gói thầu ({rows.length})</h2></header>
          <table className="w-full text-sm"><thead className="text-left text-muted-foreground"><tr><th className="px-4 py-2">Năm</th><th className="px-4 py-2">Hình thức</th><th className="px-4 py-2">Tên gói thầu</th><th className="px-4 py-2 text-right">Giá gói thầu</th><th className="px-4 py-2">Nhà thầu trúng thầu</th><th className="px-4 py-2 text-right">Giá trúng thầu</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-t border-border align-top"><td className="px-4 py-2">{r.year}</td><td className="px-4 py-2">{r.methodName}</td><td className="min-w-64 px-4 py-2">{r.code ? <span className="text-muted-foreground">{r.code} · </span> : null}{r.name}</td><td className="px-4 py-2 text-right tabular-nums">{money(r.packageValue)}</td><td className="px-4 py-2">{r.winners || <span className="text-muted-foreground">Chưa có</span>}</td><td className="px-4 py-2 text-right tabular-nums">{money(r.wonValue)}</td></tr>)}</tbody></table>
        </section>
      </>}
    </div>
  );
}
