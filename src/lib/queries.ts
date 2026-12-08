/** Shared react-query options for public data. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    const serverEnv = typeof process !== "undefined" ? process.env : undefined;
    const hasSupabaseUrl = import.meta.env["VITE_SUPABASE_URL"] || serverEnv?.["SUPABASE_URL"];
    const hasSupabaseKey = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || serverEnv?.["SUPABASE_PUBLISHABLE_KEY"];
    if (!hasSupabaseUrl || !hasSupabaseKey) {
      throw new Error("As reservas online estão temporariamente indisponíveis.");
    }

    const { data, error } = await supabase.from("settings").select("*").eq("id", 1).single();
    if (error) throw error;
    return data;
  },
  staleTime: 60_000,
});

export type Settings = Tables<"settings">;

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
