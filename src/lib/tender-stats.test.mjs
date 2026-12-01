import { test, expect } from "bun:test";
import { buildStatsRows, summarize } from "./tender-stats.ts";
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
