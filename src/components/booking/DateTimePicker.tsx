"use client";

import { useEffect, useMemo, useState } from "react";
import { SCHEDULE, whatsappLink } from "@/content/business";
import { getService } from "@/content/services";
import { latestStart } from "@/lib/scheduling";
import { addDays, formatLongDate, formatTime12, isoWeekday, localDate } from "@/lib/time";
import { ChevronLeft, ChevronRight, Clock, WhatsApp } from "../icons";

export type ItemRequest = { serviceId: string; professionalId?: string | null };
type Slot = { time: string; end: string };
type Day = { date: string; closed?: string; slots: Slot[] };

const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const WEEKDAYS = ["L", "M", "M", "J", "V", "S", "D"];

function monthStart(date: string) {
  return `${date.slice(0, 7)}-01`;
}
function monthEnd(date: string) {
  const [y, m] = date.split("-").map(Number);
  const last = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return `${date.slice(0, 7)}-${String(last).padStart(2, "0")}`;
}
function shiftMonth(date: string, delta: number) {
  const [y, m] = date.split("-").map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 10);
}

export function DateTimePicker({
  items,
  date,
  time,
  onChange,
  exclude,
  refreshKey = 0,
}: {
  items: ItemRequest[];
  date: string | null;
  time: string | null;
  onChange: (date: string | null, time: string | null) => void;
  /** Al reprogramar: reserva propia que no debe contar como ocupada. */
  exclude?: { code: string; email?: string; token?: string };
  refreshKey?: number;
}) {
  const lastStart = latestStart(items.reduce((sum, i) => sum + (getService(i.serviceId)?.durationMin ?? 0), 0));
  const today = useMemo(() => localDate(new Date()), []);
  const lastDay = useMemo(() => addDays(today, SCHEDULE.maxDaysAhead), [today]);
  const [month, setMonth] = useState(() => monthStart(date ?? today));
  // Disponibilidad descargada por rango. La clave incluye servicios y "refresh",
  // así que al cambiar la visita simplemente se consulta otra clave.
  const [fetched, setFetched] = useState<Record<string, Day[] | { error: string }>>({});
  const itemsKey = JSON.stringify(items);
  const scope = `${itemsKey}|${refreshKey}`;

  const from = month < today ? today : month;
  const to = monthEnd(month) > lastDay ? lastDay : monthEnd(month);
  const rangeKey = `${from}|${to}|${scope}`;
  const entry = fetched[rangeKey];
  const loading = from <= to && items.length > 0 && !entry;
  const error = entry && !Array.isArray(entry) ? entry.error : null;

  const days = useMemo(() => {
    const out: Record<string, Day> = {};
    for (const [key, value] of Object.entries(fetched)) {
      if (key.endsWith(`|${scope}`) && Array.isArray(value)) for (const d of value) out[d.date] = d;
    }
    return out;
  }, [fetched, scope]);

  useEffect(() => {
    if (!loading) return;
    const controller = new AbortController();
    fetch("/api/availability", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to,
        items: JSON.parse(itemsKey),
        excludeCode: exclude?.code,
        auth: exclude ? { email: exclude.email, token: exclude.token } : undefined,
      }),
      signal: controller.signal,
    })
      .then(async (r) => {
        const data = (await r.json()) as { days?: Day[]; error?: string };
        if (!r.ok || !data.days) throw new Error(data.error ?? "No pudimos cargar la agenda.");
        setFetched((prev) => ({ ...prev, [rangeKey]: data.days! }));
      })
      .catch((e: Error) => {
        if (e.name !== "AbortError") setFetched((prev) => ({ ...prev, [rangeKey]: { error: e.message } }));
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rangeKey, loading]);

  // Si el día elegido deja de tener el horario (p. ej. se ocupó), se limpia la hora.
  useEffect(() => {
    if (!date || !time || loading) return;
    const d = days[date];
    if (d && !d.slots.some((s) => s.time === time)) onChange(date, null);
  }, [days, date, time, loading, onChange]);

  const grid = useMemo(() => {
    const first = monthStart(month);
    const lead = isoWeekday(first) - 1;
    const cells: (string | null)[] = Array.from({ length: lead }, () => null);
    for (let d = first; d <= monthEnd(month); d = addDays(d, 1)) cells.push(d);
    return cells;
  }, [month]);

  const canPrev = month > monthStart(today);
  const canNext = shiftMonth(month, 1) <= lastDay;
  const [y, m] = month.split("-").map(Number);
  const selectedDay = date ? days[date] : undefined;
  const morning = selectedDay?.slots.filter((s) => s.time < "12:00") ?? [];
  const afternoon = selectedDay?.slots.filter((s) => s.time >= "12:00") ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="rounded-[28px] bg-white p-5 ring-1 ring-sand-200 sm:p-7">
        <div className="flex items-center justify-between">
          <button type="button" onClick={() => setMonth(shiftMonth(month, -1))} disabled={!canPrev} aria-label="Mes anterior" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-wine-700 hover:bg-rose-50 disabled:opacity-25">
            <ChevronLeft className="h-5 w-5" />
          </button>
          <p className="font-display text-2xl text-wine-800" aria-live="polite">
            {MONTHS[m - 1]} {y}
          </p>
          <button type="button" onClick={() => setMonth(shiftMonth(month, 1))} disabled={!canNext} aria-label="Mes siguiente" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-wine-700 hover:bg-rose-50 disabled:opacity-25">
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
        <div className="mt-6 grid grid-cols-7 gap-1 text-center text-[0.7rem] uppercase tracking-[0.18em] text-ink-soft">
          {WEEKDAYS.map((w, i) => (
            <span key={i} className="py-2">{w}</span>
          ))}
        </div>
        <div className={`grid grid-cols-7 gap-1 transition-opacity ${loading ? "opacity-50" : ""}`} role="grid">
          {grid.map((d, i) => {
            if (!d) return <span key={`e${i}`} />;
            const info = days[d];
            const available = !!info && !info.closed && info.slots.length > 0;
            const selected = d === date;
            const isToday = d === today;
            return (
              <button
                key={d}
                type="button"
                disabled={!available}
                onClick={() => onChange(d, null)}
                aria-pressed={selected}
                aria-label={`${formatLongDate(d)}${available ? `, ${info.slots.length} horarios` : ", sin disponibilidad"}`}
                className={`relative mx-auto flex aspect-square w-full max-w-[52px] flex-col items-center justify-center rounded-full text-[0.95rem] transition-all duration-300 ${
                  selected
                    ? "bg-gradient-to-br from-wine-700 to-wine-800 text-cream shadow-lg"
                    : available
                      ? "text-wine-800 hover:bg-rose-100"
                      : "text-ink-soft/35"
                } ${isToday && !selected ? "ring-1 ring-mauve-400" : ""}`}
              >
                {Number(d.slice(8))}
                {available && !selected && <span className="absolute bottom-1.5 h-1 w-1 rounded-full bg-mauve-500" />}
              </button>
            );
          })}
        </div>
        <p className="mt-5 flex items-center gap-2 text-xs text-ink-soft">
          <span className="h-1.5 w-1.5 rounded-full bg-mauve-500" /> Días con horarios disponibles · Lunes a viernes, sin festivos
        </p>
        {error && (
          <div className="mt-4 rounded-2xl bg-rose-100 px-4 py-4 text-sm text-wine-800">
            <p>{error}</p>
            <a
              href={whatsappLink(`Hola AMARA, quiero reservar: ${items.map((i) => getService(i.serviceId)?.name).filter(Boolean).join(" + ")}.`)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-primary mt-4 w-full"
            >
              <WhatsApp className="h-4 w-4" /> Reservar por WhatsApp
            </a>
          </div>
        )}
      </div>

      <div className="rounded-[28px] bg-white p-5 ring-1 ring-sand-200 sm:p-7">
        {!date ? (
          <div className="flex h-full min-h-[240px] flex-col items-center justify-center text-center">
            <Clock className="h-10 w-10 text-mauve-400" />
            <p className="mt-4 font-display text-2xl text-wine-800">Elige un día</p>
            <p className="mt-2 max-w-xs text-sm text-ink-soft">Te mostraremos los horarios de inicio disponibles para tu experiencia.</p>
          </div>
        ) : (
          <>
            <p className="eyebrow">Horarios disponibles</p>
            <p className="mt-2 font-display text-2xl text-wine-800">{formatLongDate(date)}</p>
            {loading && !selectedDay ? (
              <div className="mt-6 grid grid-cols-3 gap-2">
                {Array.from({ length: 9 }, (_, i) => (
                  <span key={i} className="h-12 animate-pulse rounded-2xl bg-rose-50" />
                ))}
              </div>
            ) : (
              [
                ["Mañana", morning],
                ["Tarde", afternoon],
              ].map(([label, list]) =>
                (list as Slot[]).length ? (
                  <div key={label as string} className="mt-6">
                    <p className="text-xs uppercase tracking-[0.2em] text-ink-soft">{label as string}</p>
                    <div className="mt-3 grid grid-cols-3 gap-2">
                      {(list as Slot[]).map((s) => (
                        <button
                          key={s.time}
                          type="button"
                          onClick={() => onChange(date, s.time)}
                          aria-pressed={time === s.time}
                          className={`rounded-2xl border px-2 py-3 text-sm transition-all duration-300 ${
                            time === s.time
                              ? "border-transparent bg-gradient-to-br from-wine-700 to-wine-800 text-cream shadow-md"
                              : "border-sand-200 text-wine-800 hover:border-mauve-400 hover:bg-rose-50"
                          }`}
                        >
                          {formatTime12(s.time)}
                        </button>
                      ))}
                    </div>
                  </div>
                ) : null,
              )
            )}
            {lastStart < SCHEDULE.lastStartTime && (
              <p className="mt-6 text-sm text-ink-soft">
                Por su duración, este paquete se reserva en línea con inicio hasta las {formatTime12(lastStart)} ¿Prefieres más tarde?{" "}
                <a
                  href={whatsappLink(`Hola AMARA, quiero reservar ${items.map((i) => getService(i.serviceId)?.name).filter(Boolean).join(" + ")} el ${formatLongDate(date)}, después de las ${formatTime12(lastStart)} ¿Tienen disponibilidad?`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-plum underline decoration-mauve-400 underline-offset-2"
                >
                  Consulta la disponibilidad por WhatsApp
                </a>
                .
              </p>
            )}
            {time && selectedDay && (
              <p className="mt-6 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-wine-800">
                Tu experiencia sería de <strong className="font-medium">{formatTime12(time)}</strong> a{" "}
                <strong className="font-medium">{formatTime12(selectedDay.slots.find((s) => s.time === time)?.end ?? time)}</strong>
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}
