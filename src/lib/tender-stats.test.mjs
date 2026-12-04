import { test, expect } from "bun:test";
import { buildStatsRows, summarize, nonwinningBidders, nonwinningCandidates, statsContractType } from "./tender-stats.ts";
import { statsWorkbook } from "./tender-stats-export.ts";
const t = (o) => ({ id: "a", code: null, name: "G", method: "dam_phan_truc_tiep", status: "won", package_value: 100, won_value: null, issue_date: null, open_date: null, result_date: null, created_at: "2025-03-01", ...o });
test("year uses result date before creation date", () => {
  expect(buildStatsRows([t({ result_date: "2026-01-05" })], [])[0].year).toBe(2026);
});
test("winners and won value come from winning contractors only", () => {
  const r = buildStatsRows([t({})], [
    { tender_id: "a", role: "winner", price: 90, contractor_name: "Cty A" },
    { tender_id: "a", role: "participant", price: 95, contractor_name: "Cty B" },
  ])[0];
  expect(r.winners).toBe("Cty A"); expect(r.wonValue).toBe(90);
});
test("summary groups by year and method", () => {
  const s = summarize(buildStatsRows([t({ id: "a" }), t({ id: "b", won_value: 50 })], []));
  expect(s).toHaveLength(1); expect(s[0].count).toBe(2); expect(s[0].packageValue).toBe(200); expect(s[0].wonValue).toBe(50);
});

test("different years and methods remain separate in the summary", () => {
  const s = summarize(buildStatsRows([
    t({ id: "a", result_date: "2026-01-01" }),
    t({ id: "b", result_date: "2025-01-01" }),
    t({ id: "c", result_date: "2026-01-01", method: "chi_dinh_thau_rut_gon" }),
  ], []));
  expect(s).toHaveLength(3);
  expect(s.map((g) => g.packageValue)).toEqual([100, 100, 100]);
});

test("explicit tender price including zero takes priority; missing amounts stay blank", () => {
  const links = [{ tender_id: "a", role: "winner", price: 90, contractor_name: "A" }];
  expect(buildStatsRows([t({ won_value: 0 })], links)[0].wonValue).toBe(0);
  expect(buildStatsRows([t({ package_value: null })], [])[0].wonValue).toBeNull();
  expect(buildStatsRows([t({ package_value: null })], [])[0].packageValue).toBeNull();
});

test("paid amounts follow contracts of each tender and exclude all unpaid statuses", () => {
  const rows = buildStatsRows([t({}), t({ id: "b" })], [], [
    { id: "c1", tender_id: "a", total_value: 100 }, { id: "c2", tender_id: "a", total_value: 200 },
    { id: "c3", tender_id: "b", total_value: 80 }, { id: "unlinked", tender_id: null, total_value: 900 },
  ], [
    { contract_id: "c1", status: "paid", total_amount: 40 }, { contract_id: "c2", status: "paid", total_amount: 50 },
    ...["pending", "approved", "draft", "rejected"].map(status => ({ contract_id: "c1", status, total_amount: 999 })),
    { contract_id: "c3", status: "paid", total_amount: 20 }, { contract_id: "unlinked", status: "paid", total_amount: 800 },
  ]);
  expect(rows.find(r => r.id === "a")).toMatchObject({ contractValue: 300, paid: 90, remaining: 210 });
  expect(rows.find(r => r.id === "b")).toMatchObject({ contractValue: 80, paid: 20, remaining: 60 });
  expect(summarize(rows)[0]).toMatchObject({ contractValue: 380, paid: 110, remaining: 270 });
});

test("remaining preserves overpayment and unknown contract balances", () => {
  const rows = buildStatsRows([t({}), t({ id: "b" })], [], [{ id: "c", tender_id: "a", total_value: 100 }], [{ contract_id: "c", status: "paid", total_amount: 120 }]);
  expect(rows.find(r => r.id === "a")?.remaining).toBe(-20);
  expect(rows.find(r => r.id === "b")).toMatchObject({ paid: 0, contractValue: null, remaining: null });
});

test("contract type reads shared data and respects explicit blanks over aliases", () => {
  expect(statsContractType({ loai_hop_dong: "Trọn gói" })).toBe("Trọn gói");
  expect(statsContractType({ Loai_HD: "Đơn giá cố định" })).toBe("Đơn giá cố định");
  expect(statsContractType({ loai_hop_dong: "", Loai_HD: "Trọn gói" })).toBe("");
  expect(buildStatsRows([t({}), t({ id: "b" })], [], [], [], [{ tender_id: "a", data: { loai_hop_dong: "Trọn gói" } }]).find(r => r.id === "b")?.contractType).toBe("");
});

test("participants are not unsuccessful until explicitly picked", () => {
  const links = [{ tender_id: "a", contractor_id: "1", role: "bid" }, { tender_id: "a", contractor_id: "2", role: "bid", is_nonwinning: true }, { tender_id: "a", contractor_id: "3", role: "quote", is_nonwinning: true }];
  expect(nonwinningCandidates(links)).toHaveLength(2);
  expect(nonwinningBidders(links).map(l => l.contractor_id)).toEqual(["2"]);
});

test("nonwinning bidder reasons stay scoped to tender and exclude quote-only or winning bidders", () => {
  const links = [
    { tender_id: "a", contractor_id: "1", role: "winner", price: 80, contractor_name: "A" },
    { tender_id: "a", contractor_id: "1", role: "bid", price: 80, contractor_name: "A" },
    { tender_id: "a", contractor_id: "2", role: "quote", price: 90, contractor_name: "B" },
    { tender_id: "a", contractor_id: "3", role: "bid", price: 100, contractor_name: "C", nonwinning_reason: "Giá cao", is_nonwinning: true },
    { tender_id: "a", contractor_id: "4", role: "bid", price: 120, contractor_name: "D" },
    { tender_id: "b", contractor_id: "1", role: "bid", price: 80, contractor_name: "A", nonwinning_reason: "Không đạt kỹ thuật", is_nonwinning: true },
  ];
  expect(nonwinningBidders(links)).toHaveLength(2);
  const rows = buildStatsRows([t({}), t({ id: "b" })], links);
  expect(rows.find(r => r.id === "a")?.nonwinners).toEqual([{ name: "C", reason: "Giá cao" }]);
  expect(rows.find(r => r.id === "b")?.nonwinners).toEqual([{ name: "A", reason: "Không đạt kỹ thuật" }]);
});

test("Excel includes paid balance values, contract type, and per-bidder reasons with formula totals", () => {
  const rows = buildStatsRows([t({})], [{ tender_id: "a", role: "bid", price: 110, contractor_name: "B", nonwinning_reason: "Giá cao", is_nonwinning: true }], [{ id: "c", tender_id: "a", total_value: 100 }], [{ contract_id: "c", status: "paid", total_amount: 30 }], [{ tender_id: "a", data: { loai_hop_dong: "Trọn gói" } }]);
  const sheet = statsWorkbook(rows).Sheets["Chi tiết gói thầu"];
  expect(sheet["I2"].v).toBe("Trọn gói");
  expect(sheet["K2"].v).toBe(30); expect(sheet["L2"].v).toBe(70);
  expect(sheet["N2"].v).toBe("B: Giá cao");
  expect(sheet["K3"].f).toBe("SUM(K2:K2)"); expect(sheet["L3"].f).toBe("SUM(L2:L2)");
});
