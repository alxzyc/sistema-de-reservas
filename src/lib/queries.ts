/** Shared react-query options for public data. */
import { queryOptions } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { dateKey, minutesOfDay, zonedInstant } from "@/lib/booking";

const DEMO_STORAGE_KEY = "mesa-perfeita-demo-reservations";
const DEMO_SETTINGS: Tables<"settings"> = {
  id: 1,
  restaurant_name: "Mesa Perfeita",
  phone: "(11) 3000-0000",
  address: "São Paulo, SP",
  timezone: "America/Sao_Paulo",
  slot_interval_min: 30,
  duration_min: 90,
  buffer_min: 15,
  min_advance_min: 0,
  max_advance_days: 60,
  max_party: 10,
  opening_hours: Object.fromEntries(Array.from({ length: 7 }, (_, day) => [day, [{ open: "17:00", close: "22:00" }]])),
  updated_at: "",
};

export function isSupabaseConfigured() {
  const serverEnv = typeof process !== "undefined" ? process.env : undefined;
  return Boolean(
    (import.meta.env["VITE_SUPABASE_URL"] || serverEnv?.["SUPABASE_URL"]) &&
    (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] || serverEnv?.["SUPABASE_PUBLISHABLE_KEY"]),
  );
}

function demoReservations(): Array<{ starts_at: string; party_size: number }> {
  if (typeof window === "undefined") return [];
  try { return JSON.parse(localStorage.getItem(DEMO_STORAGE_KEY) ?? "[]"); } catch { return []; }
}

export const settingsQuery = queryOptions({
  queryKey: ["settings"],
  queryFn: async () => {
    if (!isSupabaseConfigured()) return DEMO_SETTINGS;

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
      if (!isSupabaseConfigured()) {
        const day = new Date(`${date}T12:00:00Z`).getUTCDay();
        const windows = (DEMO_SETTINGS.opening_hours as unknown as Record<string, Array<{ open: string; close: string }>>)[String(day)] ?? [];
        const occupied = demoReservations().map((reservation) => reservation.starts_at);
        const slots: string[] = [];
        for (const window of windows) {
          const [openHour, openMinute] = window.open.split(":").map(Number);
          const [closeHour, closeMinute] = window.close.split(":").map(Number);
          const close = closeHour * 60 + closeMinute;
          for (let minute = openHour * 60 + openMinute; minute + DEMO_SETTINGS.duration_min <= close; minute += DEMO_SETTINGS.slot_interval_min) {
            const instant = zonedInstant(date, minute, DEMO_SETTINGS.timezone);
            if (minutesOfDay(instant, DEMO_SETTINGS.timezone) >= minute && !occupied.includes(instant)) slots.push(instant);
          }
        }
        return slots;
      }
      const { data, error } = await supabase.rpc("get_available_slots", { p_date: date, p_party: party });
      if (error) throw error;
      return (data ?? []) as string[];
    },
    staleTime: 15_000,
  });
}
