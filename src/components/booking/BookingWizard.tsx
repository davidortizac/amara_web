"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { PACKAGE_DISCOUNTS, POLICIES, SCHEDULE, whatsappLink } from "@/content/business";
import { getPlan, PLAN_LABELS, planContents, planFirstService, PLANS } from "@/content/plans";
import { instantBooking, PROFESSIONALS, SOLO } from "@/content/professionals";
import { CATEGORY_LABELS, CATEGORY_ORDER, getService, SERVICES } from "@/content/services";
import type { BookingView } from "@/lib/bookings";
import { formatCOP, planQuote, quote } from "@/lib/pricing";
import { addDays, formatDuration, formatLongDate, formatTime12, localDate, minutesToTime, timeToMinutes } from "@/lib/time";
import { askAlma } from "../AskAlma";
import { ArrowLeft, ArrowRight, Check, Clock, Close, GemHeart, Plus, Sparkle, User, Users } from "../icons";
import { BookingConfirmation } from "./BookingConfirmation";
import { Turnstile, TURNSTILE_SITE_KEY, type TurnstileHandle } from "../Turnstile";
import { DateTimePicker } from "./DateTimePicker";

const STEPS = ["Experiencia", "Profesional", "Fecha y hora", "Tus datos"] as const;

/** Con una sola profesional, el paso 2 (índice 1) se omite. */
const VISIBLE_STEPS = STEPS.map((label, i) => ({ label, i })).filter(({ i }) => !(SOLO && i === 1));
const stepFrom = (step: number, dir: 1 | -1) => (SOLO && step + dir === 1 ? step + 2 * dir : step + dir);

type Contact = { name: string; email: string; phone: string; notes: string; accept: boolean; healthConsent: boolean; website: string };

type Initial = { plan: string | null; step: number; selected: string[]; prefs: Record<string, string>; date: string | null; time: string | null };

/** Estado inicial a partir de la URL (enlaces de servicios o del asistente). */
function fromParams(params: URLSearchParams): Initial {
  const plan = getPlan(params.get("plan"));
  const ids = plan ? [planFirstService(plan)] : [...new Set((params.get("servicios") ?? "").split(",").filter((id) => getService(id)))].slice(0, 4);
  const init: Initial = { plan: plan?.id ?? null, step: 0, selected: ids, prefs: {}, date: null, time: null };
  if (!ids.length) return init;
  const pro = PROFESSIONALS.find((p) => p.id === params.get("profesional"));
  const target = pro && ids.find((id) => pro.skills.includes(getService(id)!.skill));
  if (pro && target) init.prefs = { [target]: pro.id };
  const d = params.get("fecha");
  const t = params.get("hora");
  if (d && /^\d{4}-\d{2}-\d{2}$/.test(d)) {
    // Una fecha pasada o fuera del rango reservable se descarta: la persona elige otra.
    const today = localDate(new Date());
    const valid = d >= today && d <= addDays(today, SCHEDULE.maxDaysAhead);
    if (valid) init.date = d;
    if (valid && t && /^\d{2}:\d{2}$/.test(t)) init.time = t;
    init.step = 2;
  } else if (params.get("paquete") !== "1") {
    init.step = SOLO ? 2 : 1;
  }
  return init;
}

