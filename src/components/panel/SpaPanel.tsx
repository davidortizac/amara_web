"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { PanelBlock, PanelBooking, PanelDay, PendingRequest } from "@/lib/bookings";
import type { Novedad } from "@/lib/novedades";
import type { ReminderInfo } from "@/lib/recordatorios";
import { formatCOP } from "@/lib/pricing";
import { addDays, formatLongDate, formatTime12, localDate, localTime } from "@/lib/time";
import { Calendar, ChevronLeft, ChevronRight, Clock, WhatsApp } from "../icons";

/** Sesión vencida: se vuelve a la pantalla de entrada. */
async function api<T>(path: string, body?: object): Promise<T> {
  const res = await fetch(`/api/panel/${path}`, body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : undefined);
  if (res.status === 401) window.location.reload();
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "No pudimos conectar. Intenta de nuevo.");
  return data;
}

const messageOf = (err: unknown) => (err instanceof Error && err.message !== "Failed to fetch" ? err.message : "No hay conexión. Intenta de nuevo.");

function clientWhatsapp(phone: string, text: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits.length === 10 ? `57${digits}` : digits}?text=${encodeURIComponent(text)}`;
}

const TAB = "rounded-full px-5 py-2.5 text-sm transition-colors";
const SMALL_BTN = "rounded-full border border-wine-700/30 px-4 py-2.5 text-sm text-wine-800 transition-colors hover:border-plum hover:bg-rose-50 disabled:opacity-50";

export function SpaPanel({ email }: { email: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<"agenda" | "historial">("agenda");
  return (
    <div className="min-h-dvh bg-cream">
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4">
          <h1 className="text-3xl">Panel del spa</h1>
          <div className="flex items-center gap-4 text-sm text-ink-soft">
            <span className="hidden sm:inline">{email}</span>
            <button
              type="button"
              className="py-2 text-plum underline underline-offset-4"
              onClick={() => api("salir", {}).catch(() => undefined).then(() => router.refresh())}
            >
              Salir
            </button>
          </div>
          <nav aria-label="Secciones del panel" className="inline-flex w-full rounded-full bg-rose-50 p-1 ring-1 ring-sand-200 sm:w-auto">
            {(["agenda", "historial"] as const).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
                className={`${TAB} flex-1 sm:flex-none ${tab === t ? "bg-wine-800 text-cream" : "text-wine-800 hover:bg-rose-100"}`}
              >
                {t === "agenda" ? "Agenda" : "Historial"}
              </button>
            ))}
          </nav>
        </div>
      </header>
      <div className="mx-auto max-w-5xl px-5 py-8">{tab === "agenda" ? <Agenda /> : <History />}</div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

type Done = { text: string; whatsapp?: string };
/** Si el correo al cliente no salió, se pide avisar por WhatsApp. */
type DoneFor = Done | null | ((emailed: boolean) => Done);

function Agenda() {
  const [from, setFrom] = useState(() => localDate(new Date()));
  const [version, setVersion] = useState(0);
  const [loaded, setLoaded] = useState<{ key: string; days?: PanelDay[]; pending?: PendingRequest[]; reminders?: Record<string, ReminderInfo[]>; error?: string } | null>(null);
  const [done, setDone] = useState<Done | null>(null);
  const key = `${from}|${version}`;
  const today = localDate(new Date());
  const refresh = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    let live = true;
    api<{ days: PanelDay[]; pending: PendingRequest[]; reminders: Record<string, ReminderInfo[]> }>(`agenda?desde=${from}`)
      .then(({ days, pending, reminders }) => live && setLoaded({ key, days, pending, reminders }))
      .catch((err) => live && setLoaded({ key, error: messageOf(err) }));
    return () => {
      live = false;
    };
  }, [from, key]);

  // Al volver a la pestaña o a la app del celular se trae la agenda al día.
  useEffect(() => {
    const onShow = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onShow);
    return () => document.removeEventListener("visibilitychange", onShow);
  }, [refresh]);

  // El resultado aparece arriba: se lleva la vista hasta allí.
  useEffect(() => {
    if (done) window.scrollTo({ top: 0 });
  }, [done]);

  const move = (date: string) => {
    setDone(null);
    setFrom(date);
  };
  // Al refrescar la misma semana se conserva lo que ya se ve.
  const current = loaded?.key.startsWith(`${from}|`) ? loaded : null;
  const total = current?.days?.reduce((n, d) => n + d.entries.filter((e) => e.kind === "cita").length, 0);

  return (
    <>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-label="7 días antes" onClick={() => move(addDays(from, -7))} className={`${SMALL_BTN} !px-3`}>
          <ChevronLeft className="h-5 w-5" />
        </button>
        <button type="button" onClick={() => move(today)} disabled={from === today} className={SMALL_BTN}>
          Hoy
        </button>
        <button type="button" aria-label="7 días después" onClick={() => move(addDays(from, 7))} className={`${SMALL_BTN} !px-3`}>
          <ChevronRight className="h-5 w-5" />
        </button>
        <label className="ml-1 flex items-center gap-2 text-sm text-ink-soft">
          <span>Ir a</span>
          <input type="date" value={from} onChange={(e) => e.target.value && move(e.target.value)} className="field !w-auto !py-2" />
        </label>
        <button type="button" onClick={refresh} className="ml-auto py-2 text-sm text-plum underline underline-offset-4">
          Actualizar
        </button>
      </div>

      <div aria-live="polite">
        {done && (
          <div className="mt-6 flex flex-wrap items-center gap-4 rounded-2xl bg-white px-5 py-4 text-wine-800 ring-1 ring-mauve-400">
            <p className="flex-1">{done.text}</p>
            {done.whatsapp && (
              <a href={done.whatsapp} target="_blank" rel="noopener noreferrer" className={`${SMALL_BTN} inline-flex items-center gap-2`}>
                <WhatsApp className="h-4 w-4" /> Avisar también por WhatsApp
              </a>
            )}
          </div>
        )}
        {!!current?.pending?.length && (
          <section aria-label="Solicitudes por confirmar" className="mt-6 rounded-[24px] bg-rose-100 p-5">
            <h2 className="text-2xl">Por confirmar</h2>
            <ul className="mt-2">
              {current.pending.map((p) => (
                <li key={p.code} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-2 text-wine-800">
                  <span>
                    {p.name} · {p.services}
                    <span className="block text-sm text-ink-soft">{p.label}</span>
                  </span>
                  <button type="button" onClick={() => move(p.date)} className={`${SMALL_BTN} bg-white`}>
                    Ver ese día
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
        {current?.days && <p className="mt-6 text-sm text-ink-soft">{total === 0 ? "No hay citas en estos 7 días." : total === 1 ? "1 cita en estos 7 días." : `${total} citas en estos 7 días.`}</p>}
      </div>

      {current?.error ? (
        <div role="alert" className="mt-6 rounded-2xl bg-rose-100 px-5 py-4 text-wine-800">
          {current.error}{" "}
          <button type="button" onClick={refresh} className="underline underline-offset-4">
            Reintentar
          </button>
        </div>
      ) : !current ? (
        <div role="status" aria-label="Cargando la agenda" className="mt-6 h-64 animate-pulse rounded-[24px] bg-rose-50" />
      ) : (
        <div className="mt-4 space-y-8">
          {current.days!.map((d) => (
            <section key={d.date} aria-label={d.label}>
              <h2 className="text-2xl">
                {d.label}
                {d.date === today && <span className="ml-3 rounded-full bg-wine-800 px-3 py-1 align-middle font-sans text-xs text-cream">Hoy</span>}
              </h2>
              {d.entries.length === 0 ? (
                <p className="mt-2 text-sm text-ink-soft">Sin citas.</p>
              ) : (
                <ul className="mt-3 space-y-3">
                  {d.entries.map((e) => (
                    <li key={e.kind === "cita" ? e.code : e.id}>
                      {e.kind === "cita" ? (
                        <BookingCard
                          b={e}
                          reminders={current.reminders?.[e.code]}
                          onDone={(result) => {
                            setDone(result);
                            refresh();
                          }}
                        />
                      ) : (
                        <Block b={e} />
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      )}
    </>
  );
}

function Block({ b }: { b: PanelBlock }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 rounded-2xl border border-dashed border-mauve-400 px-5 py-4 text-ink-soft">
      <span className="text-sm">{b.allDay ? "Todo el día" : `${formatTime12(b.time)} – ${formatTime12(b.endTime)}`}</span>
      <span>{b.title}</span>
      <span className="text-sm">Bloqueado en Google Calendar</span>
    </div>
  );
}

const REMINDER: Record<ReminderInfo["tipo"], string> = { "dia-antes": "Recordatorio del día anterior", "dos-horas": "Recordatorio de dos horas antes" };
const REMINDER_STATE: Record<ReminderInfo["estado"], string> = { enviado: "enviado", enviando: "en proceso", reintentar: "se intentará de nuevo", fallo: "no salió" };

function BookingCard({ b, reminders, onDone }: { b: PanelBooking; reminders?: ReminderInfo[]; onDone: (done: Done | null) => void }) {
  const [mode, setMode] = useState<"cancelar" | "mover" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const first = b.name.split(" ")[0];
  const appointment = `${b.dateLabel.toLowerCase()} a las ${formatTime12(b.time)}`;

  const run = async (body: object, done: DoneFor) => {
    setBusy(true);
    setError(null);
    try {
      const { emailed = true } = await api<{ emailed?: boolean }>("citas", { codigo: b.code, ...body });
      setMode(null);
      onDone(typeof done === "function" ? done(emailed) : done);
    } catch (err) {
      setError(messageOf(err));
    } finally {
      setBusy(false);
    }
  };
  const toggle = (m: "cancelar" | "mover") => {
    setError(null);
    setMode((cur) => (cur === m ? null : m));
  };

  return (
    <article className="rounded-[24px] bg-white p-5 ring-1 ring-sand-200 sm:p-6">
      <div className="grid gap-4 sm:grid-cols-[150px_1fr]">
        <p className="flex items-start gap-2 font-medium text-wine-800">
          <Clock className="mt-0.5 h-5 w-5 shrink-0 text-mauve-500" />
          <span>
            {formatTime12(b.time)}
            <span className="block text-sm font-normal text-ink-soft">hasta {formatTime12(b.endTime)}</span>
          </span>
        </p>
        <div className="min-w-0">
          {b.pending && <p className="mb-2 inline-block rounded-full bg-rose-100 px-3 py-1 text-sm text-wine-800">Solicitud por confirmar</p>}
          <h3 className="text-2xl leading-tight">{b.name}</h3>
          <ul className="mt-1 text-ink-soft">
            {b.items.map((i) => (
              <li key={i.serviceId}>
                {i.name} · {i.professionals.join(" y ")}
              </li>
            ))}
          </ul>
          {b.plan && <p className="mt-2 text-wine-800">Plan {b.plan.name}: primera sesión. Programen ese día las siguientes.</p>}
          <p className="mt-2 text-sm text-ink-soft">
            {formatCOP(b.quote.total)} · Código {b.codeDisplay} · {b.phone}
          </p>
          {reminders?.map((r) => (
            <p key={r.tipo} className={`mt-1 text-sm ${r.estado === "fallo" ? "text-wine-800" : "text-ink-soft"}`}>
              {REMINDER[r.tipo]}: {REMINDER_STATE[r.estado]}
              {r.estado === "fallo" && `. ${r.detalle}. Escríbele con el botón.`}
            </p>
          ))}
          {b.notes && (
            <p className="mt-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-wine-800">
              <strong className="font-medium">Notas de salud:</strong> {b.notes}
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={clientWhatsapp(b.phone, b.started || b.pending ? `Hola ${first}, te escribimos de AMARA Spa sobre tu cita del ${appointment}` : `Hola ${first}, te recordamos tu cita en AMARA Spa: ${appointment} ¡Te esperamos!`)} target="_blank" rel="noopener noreferrer" className={`${SMALL_BTN} inline-flex items-center gap-2`}>
              <WhatsApp className="h-4 w-4" /> {b.started || b.pending ? b.phone : "Recordar cita"}
            </a>
            {b.started ? (
              (["asistio", "no-asistio"] as const).map((v) => (
                <button
                  key={v}
                  type="button"
                  disabled={busy}
                  aria-pressed={b.attendance === v}
                  onClick={() => b.attendance !== v && run({ accion: "asistencia", asistencia: v }, null)}
                  className={b.attendance === v ? `${SMALL_BTN} !border-wine-800 !bg-wine-800 !text-cream` : SMALL_BTN}
                >
                  {v === "asistio" ? "Asistió" : "No asistió"}
                </button>
              ))
            ) : (
              <>
                {b.pending && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => run({ accion: "confirmar" }, { text: `Confirmaste la cita de ${b.name}. Le enviamos la confirmación por correo.` })}
                    className={`${SMALL_BTN} !border-wine-800 !bg-wine-800 !text-cream`}
                  >
                    Confirmar cita
                  </button>
                )}
                <button type="button" aria-expanded={mode === "mover"} onClick={() => toggle("mover")} className={SMALL_BTN}>
                  Mover
                </button>
                <button type="button" aria-expanded={mode === "cancelar"} onClick={() => toggle("cancelar")} className={SMALL_BTN}>
                  Cancelar cita
                </button>
              </>
            )}
          </div>

          {mode === "cancelar" && (
            <CancelForm
              busy={busy}
              onCancel={(motivo) =>
                run(
                  { accion: "cancelar", motivo },
                  (emailed) => ({
                    text: `Cancelaste la cita de ${b.name} y el horario quedó libre. ${emailed ? "Le enviamos un correo con el motivo." : "El correo no salió: avísale por WhatsApp."}`,
                    whatsapp: clientWhatsapp(b.phone, `Hola ${first}, tuvimos que cancelar tu cita en AMARA Spa del ${appointment} Motivo: ${motivo.replace(/\.$/, "")}. ¿Te ayudamos a buscar otro horario?`),
                  }),
                )
              }
            />
          )}
          {mode === "mover" && (
            <MoveForm
              code={b.code}
              initial={b.date}
              busy={busy}
              onMove={(fecha, hora) => {
                const next = `${formatLongDate(fecha).toLowerCase()} a las ${formatTime12(hora)}`;
                return run(
                  { accion: "mover", fecha, hora },
                  {
                    text: `Moviste la cita de ${b.name} al ${next} Le enviamos un correo con el cambio.`,
                    whatsapp: clientWhatsapp(b.phone, `Hola ${first}, movimos tu cita en AMARA Spa. Quedó para el ${next} ¿Te queda bien?`),
                  },
                );
              }}
            />
          )}
          {error && (
            <p role="alert" className="mt-4 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-wine-800">
              {error}
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function CancelForm({ busy, onCancel }: { busy: boolean; onCancel: (motivo: string) => void }) {
  const [motivo, setMotivo] = useState("");
  return (
    <form
      className="mt-5 border-t border-sand-200 pt-5"
      onSubmit={(e) => {
        e.preventDefault();
        onCancel(motivo.trim());
      }}
    >
      <label className="block text-sm text-wine-800">
        Motivo de la cancelación
        <textarea value={motivo} onChange={(e) => setMotivo(e.target.value)} required minLength={3} maxLength={200} rows={2} className="field mt-2" />
      </label>
      <p className="mt-2 text-sm text-ink-soft">La persona verá este motivo en el correo. No escribas datos de salud.</p>
      <button type="submit" disabled={busy || motivo.trim().length < 3} className="btn btn-primary mt-4">
        {busy ? "Cancelando…" : "Cancelar la cita y avisar"}
      </button>
    </form>
  );
}

type Slots = { date: string; closed?: string; slots: { time: string; end: string }[] };
const CLOSED: Record<string, string> = {
  "fin-de-semana": "Ese día el spa no atiende.",
  festivo: "Ese día es festivo.",
  cerrado: "Ese día está marcado como cerrado.",
  "fuera-de-rango": "Elige una fecha desde hoy y hasta 90 días adelante.",
};

function MoveForm({ code, initial, busy, onMove }: { code: string; initial: string; busy: boolean; onMove: (fecha: string, hora: string) => void }) {
  const [date, setDate] = useState(initial);
  const [time, setTime] = useState<string | null>(null);
  const [found, setFound] = useState<{ date: string; data?: Slots; error?: string } | null>(null);

  useEffect(() => {
    let live = true;
    api<Slots>(`horarios?codigo=${code}&fecha=${date}`)
      .then((data) => live && setFound({ date, data }))
      .catch((err) => live && setFound({ date, error: messageOf(err) }));
    return () => {
      live = false;
    };
  }, [code, date]);

  const now = found?.date === date ? found : null;
  return (
    <div className="mt-5 border-t border-sand-200 pt-5">
      <label className="block text-sm text-wine-800">
        Nueva fecha
        <input
          type="date"
          value={date}
          min={localDate(new Date())}
          onChange={(e) => {
            if (!e.target.value) return;
            setDate(e.target.value);
            setTime(null);
          }}
          className="field mt-2 block !w-auto"
        />
      </label>
      <div className="mt-4" aria-live="polite">
        {!now ? (
          <p className="text-sm text-ink-soft">Buscando horarios…</p>
        ) : now.error ? (
          <p className="text-sm text-wine-800">{now.error}</p>
        ) : now.data!.closed ? (
          <p className="text-sm text-wine-800">{CLOSED[now.data!.closed] ?? "Ese día no hay atención."}</p>
        ) : now.data!.slots.length === 0 ? (
          <p className="text-sm text-wine-800">No quedan horarios ese día.</p>
        ) : (
          <div role="group" aria-label="Horarios disponibles" className="flex flex-wrap gap-2">
            {now.data!.slots.map((s) => (
              <button key={s.time} type="button" aria-pressed={time === s.time} onClick={() => setTime(s.time)} className={time === s.time ? `${SMALL_BTN} !border-wine-800 !bg-wine-800 !text-cream` : SMALL_BTN}>
                {formatTime12(s.time)}
              </button>
            ))}
          </div>
        )}
      </div>
      <button type="button" disabled={busy || !time} onClick={() => time && onMove(date, time)} className="btn btn-primary mt-5">
        {busy ? "Moviendo…" : "Mover la cita y avisar"}
      </button>
    </div>
  );
}

/* ------------------------------------------------------------------ */

const TIPOS: Record<Novedad["tipo"], string> = {
  reserva: "Nueva reserva",
  cambio: "Cambio de cita",
  cancelacion: "Cancelación",
  confirmada: "Solicitud confirmada",
  asistio: "Asistió",
  "no-asistio": "No asistió",
};
const FILTERS = [
  ["todo", "Todo"],
  ["cancelacion", "Cancelaciones"],
  ["cambio", "Cambios"],
  ["no-asistio", "No asistieron"],
] as const;

const moment = (iso: string) => {
  const d = new Date(iso);
  return `${formatLongDate(localDate(d))}, ${formatTime12(localTime(d))}`;
};

function History() {
  const [state, setState] = useState<{ items?: Novedad[]; error?: string } | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("todo");
  useEffect(() => {
    let live = true;
    api<{ items: Novedad[] }>("historial")
      .then(({ items }) => live && setState({ items }))
      .catch((err) => live && setState({ error: messageOf(err) }));
    return () => {
      live = false;
    };
  }, []);

  if (!state) return <div role="status" aria-label="Cargando el historial" className="h-64 animate-pulse rounded-[24px] bg-rose-50" />;
  if (state.error) return <p role="alert" className="rounded-2xl bg-rose-100 px-5 py-4 text-wine-800">{state.error}</p>;
  const items = state.items!.filter((n) => filter === "todo" || n.tipo === filter);
  return (
    <>
      <div role="group" aria-label="Filtrar el historial" className="flex flex-wrap gap-2">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)} className={filter === id ? `${SMALL_BTN} !border-wine-800 !bg-wine-800 !text-cream` : SMALL_BTN}>
            {label}
          </button>
        ))}
      </div>
      <p className="mt-4 text-sm text-ink-soft">Últimos 100 movimientos. Se borran a los 12 meses. Lo que borres o muevas directamente en Google Calendar no queda aquí.</p>
      {items.length === 0 ? (
        <p className="mt-8 flex items-center gap-3 text-ink-soft">
          <Calendar className="h-5 w-5 text-mauve-500" /> Todavía no hay movimientos.
        </p>
      ) : (
        <ul className="mt-6 divide-y divide-sand-200 rounded-[24px] bg-white px-5 ring-1 ring-sand-200 sm:px-6">
          {items.map((n) => (
            <li key={n.id} className="grid gap-1 py-5 sm:grid-cols-[180px_1fr] sm:gap-4">
              <div>
                <p className="font-medium text-wine-800">{TIPOS[n.tipo]}</p>
                <p className="text-sm text-ink-soft">{n.origen === "cliente" ? "Desde la página" : "Por el spa"}</p>
              </div>
              <div className="min-w-0">
                <p className="text-wine-800">
                  {n.nombre} · {n.servicios}
                </p>
                <p className="text-sm text-ink-soft">
                  {n.cita_nueva ? `Antes: ${moment(n.cita)}` : moment(n.cita)}
                  {n.cita_nueva && <span className="block">Ahora: {moment(n.cita_nueva)}</span>}
                </p>
                {n.motivo && <p className="mt-1 text-sm text-wine-800">Motivo: {n.motivo}</p>}
                <p className="mt-1 text-sm text-ink-soft">Registrado: {moment(n.fecha)}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
