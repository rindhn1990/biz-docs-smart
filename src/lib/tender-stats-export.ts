import * as XLSX from "xlsx";
import { summarize, type StatsRow } from "./tender-stats";

export function statsWorkbook(rows: StatsRow[]) {
  const summary = summarize(rows);
  const s = XLSX.utils.json_to_sheet(summary.map(g => ({ "Năm": g.year, "Hình thức": g.methodName, "Số gói": g.count, "Số gói có nhà thầu trúng": g.wonCount, "Tổng giá gói thầu (VNĐ)": g.packageValue, "Tổng giá trúng thầu (VNĐ)": g.wonValue, "Tổng giá trị hợp đồng (VNĐ)": g.contractValue, "Đã thanh toán (VNĐ)": g.paid, "Còn lại (VNĐ)": g.remaining })));
  const d = XLSX.utils.json_to_sheet(rows.map((r, i) => ({ "STT": i + 1, "Năm": r.year, "Hình thức": r.methodName, "Mã gói": r.code, "Tên gói thầu": r.name, "Giá gói thầu (VNĐ)": r.packageValue ?? "", "Nhà thầu trúng thầu": r.winners, "Giá trúng thầu (VNĐ)": r.wonValue ?? "", "Loại hợp đồng": r.contractType, "Giá trị hợp đồng (VNĐ)": r.contractValue ?? "", "Đã thanh toán (VNĐ)": r.paid, "Còn lại (VNĐ)": r.remaining ?? "", "Nhà thầu không trúng thầu": r.nonwinners.map(l => l.name).join("\n"), "Lý do không trúng thầu": r.nonwinners.map(l => `${l.name}: ${l.reason || "Chưa nhập lý do"}`).join("\n") })));
  s["!cols"] = [8, 34, 10, 22, 24, 24, 24, 24, 24].map(wch => ({ wch }));
  d["!cols"] = [6, 8, 34, 14, 60, 20, 40, 20, 40, 24, 24, 24, 40, 60].map(wch => ({ wch }));
  for (const [sheet, count, totalCols, moneyCols] of [[s, summary.length, [2, 3, 4, 5, 6, 7, 8], [4, 5, 6, 7, 8]], [d, rows.length, [5, 7, 9, 10, 11], [5, 7, 9, 10, 11]]] as const) {
    const width = sheet === s ? 9 : 14;
    const totals: unknown[] = Array.from({ length: width }, () => "");
    totals[0] = "Tổng cộng";
    for (const col of totalCols) {
      const letter = XLSX.utils.encode_col(col);
      totals[col] = count ? { t: "n", f: `SUM(${letter}2:${letter}${count + 1})` } : { t: "n", v: 0 };
    }
    XLSX.utils.sheet_add_aoa(sheet, [totals], { origin: -1 });
    const range = XLSX.utils.decode_range(sheet["!ref"] ?? "A1");
    for (let row = 1; row <= range.e.r; row++) for (const col of moneyCols) {
      const cell = sheet[XLSX.utils.encode_cell({ r: row, c: col })];
      if (cell?.t === "n") cell.z = '#,##0;(#,##0);"-"';
    }
    if (count) sheet["!autofilter"] = { ref: XLSX.utils.encode_range({ s: range.s, e: { r: range.e.r - 1, c: range.e.c } }) };
  }
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, s, "Tổng hợp");
  XLSX.utils.book_append_sheet(wb, d, "Chi tiết gói thầu");
  return wb;
}