export function BookingWizard() {
  const params = useSearchParams();
  const [initial] = useState(() => fromParams(new URLSearchParams(params.toString())));
  const [step, setStep] = useState(initial.step);
  const [planId, setPlanId] = useState(initial.plan);
  const [selected, setSelected] = useState<string[]>(initial.selected);
  const [prefs, setPrefs] = useState<Record<string, string>>(initial.prefs);
  const [date, setDate] = useState<string | null>(initial.date);
  const [time, setTime] = useState<string | null>(initial.time);
  const [contact, setContact] = useState<Contact>({ name: "", email: "", phone: "", notes: "", accept: false, healthConsent: false, website: "" });
  const [captcha, setCaptcha] = useState<string | null>(null);
  const [captchaBlocked, setCaptchaBlocked] = useState(false);
  const captchaRef = useRef<TurnstileHandle>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [booking, setBooking] = useState<BookingView | null>(null);
  const topRef = useRef<HTMLDivElement>(null);

  // Si la URL cambia estando en esta página (p. ej. un enlace del asistente), se reaplica.
  const query = params.toString();
  const [lastQuery, setLastQuery] = useState(query);
  if (query !== lastQuery) {
    setLastQuery(query);
    const next = fromParams(new URLSearchParams(query));
    if (next.selected.length) {
      setStep(next.step);
      setPlanId(next.plan);
      setSelected(next.selected);
      setPrefs(next.prefs);
      setDate(next.date);
      setTime(next.time);
      setBooking(null);
    }
  }

  const plan = getPlan(planId);
  const q = useMemo(() => (plan ? planQuote(plan) : quote(selected)), [plan, selected]);
  // Los rituales en pareja no se confirman al instante: entran como solicitud.
  const request = selected.some((id) => !instantBooking(getService(id)!));
  const items = useMemo(() => selected.map((id) => ({ serviceId: id, professionalId: prefs[id] || null })), [selected, prefs]);
  const tooLong = q.durationMin > SCHEDULE.maxVisitMin;

  const goTo = (s: number) => {
    setStep(s);
    setError(null);
    requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const choosePlan = (id: string) => {
    const next = getPlan(id === planId ? null : id);
    setPlanId(next?.id ?? null);
    setSelected(next ? [planFirstService(next)] : []);
    setPrefs({});
    setTime(null);
  };

  // Un plan se reserva solo: al elegir una sesión suelta se empieza una visita nueva.
  const toggle = (id: string) => {
    setPlanId(null);
    if (plan) setSelected([id]);
    else setSelected((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : cur.length >= 4 ? cur : [...cur, id]));
    setTime(null);
  };

  const move = (id: string, dir: -1 | 1) => {
    setSelected((cur) => {
      const i = cur.indexOf(id);
      const j = i + dir;
      if (j < 0 || j >= cur.length) return cur;
      const next = [...cur];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
    setTime(null);
  };

  const onDateTime = useCallback((d: string | null, t: string | null) => {
    setDate(d);
    setTime(t);
  }, []);

  const canContinue = [
    selected.length > 0 && !tooLong,
    true,
    !!date && !!time,
    contact.name.trim().length >= 3 && /\S+@\S+\.\S+/.test(contact.email) && contact.phone.replace(/\D/g, "").length >= 7 && contact.accept && (!TURNSTILE_SITE_KEY || !!captcha),
  ][step];

  async function submit() {
    if (!date || !time) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        // Las notas pueden contener datos de salud: solo se envían con autorización expresa.
        body: JSON.stringify({ items, plan: planId ?? undefined, date, time, ...contact, notes: contact.healthConsent ? contact.notes : "", turnstile: captcha }),
      });
      const data = (await res.json()) as { booking?: BookingView; error?: string };
      if (!res.ok || !data.booking) {
        if (res.status === 409) {
          setTime(null);
          setRefreshKey((k) => k + 1);
          goTo(2);
        }
        throw new Error(data.error ?? "No pudimos completar tu reserva.");
      }
      setBooking(data.booking);
      requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "smooth" }));
    } catch (e) {
      setError((e as Error).message);
      captchaRef.current?.reset();
    } finally {
      setSubmitting(false);
    }
  }

  if (booking) return <BookingConfirmation booking={booking} />;

  const timeline = (() => {
    if (!time) return null;
    let cursor = timeToMinutes(time);
    return selected.map((id) => {
      const s = getService(id)!;
      const start = minutesToTime(cursor);
      cursor += s.durationMin;
      return { id, start };
    });
  })();

  return (
    <div ref={topRef} className="scroll-mt-28">
      {/* Pasos */}
      <ol className="mx-auto mb-12 flex max-w-3xl items-center justify-between gap-2">
        {VISIBLE_STEPS.map(({ label, i }, n) => {
          const done = i < step;
          const active = i === step;
          return (
            <li key={label} className="flex flex-1 items-center gap-2 last:flex-none">
              <button
                type="button"
                disabled={i > step}
                onClick={() => goTo(i)}
                className="group flex flex-col items-center gap-2 disabled:cursor-default sm:flex-row"
              >
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-full border text-sm transition-all duration-500 ${
                    active
                      ? "border-transparent bg-gradient-to-br from-wine-700 to-wine-800 text-cream shadow-lg"
                      : done
                        ? "border-mauve-400 bg-white text-mauve-600"
                        : "border-sand-200 bg-white/60 text-ink-soft"
                  }`}
                >
                  {done ? <Check className="h-4 w-4" /> : n + 1}
                </span>
                <span className={`text-[0.68rem] uppercase tracking-[0.16em] sm:text-xs ${active ? "text-wine-800" : "text-ink-soft"}`}>{label}</span>
              </button>
              {n < VISIBLE_STEPS.length - 1 && <span className={`mx-1 hidden h-px flex-1 sm:block ${done ? "bg-mauve-400" : "bg-sand-200"}`} />}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-8">
          {/* PASO 1 */}
          {step === 0 && (
            <section className="animate-fade-up">
              <h2 className="text-4xl">¿Qué te gustaría vivir?</h2>
              <p className="mt-3 text-ink-soft">
                Elige una experiencia o combina hasta cuatro para crear tu propio paquete. Se realizan una tras otra en la misma visita.
              </p>
              {CATEGORY_ORDER.filter((cat) => SERVICES.some((s) => s.category === cat)).map((cat) => (
              <div key={cat} role="group" aria-label={CATEGORY_LABELS[cat]} className="mt-8 grid gap-4">
                <h3 className="text-2xl">{CATEGORY_LABELS[cat]}</h3>
                {SERVICES.filter((s) => s.category === cat).map((s) => {
                  const on = !plan && selected.includes(s.id);
                  const order = selected.indexOf(s.id) + 1;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggle(s.id)}
                      aria-pressed={on}
                      className={`group flex items-center gap-4 rounded-[24px] border bg-white p-3 pr-5 text-left transition-all duration-500 sm:gap-5 ${
                        on ? "border-mauve-400 shadow-[0_20px_50px_-30px_rgba(135,50,84,0.55)]" : "border-sand-200 hover:border-mauve-400/60"
                      }`}
                    >
                      <span className="relative h-24 w-24 shrink-0 overflow-hidden rounded-[18px] sm:h-28 sm:w-32">
                        <Image src={s.image} alt="" fill sizes="128px" className="object-cover" />
                        {on && (
                          <span className="absolute inset-0 flex items-center justify-center bg-wine-900/45 font-display text-3xl text-cream">{order}</span>
                        )}
                      </span>
                      <span className="flex-1">
                        <span className="block font-display text-xl leading-tight text-wine-800 sm:text-2xl">{s.name}</span>
                        <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ink-soft">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-4 w-4 text-mauve-500" /> {formatDuration(s.durationMin)}
                          </span>
                          {s.guests === 2 && (
                            <span className="inline-flex items-center gap-1.5">
                              <Users className="h-4 w-4 text-mauve-500" /> Pareja
                            </span>
                          )}
                          {s.minNoticeHours && <span>Reserva con {s.minNoticeHours} h de antelación</span>}
                        </span>
                        <span className="mt-1 block font-sans font-semibold text-xl text-plum">{formatCOP(s.price)}</span>
                      </span>
                      <span
                        className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-all duration-500 ${
                          on ? "border-transparent bg-wine-700 text-cream" : "border-mauve-400/60 text-wine-700 group-hover:bg-rose-50"
                        }`}
                      >
                        {on ? <Check className="h-5 w-5" /> : <Plus className="h-5 w-5" />}
                      </span>
                    </button>
                  );
                })}
              </div>
              ))}

              <div role="group" aria-label="Planes de varias sesiones" className="mt-10">
                <h3 className="text-2xl">Planes de varias sesiones</h3>
                <p className="mt-2 text-sm text-ink-soft">Reservas la primera sesión y, ese día, programamos contigo las siguientes.</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {PLANS.map((p) => {
                    const on = p.id === planId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        aria-pressed={on}
                        onClick={() => choosePlan(p.id)}
                        className={`flex items-start gap-4 rounded-[24px] border p-5 text-left transition-colors duration-300 ${on ? "border-mauve-400 bg-rose-50" : "border-sand-200 bg-white hover:border-mauve-400/60"}`}
                      >
                        <span className="flex-1">
                          <span className="block text-xs text-ink-soft">{PLAN_LABELS[p.category]}</span>
                          <span className="mt-1 block font-display text-xl leading-tight text-wine-800">{p.name}</span>
                          <span className="mt-1 block text-sm text-ink-soft">{planContents(p)}</span>
                          <span className="mt-2 block font-sans text-lg font-semibold text-plum">{formatCOP(p.price)}</span>
                        </span>
                        <span className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${on ? "border-transparent bg-wine-700 text-cream" : "border-mauve-400/60 text-wine-700"}`}>
                          {on ? <Check className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {selected.length > 1 && (
                <div className="mt-8 rounded-[24px] bg-rose-50 p-6 ring-1 ring-rose-200">
                  <p className="flex items-center gap-2 font-display text-xl text-wine-800">
                    <Sparkle className="h-5 w-5 text-mauve-500" /> Tu paquete, en este orden
                  </p>
                  <ol className="mt-4 space-y-2">
                    {selected.map((id, i) => (
                      <li key={id} className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3">
                        <span className="font-display text-xl text-mauve-600">{i + 1}</span>
                        <span className="flex-1 text-wine-800">{getService(id)!.shortName}</span>
                        <button type="button" onClick={() => move(id, -1)} disabled={i === 0} aria-label="Subir" className="rounded-full p-1.5 text-ink-soft hover:bg-rose-50 disabled:opacity-25">
                          <ArrowLeft className="h-4 w-4 rotate-90" />
                        </button>
                        <button type="button" onClick={() => move(id, 1)} disabled={i === selected.length - 1} aria-label="Bajar" className="rounded-full p-1.5 text-ink-soft hover:bg-rose-50 disabled:opacity-25">
                          <ArrowRight className="h-4 w-4 rotate-90" />
                        </button>
                        <button type="button" onClick={() => toggle(id)} aria-label="Quitar" className="rounded-full p-1.5 text-ink-soft hover:bg-rose-50">
                          <Close className="h-4 w-4" />
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
              {tooLong && (
                <p className="mt-6 rounded-2xl bg-rose-100 px-5 py-4 text-sm text-wine-800">
                  Tu paquete supera las {SCHEDULE.maxVisitMin / 60} horas por visita. Te sugerimos dividirlo en dos citas para disfrutarlo sin prisa.
                </p>
              )}
            </section>
          )}

          {/* PASO 2 */}
          {step === 1 && (
            <section className="animate-fade-up">
              <h2 className="text-4xl">¿Con quién te gustaría?</h2>
              <p className="mt-3 text-ink-soft">
                Si no tienes preferencia, asignamos al profesional ideal disponible en el horario que elijas. Tener preferencia puede reducir los horarios.
              </p>
              <div className="mt-8 space-y-8">
                {selected.map((id) => {
                  const s = getService(id)!;
                  const team = PROFESSIONALS.filter((p) => p.skills.includes(s.skill));
                  const current = prefs[id] ?? "";
                  return (
                    <div key={id} className="rounded-[28px] bg-white p-6 ring-1 ring-sand-200 sm:p-8">
                      <p className="eyebrow">{s.shortName}</p>
                      {s.professionalsRequired === 2 && (
                        <p className="mt-2 text-sm text-ink-soft">Se realiza con dos terapeutas a la vez. Si eliges a alguien, será quien lidere el ritual.</p>
                      )}
                      <div className="mt-5 grid gap-3 sm:grid-cols-2">
                        {[{ id: "", name: "Sin preferencia", role: "Te asignamos al profesional ideal", initials: "" }, ...team].map((p) => {
                          const on = current === p.id;
                          return (
                            <button
                              key={p.id || "any"}
                              type="button"
                              onClick={() => {
                                setPrefs((cur) => ({ ...cur, [id]: p.id }));
                                setTime(null);
                              }}
                              aria-pressed={on}
                              className={`flex items-center gap-4 rounded-2xl border p-4 text-left transition-all duration-300 ${
                                on ? "border-mauve-400 bg-rose-50" : "border-sand-200 hover:border-mauve-400/60"
                              }`}
                            >
                              <span className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border font-display text-lg ${on ? "border-mauve-500 bg-white text-plum" : "border-sand-200 bg-cream text-wine-700"}`}>
                                {p.initials || <GemHeart className="h-6 w-6 text-mauve-500" strokeWidth={2.4} />}
                              </span>
                              <span className="flex-1">
                                <span className="block font-display text-lg leading-tight text-wine-800">{p.name}</span>
                                <span className="text-xs text-ink-soft">{p.role}</span>
                              </span>
                              {on && <Check className="h-5 w-5 text-mauve-600" />}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* PASO 3 */}
          {step === 2 && (
            <section className="animate-fade-up">
              <h2 className="text-4xl">Elige tu momento</h2>
              <p className="mt-3 text-ink-soft">
                Horarios reales de nuestra agenda, de lunes a viernes. La última sesión inicia a las 5:00 p. m. Reserva con mínimo {SCHEDULE.minNoticeHours} horas de antelación y hasta {SCHEDULE.maxDaysAhead} días en adelante.
              </p>
              {error && <p className="mt-6 rounded-2xl bg-rose-100 px-5 py-4 text-sm text-wine-800">{error}</p>}
              <div className="mt-8">
                <DateTimePicker items={items} date={date} time={time} onChange={onDateTime} refreshKey={refreshKey} />
              </div>
            </section>
          )}

          {/* PASO 4 */}
          {step === 3 && (
            <section className="animate-fade-up">
              <h2 className="text-4xl">Un último detalle</h2>
              <p className="mt-3 text-ink-soft">
                {request ? "Apartamos el horario, revisamos la disponibilidad de las dos terapeutas y te confirmamos por correo." : "Con estos datos confirmamos tu cita y te enviamos la confirmación por correo."}
              </p>
              <form
                className="mt-8 grid gap-5 rounded-[28px] bg-white p-6 ring-1 ring-sand-200 sm:grid-cols-2 sm:p-8"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (canContinue && !submitting) submit();
                }}
              >
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm text-wine-800">Nombre completo</span>
                  <input className="field" autoComplete="name" required value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} placeholder="¿Cómo te llamas?" />
                </label>
                <label>
                  <span className="mb-2 block text-sm text-wine-800">Correo electrónico</span>
                  <input className="field" type="email" autoComplete="email" required value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} placeholder="tucorreo@ejemplo.com" />
                  <span className="mt-2 block text-xs text-ink-soft">Ahí te llegan la confirmación y los recordatorios de tu cita.</span>
                </label>
                <label>
                  <span className="mb-2 block text-sm text-wine-800">Celular / WhatsApp</span>
                  <input className="field" type="tel" autoComplete="tel" required value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} placeholder="300 000 0000" />
                </label>
                <label className="sm:col-span-2">
                  <span className="mb-2 block text-sm text-wine-800">
                    ¿Algo que debamos saber? <span className="text-ink-soft">(opcional)</span>
                  </span>
                  <textarea
                    className="field min-h-[96px] resize-y"
                    maxLength={200}
                    value={contact.notes}
                    onChange={(e) => setContact({ ...contact, notes: e.target.value })}
                    placeholder="Alergias, lesiones, embarazo, una celebración especial…"
                  />
                </label>
                {contact.notes.trim() && (
                  <label className="-mt-2 flex items-start gap-3 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-ink-soft sm:col-span-2">
                    <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-plum)]" checked={contact.healthConsent} onChange={(e) => setContact({ ...contact, healthConsent: e.target.checked })} />
                    <span>
                      Autorizo de forma expresa el tratamiento de la información de salud que incluyo en esta nota (dato sensible), solo para
                      adaptar mi servicio. Es opcional: si no la autorizas, la nota no se guardará.
                    </span>
                  </label>
                )}
                {/* Campo trampa para bots */}
                <input type="text" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" value={contact.website} onChange={(e) => setContact({ ...contact, website: e.target.value })} />
                <label className="flex items-start gap-3 text-sm text-ink-soft sm:col-span-2">
                  <input type="checkbox" className="mt-1 h-4 w-4 accent-[var(--color-plum)]" checked={contact.accept} onChange={(e) => setContact({ ...contact, accept: e.target.checked })} />
                  <span>
                    Acepto la{" "}
                    <Link href="/privacidad" target="_blank" className="text-plum underline decoration-mauve-400 underline-offset-2">
                      política de tratamiento de datos
                    </Link>{" "}
                    y los{" "}
                    <Link href="/terminos" target="_blank" className="text-plum underline decoration-mauve-400 underline-offset-2">
                      términos del servicio
                    </Link>
                    . {POLICIES.cancellation}
                  </span>
                </label>
                <Turnstile ref={captchaRef} action="reserva" onToken={setCaptcha} onState={(s) => setCaptchaBlocked(s === "bloqueada")} className="sm:col-span-2" />
                {captchaBlocked && !captcha && (
                  <p className="rounded-2xl bg-rose-100 px-5 py-4 text-sm text-wine-800 sm:col-span-2">
                    Tu navegador o tu red no dejó cargar la verificación de seguridad. Abre la página en otro navegador o{" "}
                    <a href={whatsappLink("Hola AMARA, no pude terminar mi reserva en la página. ¿Me ayudan?")} target="_blank" rel="noopener noreferrer" className="text-plum underline decoration-mauve-400 underline-offset-2">
                      pide ayuda por WhatsApp
                    </a>
                    .
                  </p>
                )}
                {error && <p className="rounded-2xl bg-rose-100 px-5 py-4 text-sm text-wine-800 sm:col-span-2">{error}</p>}
                <button type="submit" disabled={!canContinue || submitting} className="btn btn-primary sm:col-span-2">
                  {submitting ? "Reservando tu espacio…" : request ? "Enviar mi solicitud" : "Confirmar mi reserva"}
                </button>
              </form>
            </section>
          )}

          {/* Navegación */}
          {step < 3 && (
            <div className="mt-10 flex items-center justify-between gap-4">
              {step > 0 ? (
                <button type="button" onClick={() => goTo(stepFrom(step, -1))} className="btn btn-ghost">
                  <ArrowLeft className="h-4 w-4" /> Atrás
                </button>
              ) : (
                <button type="button" onClick={() => askAlma("¿Qué experiencia me recomiendas?")} className="text-sm text-plum underline decoration-mauve-400 underline-offset-4">
                  ¿Dudas? Pregúntale a Alma
                </button>
              )}
              <button type="button" disabled={!canContinue} onClick={() => goTo(stepFrom(step, 1))} className="btn btn-primary">
                Continuar <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
          {step === 3 && (
            <button type="button" onClick={() => goTo(2)} className="btn btn-ghost mt-8">
              <ArrowLeft className="h-4 w-4" /> Cambiar horario
            </button>
          )}
        </div>

        {/* Resumen / cotización */}
        <aside className="lg:col-span-4">
          <div className="sticky top-28 overflow-hidden rounded-[28px] bg-white shadow-[0_30px_70px_-45px_rgba(135,50,84,0.55)] ring-1 ring-sand-200">
            <div className="bg-gradient-to-br from-wine-900 to-wine-800 px-7 py-6 text-cream">
              <p className="text-[0.65rem] uppercase tracking-[0.3em] text-mauve-300">Tu cotización</p>
              <p className="mt-2 font-sans font-semibold text-4xl">{formatCOP(q.total)}</p>
              <p className="mt-1 text-sm text-rose-100/80">
                {q.lines.length ? `${formatDuration(q.durationMin)} · ${plan ? "primera sesión" : q.isPackage ? "paquete personalizado" : request ? "experiencia en pareja" : "experiencia individual"}` : "Elige tu experiencia"}
              </p>
            </div>
            <div className="px-7 py-6">
              {q.lines.length === 0 ? (
                <p className="text-sm text-ink-soft">Aquí verás el detalle de tu visita y el valor calculado con nuestros precios de lista.</p>
              ) : (
                <ul className="space-y-4">
                  {q.lines.map((l, i) => {
                    const pro = PROFESSIONALS.find((p) => p.id === prefs[l.serviceId]);
                    return (
                      <li key={l.serviceId} className="flex justify-between gap-4 text-sm">
                        <span>
                          <span className="block text-wine-800">{l.name}</span>
                          <span className="text-xs text-ink-soft">
                            {timeline ? `${formatTime12(timeline[i].start)} · ` : ""}
                            {l.durationMin} min{pro ? ` · ${pro.name}` : ""}
                          </span>
                        </span>
                        <span className="shrink-0 text-wine-800">{formatCOP(l.price)}</span>
                      </li>
                    );
                  })}
                </ul>
              )}
              {q.discount > 0 && (
                <p className="mt-4 flex justify-between border-t border-sand-200 pt-4 text-sm text-plum">
                  <span>Descuento paquete ({q.discountPercent}%)</span>
                  <span>-{formatCOP(q.discount)}</span>
                </p>
              )}
              {q.lines.length > 0 && (
                <p className="mt-4 flex justify-between border-t border-sand-200 pt-4 font-display text-xl text-wine-800">
                  <span>Total</span>
                  <span>{formatCOP(q.total)}</span>
                </p>
              )}
              {date && (
                <div className="mt-5 rounded-2xl bg-rose-50 px-4 py-3 text-sm text-wine-800">
                  <p>{formatLongDate(date)}</p>
                  {time && <p className="text-ink-soft">Inicio {formatTime12(time)}</p>}
                </div>
              )}
              {PACKAGE_DISCOUNTS.length === 0 && q.isPackage && (
                <p className="mt-4 text-xs text-ink-soft">Paquete cotizado con los precios de lista de cada servicio.</p>
              )}
              {plan && <p className="mt-4 text-sm leading-relaxed text-ink-soft">Incluye {planContents(plan)}. Reservas la primera y, ese día, programamos contigo las siguientes.</p>}
              {q.lines.length > 0 && (
                <button
                  type="button"
                  onClick={() => askAlma(`Tengo una pregunta sobre ${plan ? `el plan ${plan.name}` : q.lines.map((l) => l.name).join(" + ")}.`)}
                  className="mt-5 inline-flex items-center gap-2 text-sm text-plum underline decoration-mauve-400 underline-offset-4 hover:text-wine-800"
                >
                  <Sparkle className="h-4 w-4" /> Resolver una duda con Alma
                </button>
              )}
              <div className="mauve-rule my-5" />
              <ul className="space-y-2 text-xs text-ink-soft">
                <li className="flex gap-2">
                  <Check className="h-4 w-4 shrink-0 text-mauve-500" /> {request ? "Te confirmamos por correo" : "Confirmación inmediata en tu correo"}
                </li>
                <li className="flex gap-2">
                  <Check className="h-4 w-4 shrink-0 text-mauve-500" /> Cambios sin costo hasta {SCHEDULE.changeDeadlineHours} h antes
                </li>
                <li className="flex gap-2">
                  <User className="h-4 w-4 shrink-0 text-mauve-500" /> {plan ? "Pagas en el spa" : "Pagas el día de tu cita"}
                </li>
              </ul>
              <p className="mt-5 text-xs text-ink-soft">
                ¿Ya tienes una reserva?{" "}
                <Link href="/mis-reservas" className="text-plum underline decoration-mauve-400 underline-offset-2">
                  Gestiónala aquí
                </Link>
              </p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
