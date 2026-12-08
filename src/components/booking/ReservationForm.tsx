import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { createReservation, type Receipt } from "@/lib/reservations";
import { guestSchema } from "@/lib/booking";
import { isSupabaseConfigured } from "@/lib/queries";

export function ReservationForm({ slot, party }: { slot: string; party: number }) {
  const queryClient = useQueryClient();
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [validation, setValidation] = useState("");
  const mutation = useMutation({
    mutationFn: createReservation,
    onSuccess: (result) => { setReceipt(result); queryClient.invalidateQueries({ queryKey: ["slots"] }); },
    onError: () => { queryClient.invalidateQueries({ queryKey: ["slots"] }); },
  });
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const guest = guestSchema.safeParse(Object.fromEntries(fields));
    if (!guest.success) { setValidation(guest.error.issues[0]?.message ?? "Confira seus dados."); return; }
    setValidation("");
    mutation.mutate({ guest: guest.data, slot, party });
  }
  if (receipt) return <div className="mt-6 rounded-xl border border-success bg-secondary p-5"><h3 className="text-2xl" role="status">{isSupabaseConfigured() ? "Reserva registrada!" : "Reserva de demonstração criada"}</h3><p className="mt-3 text-sm">Código: <strong>{receipt.code}</strong>. Status: pendente de confirmação.</p><Link className="mt-5 inline-flex rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground" to="/reserva/$token" params={{ token: receipt.token }}>Ver minha reserva</Link><p className="mt-3 text-xs text-muted-foreground">{isSupabaseConfigured() ? "Guarde seu link privado para consultar novamente." : "Este registro fica apenas neste navegador e serve para demonstrar o fluxo."}</p></div>;
  return <form onSubmit={submit} className="mt-6 space-y-4"><h3 className="text-2xl">Seus dados</h3>{!isSupabaseConfigured() && <p className="rounded-lg bg-accent p-3 text-xs text-muted-foreground">Modo de demonstração: este formulário não envia dados a um restaurante.</p>}{[{ name: "name", label: "Nome completo", type: "text", autoComplete: "name" }, { name: "email", label: "E-mail", type: "email", autoComplete: "email" }, { name: "phone", label: "Telefone", type: "tel", autoComplete: "tel" }].map((field) => <label key={field.name} className="block text-sm font-semibold">{field.label}<input name={field.name} type={field.type} autoComplete={field.autoComplete} required maxLength={field.name === "phone" ? 20 : field.name === "name" ? 100 : 255} disabled={mutation.isPending} className="mt-2 h-12 w-full rounded-lg border border-input bg-card px-3" /></label>)}<label className="block text-sm font-semibold">Observações (opcional)<textarea name="notes" maxLength={500} disabled={mutation.isPending} className="mt-2 w-full rounded-lg border border-input bg-card p-3" rows={3} /></label>{(validation || mutation.isError) && <p role="alert" className="text-sm text-destructive">{validation || "Não foi possível registrar a reserva. Consulte os horários novamente e tente outra vez."}</p>}<button type="submit" disabled={mutation.isPending} className="h-12 w-full rounded-lg bg-primary px-4 font-semibold text-primary-foreground disabled:opacity-60">{mutation.isPending ? "Registrando reserva…" : isSupabaseConfigured() ? "Solicitar reserva" : "Criar reserva de demonstração"}</button><p className="text-xs text-muted-foreground">A reserva permanece pendente; confirmação final depende do restaurante.</p></form>;
}
