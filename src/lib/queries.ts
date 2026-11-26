/** Shared react-query options for public data. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

export type Settings = Awaited<ReturnType<typeof settingsQuery.queryFn & ((...a: never[]) => unknown)>>;

export const closedDaysQuery = queryOptions({
  queryKey: ["closed_days"],
  queryFn: async () => {
    const { data, error } = await supabase.from("closed_days").select("*").order("day");
    if (error) throw error;
    return data;
  },
});

export function slotsQuery(date: string, party: number) {
  return queryOptions({
    queryKey: ["slots", date, party],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_available_slots", { p_date: date, p_party: party });
      if (error) throw error;
      return (data ?? []) as string[];
    },
    staleTime: 15_000,
  });
}
