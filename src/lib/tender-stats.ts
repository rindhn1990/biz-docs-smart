import { methodLabel } from "./methods";
import { summarizePayments, type SummaryContract, type SummaryPayment } from "./payment-summary";

export type StatsTender = {
  id: string; code: string | null; name: string; method: string | null; status: string;
  package_value: number | null; won_value: number | null;
  issue_date: string | null; open_date: string | null; result_date: string | null; created_at: string;
};
export type StatsLink = { tender_id: string; role: string; price: number | null; contractor_name: string | null; contractor_id?: string; nonwinning_reason?: string | null; is_nonwinning?: boolean | null };
export type StatsContract = SummaryContract & { tender_id: string | null };
export type StatsShared = { tender_id: string; data: unknown };
export type StatsRow = {
  id: string; year: number; code: string; name: string; method: string; methodName: string;
  packageValue: number | null; winners: string; wonValue: number | null;
  contractType: string; contractValue: number | null; paid: number; remaining: number | null;
  nonwinners: { name: string; reason: string }[];
};

/** Only participating bidders can be picked; a winner's earlier bid is not a loss. */
export function nonwinningCandidates<T extends { tender_id: string; contractor_id?: string; role: string }>(links: T[]): T[] {
  const winners = new Set(links.filter(l => l.role === "winner" && l.contractor_id).map(l => `${l.tender_id}|${l.contractor_id}`));
  return links.filter(l => l.role === "bid" && !(l.contractor_id && winners.has(`${l.tender_id}|${l.contractor_id}`)));
}

/** Unsuccessful bidders are only those the user explicitly picked from the participants. */
export function nonwinningBidders<T extends { tender_id: string; contractor_id?: string; role: string; is_nonwinning?: boolean | null }>(links: T[]): T[] {
  return nonwinningCandidates(links).filter(l => l.is_nonwinning === true);
}

export function statsContractType(data: unknown): string {
  if (!data || typeof data !== "object" || Array.isArray(data)) return "";
  const values = data as Record<string, unknown>;
  const value = Object.hasOwn(values, "loai_hop_dong") ? values["loai_hop_dong"] : values["Loai_HD"];
  return typeof value === "string" ? value.trim() : "";
}

/** Năm thống kê: ngày có kết quả, rồi ngày mở thầu, ngày phát hành, cuối cùng là ngày tạo. */
export function tenderYear(t: StatsTender) {
  const d = t.result_date ?? t.open_date ?? t.issue_date ?? t.created_at;
  return Number(d.slice(0, 4));
}

export function buildStatsRows(tenders: StatsTender[], links: StatsLink[], contracts: StatsContract[] = [], payments: SummaryPayment[] = [], shared: StatsShared[] = []): StatsRow[] {
  const balances = new Map(summarizePayments(contracts, payments).rows.map(r => [r.contractId, r]));
  const round = (n: number) => Math.round(n * 100) / 100;
  return tenders.map((t) => {
    const won = links.filter((l) => l.tender_id === t.id && l.role === "winner");
    const linkTotal = won.reduce((s, l) => s + (l.price ?? 0), 0);
    const tenderContracts = contracts.filter(c => c.tender_id === t.id);
    const contractValue = tenderContracts.length ? round(tenderContracts.reduce((sum, c) => sum + (balances.get(c.id)?.value ?? 0), 0)) : null;
    const paid = round(tenderContracts.reduce((sum, c) => sum + (balances.get(c.id)?.paid ?? 0), 0));
    return {
      id: t.id, year: tenderYear(t), code: t.code ?? "", name: t.name,
      method: t.method ?? "", methodName: methodLabel(t.method),
      packageValue: t.package_value,
      winners: won.map((l) => l.contractor_name ?? "").filter(Boolean).join("; "),
      wonValue: t.won_value ?? (won.some((l) => l.price != null) ? linkTotal : null),
      contractType: statsContractType(shared.find(s => s.tender_id === t.id)?.data),
      contractValue, paid, remaining: contractValue == null ? null : round(contractValue - paid),
      nonwinners: nonwinningBidders(links.filter(l => l.tender_id === t.id)).map(l => ({ name: l.contractor_name ?? "", reason: l.nonwinning_reason?.trim() ?? "" })),
    };
  }).sort((a, b) => b.year - a.year || a.methodName.localeCompare(b.methodName, "vi") || a.name.localeCompare(b.name, "vi"));
}

export function summarize(rows: StatsRow[]) {
  const map = new Map<string, { year: number; methodName: string; count: number; wonCount: number; packageValue: number; wonValue: number; contractValue: number; paid: number; remaining: number }>();
  for (const r of rows) {
    const k = `${r.year}|${r.methodName}`;
    const g = map.get(k) ?? { year: r.year, methodName: r.methodName, count: 0, wonCount: 0, packageValue: 0, wonValue: 0, contractValue: 0, paid: 0, remaining: 0 };
    g.count++; if (r.winners) g.wonCount++;
    g.packageValue += r.packageValue ?? 0; g.wonValue += r.wonValue ?? 0;
    g.contractValue += r.contractValue ?? 0; g.paid += r.paid; g.remaining += r.remaining ?? 0;
    map.set(k, g);
  }
  return [...map.values()].sort((a, b) => b.year - a.year || a.methodName.localeCompare(b.methodName, "vi"));
}
