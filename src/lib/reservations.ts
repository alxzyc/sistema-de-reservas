import { z } from "zod";
import { guestSchema } from "./booking";
import { supabase } from "@/integrations/supabase/client";
import { queryOptions } from "@tanstack/react-query";

export const receiptSchema = z.object({ code: z.string(), token: z.string().uuid() });
export const reservationDetailsSchema = z.object({
  code: z.string(), starts_at: z.string(), party_size: z.number(), name: z.string(),
  status: z.enum(["pendente", "confirmada", "cancelada", "concluida", "no_show"]),
  notes: z.string(), area: z.string(),
});
export type Receipt = z.infer<typeof receiptSchema>;

/** Database validates availability atomically; never confirm from a selected slot alone. */
export async function createReservation(input: { guest: unknown; slot: string; party: number }) {
  const guest = guestSchema.parse(input.guest);
  const { data, error } = await supabase.rpc("create_reservation", {
    p_name: guest.name, p_email: guest.email, p_phone: guest.phone, p_notes: guest.notes,
    p_starts_at: input.slot, p_party: input.party,
  });
  if (error) throw error;
  return receiptSchema.parse(data);
}

/** Only holders of the random private token can read this reservation. */
export function reservationQuery(token: string) {
  return queryOptions({
    queryKey: ["reservation", token],
    queryFn: async () => {
      if (!z.string().uuid().safeParse(token).success) throw new Error("Link de reserva inválido.");
      const { data, error } = await supabase.rpc("get_reservation_by_token", { p_token: token });
      if (error) throw error;
      if (!data) throw new Error("Reserva não encontrada. Confira seu link privado.");
      return reservationDetailsSchema.parse(data);
    },
    staleTime: 0,
    retry: false,
  });
}