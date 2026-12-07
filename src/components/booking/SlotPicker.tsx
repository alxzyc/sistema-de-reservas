/**
 * Date + party size selector that lists only the times the database reports as available.
 * Reused by the booking page and the "change reservation" page.
 */
import { useQuery } from "@tanstack/react-query";
import { useHydrated } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { slotsQuery, type Settings } from "@/lib/queries";
import { dateKey, formatTime, errorMessage } from "@/lib/booking";
import { cn } from "@/lib/utils";

interface Props {
  settings: Settings;
  date: string;
  party: number;
  slot: string | null;
  onDate: (d: string) => void;
  onParty: (n: number) => void;
  onSlot: (s: string | null) => void;
}

export function SlotPicker({ settings, date, party, slot, onDate, onParty, onSlot }: Props) {
  const hydrated = useHydrated();
  const tz = settings.timezone;
  const today = dateKey(new Date(), tz);
  const max = dateKey(new Date(Date.now() + settings.max_advance_days * 86_400_000), tz);
  const tooMany = party > settings.max_party;
  const slots = useQuery({ ...slotsQuery(date, party), enabled: !tooMany && !!date });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Data</span>
          <input
            disabled={!hydrated}
            type="date"
            className="h-12 w-full rounded-lg border border-input bg-card px-3 text-base"
            min={today}
            max={max}
            value={date}
            onChange={(e) => {
              onDate(e.target.value);
              onSlot(null);
            }}
          />
        </label>
        <label className="space-y-1.5">
          <span className="text-sm font-semibold">Pessoas</span>
          <select
            disabled={!hydrated}
            className="h-12 w-full rounded-lg border border-input bg-card px-3 text-base"
            value={party}
            onChange={(e) => {
              onParty(Number(e.target.value));
              onSlot(null);
            }}
          >
            {Array.from({ length: settings.max_party + 1 }, (_, i) => i + 1).map((n) => (
              <option key={n} value={n}>
                {n > settings.max_party ? `Mais de ${settings.max_party}` : `${n} ${n === 1 ? "pessoa" : "pessoas"}`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">Horários disponíveis</legend>
        {tooMany ? (
          <p role="alert" className="rounded-lg bg-accent p-4 text-sm text-accent-foreground">
            Para grupos acima de {settings.max_party} pessoas, fale direto com a gente pelo telefone{" "}
            <a className="font-bold underline" href={`tel:${settings.phone.replace(/\D/g, "")}`}>
              {settings.phone}
            </a>
            .
          </p>
        ) : slots.isLoading ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground" aria-live="polite">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Buscando horários…
          </p>
        ) : slots.isError ? (
          <p role="alert" className="text-sm text-destructive">
            {errorMessage(slots.error)}
          </p>
        ) : slots.data && slots.data.length > 0 ? (
          <div className="grid grid-cols-4 gap-2 sm:grid-cols-6" role="radiogroup" aria-label="Horários">
            {slots.data.map((s) => (
              <button
                disabled={!hydrated}
                key={s}
                type="button"
                role="radio"
                aria-checked={slot === s}
                onClick={() => onSlot(s)}
                className={cn(
                  "h-11 rounded-lg border text-sm font-semibold transition-colors",
                  slot === s
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-input bg-card hover:border-primary",
                )}
              >
                {formatTime(s, tz)}
              </button>
            ))}
          </div>
        ) : (
          <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">
            Nenhum horário disponível nesta data. Tente outro dia.
          </p>
        )}
      </fieldset>
    </div>
  );
}
