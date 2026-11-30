import { methodLabel } from "./methods";

export type StatsTender = {
  id: string; code: string | null; name: string; method: string | null; status: string;
  package_value: number | null; won_value: number | null;
  issue_date: string | null; open_date: string | null; result_date: string | null; created_at: string;
};
export type StatsLink = { tender_id: string; role: string; price: number | null; contractor_name: string | null };
export type StatsRow = {
  id: string; year: number; code: string; name: string; method: string; methodName: string;
  packageValue: number | null; winners: string; wonValue: number | null;
};

/** Năm thống kê: ngày có kết quả, rồi ngày mở thầu, ngày phát hành, cuối cùng là ngày tạo. */
export function tenderYear(t: StatsTender) {
  const d = t.result_date ?? t.open_date ?? t.issue_date ?? t.created_at;
  return Number(d.slice(0, 4));
}

export function buildStatsRows(tenders: StatsTender[], links: StatsLink[]): StatsRow[] {
  return tenders.map((t) => {
    const won = links.filter((l) => l.tender_id === t.id && l.role === "winner");
    const linkTotal = won.reduce((s, l) => s + (l.price ?? 0), 0);
    return {
      id: t.id, year: tenderYear(t), code: t.code ?? "", name: t.name,
      method: t.method ?? "", methodName: methodLabel(t.method),
      packageValue: t.package_value,
      winners: won.map((l) => l.contractor_name ?? "").filter(Boolean).join("; "),
      wonValue: t.won_value ?? (won.some((l) => l.price != null) ? linkTotal : null),
    };
  }).sort((a, b) => b.year - a.year || a.methodName.localeCompare(b.methodName, "vi") || a.name.localeCompare(b.name, "vi"));
}

export function summarize(rows: StatsRow[]) {
  const map = new Map<string, { year: number; methodName: string; count: number; wonCount: number; packageValue: number; wonValue: number }>();
  for (const r of rows) {
    const k = `${r.year}|${r.methodName}`;
    const g = map.get(k) ?? { year: r.year, methodName: r.methodName, count: 0, wonCount: 0, packageValue: 0, wonValue: 0 };
    g.count++; if (r.winners) g.wonCount++;
    g.packageValue += r.packageValue ?? 0; g.wonValue += r.wonValue ?? 0;
    map.set(k, g);
  }
  return [...map.values()].sort((a, b) => b.year - a.year || a.methodName.localeCompare(b.methodName, "vi"));
}
