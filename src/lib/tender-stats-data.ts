import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { buildStatsRows } from "./tender-stats";

export async function readAllStats<T>(read: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  const pageSize = 500;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await read(from, from + pageSize - 1);
    if (error) throw error;
    const page = data ?? [];
    rows.push(...page);
    if (page.length < pageSize) return rows;
  }
}

export const tenderStatsOptions = queryOptions({
  queryKey: ["tender_stats"],
  staleTime: 0,
  queryFn: async () => {
    const [tenders, links, contracts, payments, shared] = await Promise.all([
      readAllStats((from, to) => supabase.from("tenders")
        .select("id,code,name,method,status,package_value,won_value,issue_date,open_date,result_date,created_at")
        .order("id").range(from, to)),
      readAllStats((from, to) => supabase.from("tender_contractors")
        .select("tender_id,contractor_id,role,price,nonwinning_reason,is_nonwinning,contractors(name)")
        .in("role", ["winner", "bid"]).order("id").range(from, to)),
      readAllStats((from, to) => supabase.from("contracts").select("id,tender_id,total_value").order("id").range(from, to)),
      readAllStats((from, to) => supabase.from("payments").select("contract_id,status,total_amount").eq("status", "paid").order("id").range(from, to)),
      readAllStats((from, to) => supabase.from("tender_data").select("tender_id,data").order("id").range(from, to)),
    ]);
    return buildStatsRows(tenders, links.map((x) => ({
      tender_id: x.tender_id, role: x.role, price: x.price,
      contractor_name: x.contractors?.name ?? null,
      contractor_id: x.contractor_id, nonwinning_reason: x.nonwinning_reason, is_nonwinning: x.is_nonwinning,
    })), contracts, payments, shared);
  },
});