import { createFileRoute, useRouter } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CalendarDays, Phone, Utensils } from "lucide-react";
import { SlotPicker } from "@/components/booking/SlotPicker";
import { ReservationForm } from "@/components/booking/ReservationForm";
import { isSupabaseConfigured, settingsQuery } from "@/lib/queries";
import { formatTime } from "@/lib/booking";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(settingsQuery),
  pendingComponent: () => <main className="min-h-screen p-8" role="status">Carregando o restaurante…</main>,
  errorComponent: () => <LoadingError />,
  notFoundComponent: () => <main className="p-8">Restaurante não encontrado.</main>,
  head: () => ({
    meta: [
      { title: "Reservas de restaurante | Reserve sua mesa" },
      { name: "description", content: "Escolha a data, o horário e o número de pessoas para sua reserva no restaurante." },
      { property: "og:title", content: "Reservas de restaurante | Reserve sua mesa" },
      { property: "og:description", content: "Escolha a data, o horário e o número de pessoas para sua reserva no restaurante." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function LoadingError() {
  const router = useRouter();
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-6 py-5 font-display text-xl">
          <Utensils className="size-5 text-primary" aria-hidden />
          Mesa Perfeita
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-20 sm:py-28">
        <p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">À mesa, bons momentos</p>
        <h1 className="max-w-2xl text-4xl leading-tight sm:text-6xl">As reservas online estarão disponíveis em breve.</h1>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
          O atendimento online está temporariamente indisponível. Tente novamente mais tarde.
        </p>
        <button
          className="mt-8 rounded-lg bg-primary px-5 py-3 font-semibold text-primary-foreground"
          onClick={() => router.invalidate()}
        >
          Tentar novamente
        </button>
      </main>
    </div>
  );
}

function Index() {
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const demoMode = !isSupabaseConfigured();
  const [date, setDate] = useState("");
  const [party, setParty] = useState(2);
  const [slot, setSlot] = useState<string | null>(null);
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border"><div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5"><span className="flex items-center gap-3 font-display text-xl"><Utensils className="size-5 text-primary" aria-hidden />{settings.restaurant_name}</span><a href={`tel:${settings.phone.replace(/\D/g, "")}`} className="flex items-center gap-2 text-sm font-semibold"><Phone className="size-4" aria-hidden /><span className="hidden sm:inline">{settings.phone}</span><span className="sm:hidden">Contato</span></a></div></header>
      <main className="mx-auto grid max-w-6xl gap-10 px-6 py-12 lg:grid-cols-2 lg:py-24">
        <section className="lg:pt-8"><p className="mb-5 text-xs font-bold uppercase tracking-[0.2em] text-primary">À mesa, bons momentos</p><h1 className="max-w-lg text-5xl leading-tight sm:text-6xl">Seu próximo encontro começa aqui.</h1><p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">Escolha o dia e o número de pessoas para consultar os horários disponíveis no {settings.restaurant_name}.</p><div className="mt-8 flex items-center gap-3 text-sm text-muted-foreground"><CalendarDays className="size-5 text-primary" aria-hidden />{demoMode ? "Horários de demonstração" : "Disponibilidade consultada em tempo real"}</div></section>
        <section aria-labelledby="availability-title" className="rounded-2xl border border-border bg-card p-6 shadow-soft sm:p-8"><p className="mb-2 text-xs font-bold uppercase tracking-widest text-primary">Planeje sua visita</p><h2 id="availability-title" className="text-3xl">Consulte os horários</h2><p className="mb-7 mt-3 text-sm text-muted-foreground">Selecione uma data para começar.</p><SlotPicker settings={settings} date={date} party={party} slot={slot} onDate={setDate} onParty={setParty} onSlot={setSlot} />{slot && party <= settings.max_party && <><p className="mt-5 rounded-lg bg-accent p-4 text-sm">Horário selecionado: <strong>{formatTime(slot, settings.timezone)}</strong>.</p><ReservationForm key={`${slot}-${party}`} slot={slot} party={party} /></>}<p className="mt-7 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">Precisa de ajuda? Entre em contato pelo <a className="font-semibold underline" href={`tel:${settings.phone.replace(/\D/g, "")}`}>{settings.phone}</a>.</p></section>
      </main>
      {demoMode && <p className="mx-auto max-w-6xl px-6 pb-4 text-center text-xs text-muted-foreground">Demonstração de portfólio: reservas salvas apenas neste navegador e sempre pendentes.</p>}
      <footer className="mx-auto max-w-6xl border-t border-border px-6 py-6 text-sm text-muted-foreground">{settings.restaurant_name} · Reservas de restaurante</footer>
    </div>
  );
}
