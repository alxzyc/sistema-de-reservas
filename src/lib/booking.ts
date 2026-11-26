/**
 * Shared booking helpers: validation schemas, status labels and time-zone aware formatting.
 * All business rules (capacity, overlap, opening hours, advance limits) are enforced in the
 * database functions; these helpers only give the user fast feedback.
 */
import { z } from "zod";

export type ReservationStatus = "pendente" | "confirmada" | "cancelada" | "concluida" | "no_show";

export const STATUS_LABEL: Record<ReservationStatus, string> = {
  pendente: "Pendente",
  confirmada: "Confirmada",
  cancelada: "Cancelada",
  concluida: "Compareceu",
  no_show: "No-show",
};

export const guestSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome").max(100, "Nome muito longo"),
  phone: z
    .string()
    .trim()
    .max(20, "Telefone muito longo")
    .refine((v) => v.replace(/\D/g, "").length >= 8, "Telefone inválido"),
  email: z.string().trim().email("E-mail inválido").max(255),
  notes: z.string().trim().max(500, "Máximo de 500 caracteres"),
});
export type GuestInput = z.infer<typeof guestSchema>;

/** YYYY-MM-DD of an instant in the restaurant's time zone. */
export function dateKey(d: Date, timeZone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

export function formatTime(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
}

export function formatDateLong(iso: string, timeZone: string): string {
  return new Intl.DateTimeFormat("pt-BR", { timeZone, weekday: "long", day: "numeric", month: "long" }).format(
    new Date(iso),
  );
}

/** Minutes since local midnight for an instant in the restaurant's time zone. */
export function minutesOfDay(iso: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .format(new Date(iso))
    .split(":");
  return Number(parts[0] ?? 0) * 60 + Number(parts[1] ?? 0);
}

/** Readable message from a database/RPC error. */
export function errorMessage(err: unknown): string {
  if (err && typeof err === "object" && "message" in err && typeof err.message === "string") {
    if (err.message.includes("no_overlap")) return "Conflito de horário com outra reserva nesta mesa.";
    return err.message;
  }
  return "Algo deu errado. Tente novamente.";
}

/** Instant (UTC ISO) for a local date + minutes in the given time zone. */
export function zonedInstant(date: string, minutes: number, timeZone: string): string {
  const [y, m, d] = date.split("-").map(Number);
  const guess = Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, Math.floor(minutes / 60), minutes % 60);
  // Offset of the zone at that moment
  const local = new Date(new Date(guess).toLocaleString("en-US", { timeZone }));
  const utc = new Date(new Date(guess).toLocaleString("en-US", { timeZone: "UTC" }));
  return new Date(guess - (local.getTime() - utc.getTime())).toISOString();
}
