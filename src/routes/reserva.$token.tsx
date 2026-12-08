import { createFileRoute, Link, useRouter, useHydrated, type ErrorComponentProps } from "@tanstack/react-router";
import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { reservationQuery } from "@/lib/reservations";
import { isSupabaseConfigured, settingsQuery } from "@/lib/queries";
import { formatDateLong, formatTime, STATUS_LABEL } from "@/lib/booking";

export const Route = createFileRoute("/reserva/$token")({
  loader: async ({ context, params }) => {
    await context.queryClient.ensureQueryData(settingsQuery);
    if (isSupabaseConfigured()) await context.queryClient.ensureQueryData(reservationQuery(params.token));
  },
  pendingComponent: () => <main className="p-8" role="status">Buscando sua reserva…</main>,
  errorComponent: ReservationError,
  notFoundComponent: () => <main className="p-8">Reserva não encontrada.</main>,
  head: () => ({ meta: [
    { title: "Minha reserva | Detalhes da visita" }, { name: "description", content: "Consulte os detalhes da sua reserva no restaurante." },
    { property: "og:title", content: "Minha reserva" }, { property: "og:description", content: "Detalhes da sua visita ao restaurante." },
    { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }, { name: "referrer", content: "no-referrer" },
  ] }),
  component: ReservationPage,
});

function ReservationError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return <main className="mx-auto max-w-xl p-8"><h1 className="text-3xl">Não foi possível consultar a reserva</h1><p className="mt-4">Confira se você abriu o link privado completo da sua reserva.</p><button className="mt-5 rounded-lg bg-primary px-5 py-3 text-primary-foreground" onClick={async () => { await router.invalidate(); reset(); }}>Tentar novamente</button><Link className="ml-5 underline" to="/">Voltar ao início</Link></main>;
}

function ReservationPage() {
  const { token } = Route.useParams();
  const hydrated = useHydrated();
  const reservationResult = useQuery({ ...reservationQuery(token), enabled: isSupabaseConfigured() || hydrated });
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  if (reservationResult.isLoading || !reservationResult.data) {
    return <main className="mx-auto max-w-xl p-8"><h1 className="text-3xl">{reservationResult.isLoading ? "Buscando sua reserva…" : "Reserva não encontrada"}</h1><p className="mt-4">{!isSupabaseConfigured() ? "No modo de demonstração, os dados ficam apenas no navegador em que a reserva foi criada." : "Confira se você abriu o link privado completo da sua reserva."}</p><Link className="mt-5 inline-flex underline" to="/">Voltar ao início</Link></main>;
  }
  const reservation = reservationResult.data;
  return <main className="mx-auto max-w-2xl px-5 py-10"><Link to="/" className="text-sm font-semibold text-primary">← Voltar ao restaurante</Link><section className="mt-8 rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-10"><p className="text-xs font-bold uppercase tracking-widest text-primary">{settings.restaurant_name}</p><h1 className="mt-3 text-4xl">Sua reserva</h1><p className="mt-3 text-muted-foreground">Tudo que você precisa saber para sua visita.</p><div className="my-6 rounded-xl bg-accent p-4"><p className="font-bold">{STATUS_LABEL[reservation.status]}</p><p className="mt-1 text-sm">{reservation.status === "pendente" ? "Sua reserva foi registrada e aguarda confirmação do restaurante." : "Confira abaixo os dados e o status atual da sua reserva."}</p></div><dl className="grid gap-6 sm:grid-cols-2">{[
    ["Código da reserva", reservation.code], ["Em nome de", reservation.name],
    ["Data", formatDateLong(reservation.starts_at, settings.timezone)], ["Horário", `${formatTime(reservation.starts_at, settings.timezone)} (${settings.timezone})`],
    ["Pessoas", `${reservation.party_size} ${reservation.party_size === 1 ? "pessoa" : "pessoas"}`], ["Local", `${settings.restaurant_name} · ${reservation.area}`],
    ["Endereço", settings.address || "Endereço ainda não informado"], ["Contato", settings.phone],
  ].map(([label, value]) => <div key={label}><dt className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</dt><dd className="mt-2 text-base font-medium">{value}</dd></div>)}</dl>{reservation.notes && <div className="mt-6 border-t border-border pt-5"><h2 className="text-xl">Observações</h2><p className="mt-2 whitespace-pre-wrap text-sm">{reservation.notes}</p></div>}<div className="mt-8 border-t border-border pt-6"><button className="rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground" onClick={async () => { try { await navigator.clipboard.writeText(window.location.href); setCopied(true); setCopyError(false); } catch { setCopyError(true); } }}>Copiar link da reserva</button><p role="status" className="mt-3 text-sm">{copyError ? "Copie o endereço desta página na barra do navegador." : copied ? "Link copiado! Guarde para consultar sua reserva." : "Guarde este link privado. Quem tiver o link poderá consultar sua reserva."}</p></div></section></main>;
}
