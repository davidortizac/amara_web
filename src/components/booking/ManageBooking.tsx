"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { BUSINESS, POLICIES, SCHEDULE, whatsappLink } from "@/content/business";
import type { BookingView } from "@/lib/bookings";
import { formatCOP } from "@/lib/pricing";
import { formatLongDate, formatTime12 } from "@/lib/time";
import { AskAlmaButton } from "../AskAlma";
import { Calendar, Close, GemHeart, Mail } from "../icons";
import { BookingConfirmation } from "./BookingConfirmation";
import { DateTimePicker } from "./DateTimePicker";

type Auth = { code: string; email?: string; token?: string };

async function post<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) throw new Error(data.error ?? "Algo salió mal. Intenta de nuevo.");
  return data;
}

export function ManageBooking() {
  const params = useSearchParams();
  const linkCode = params.get("codigo");
  const linkToken = params.get("t");
  const [auth, setAuth] = useState<Auth | null>(null);
  const [form, setForm] = useState({ code: linkCode ?? "", email: "" });
  const [booking, setBooking] = useState<BookingView | null>(null);
  const [mode, setMode] = useState<"view" | "reschedule" | "cancel" | "cancelled" | "rescheduled">("view");
  const [date, setDate] = useState<string | null>(null);
  const [time, setTime] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(linkCode && linkToken));
  const [error, setError] = useState<string | null>(null);

  const lookup = useCallback(async (a: Auth) => {
    setLoading(true);
    setError(null);
    try {
      const { booking } = await post<{ booking: BookingView }>("/api/bookings/lookup", a);
      setBooking(booking);
      setAuth(a);
      setMode("view");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Enlace de gestión (desde el correo o la confirmación): se abre la reserva directamente.
  useEffect(() => {
    if (!linkCode || !linkToken) return;
    const a = { code: linkCode, token: linkToken };
    let active = true;
    post<{ booking: BookingView }>("/api/bookings/lookup", a)
      .then(({ booking }) => {
        if (!active) return;
        setBooking(booking);
        setAuth(a);
        setMode("view");
      })
      .catch((e: Error) => active && setError(e.message))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [linkCode, linkToken]);

  const onDateTime = useCallback((d: string | null, t: string | null) => {
    setDate(d);
    setTime(t);
  }, []);

  async function cancel() {
    if (!auth) return;
    setLoading(true);
    setError(null);
    try {
      await post("/api/bookings/cancel", auth);
      setMode("cancelled");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function reschedule() {
    if (!auth || !date || !time) return;
    setLoading(true);
    setError(null);
    try {
      const { booking } = await post<{ booking: BookingView }>("/api/bookings/reschedule", { ...auth, date, time });
      setBooking(booking);
      setMode("rescheduled");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }

  if (mode === "rescheduled" && booking) return <BookingConfirmation booking={booking} title="¡Listo! Tu cita tiene nuevo horario" />;

  if (mode === "cancelled") {
    return (
      <div className="mx-auto max-w-xl rounded-[32px] bg-white p-10 text-center ring-1 ring-sand-200">
        <GemHeart className="mx-auto h-12 w-12 text-mauve-500" strokeWidth={2} />
        <h2 className="mt-6 text-4xl">Tu reserva fue cancelada</h2>
        <p className="mt-4 text-ink-soft">Te enviamos la confirmación a tu correo. Esperamos consentirte muy pronto.</p>
        <Link href="/reservar" className="btn btn-primary mt-8">Reservar otra fecha</Link>
      </div>
    );
  }

  if (!booking) {
    return (
      <div className="mx-auto grid max-w-4xl gap-8 md:grid-cols-5">
        <form
          className="rounded-[28px] bg-white p-8 ring-1 ring-sand-200 md:col-span-3"
          onSubmit={(e) => {
            e.preventDefault();
            lookup({ code: form.code, email: form.email });
          }}
        >
          <h2 className="text-3xl">Encuentra tu reserva</h2>
          <p className="mt-2 text-sm text-ink-soft">Usa el código que recibiste al reservar y el correo con el que agendaste.</p>
          <label className="mt-6 block">
            <span className="mb-2 block text-sm text-wine-800">Código de reserva</span>
            <input className="field font-display text-xl uppercase tracking-[0.15em]" required value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="XXXX-XXXX" />
          </label>
          <label className="mt-4 block">
            <span className="mb-2 block text-sm text-wine-800">Correo electrónico</span>
            <input className="field" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="tucorreo@ejemplo.com" />
          </label>
          {error && <p className="mt-4 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-wine-800">{error}</p>}
          <button type="submit" disabled={loading} className="btn btn-primary mt-6 w-full">
            {loading ? "Buscando…" : "Ver mi reserva"}
          </button>
        </form>
        <div className="space-y-4 md:col-span-2">
          <div className="rounded-[28px] bg-rose-50 p-7 ring-1 ring-rose-200">
            <p className="font-display text-xl text-wine-800">¿No encuentras tu código?</p>
            <p className="mt-2 text-sm text-ink-soft">Está en el correo que te enviamos al reservar. Revisa también la carpeta de spam.</p>
            <a href={`mailto:${BUSINESS.email}?subject=${encodeURIComponent("No encuentro mi código de reserva")}`} className="btn btn-ghost mt-5 w-full !text-[0.7rem]">
              <Mail className="h-4 w-4" /> Pedirlo por correo
            </a>
          </div>
          <div className="rounded-[28px] bg-white p-7 ring-1 ring-sand-200">
            <p className="text-sm text-ink-soft">{POLICIES.cancellation}</p>
          </div>
        </div>
      </div>
    );
  }

  const items = booking.items.map((i) => ({ serviceId: i.serviceId, professionalId: i.preferredId ?? null }));

  return (
    <div className="space-y-8">
      <div className="overflow-hidden rounded-[32px] bg-white shadow-[0_30px_70px_-45px_rgba(135,50,84,0.55)] ring-1 ring-sand-200">
        <div className="flex flex-col gap-4 bg-gradient-to-br from-wine-900 to-wine-800 px-8 py-7 text-cream sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[0.65rem] uppercase tracking-[0.3em] text-mauve-300">{booking.pending ? "Solicitud por confirmar" : "Reserva"} {booking.codeDisplay}</p>
            <p className="mt-2 font-display text-3xl">{booking.dateLabel}</p>
            <p className="text-rose-100/85">
              {formatTime12(booking.time)} – {formatTime12(booking.endTime)}
            </p>
          </div>
          <p className="font-sans font-semibold text-3xl text-mauve-300">{formatCOP(booking.quote.total)}</p>
        </div>
        <ul className="divide-y divide-sand-200 px-8">
          {booking.items.map((i) => (
            <li key={i.serviceId} className="flex flex-col gap-1 py-5 sm:flex-row sm:items-center sm:justify-between">
              <span>
                <span className="block font-display text-xl text-wine-800">{i.name}</span>
                <span className="text-sm text-ink-soft">Con {i.professionals.join(" y ")}</span>
              </span>
              <span className="text-sm text-wine-700">
                {formatTime12(i.time)} – {formatTime12(i.endTime)}
              </span>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-3 border-t border-sand-200 px-8 py-6">
          {booking.canModify ? (
            <>
              <button type="button" onClick={() => { setMode("reschedule"); setDate(null); setTime(null); setError(null); }} className="btn btn-primary">
                <Calendar className="h-4 w-4" /> Reprogramar
              </button>
              <button type="button" onClick={() => { setMode("cancel"); setError(null); }} className="btn btn-ghost">
                <Close className="h-4 w-4" /> Cancelar reserva
              </button>
            </>
          ) : (
            <p className="text-sm text-ink-soft">
              Faltan menos de {SCHEDULE.changeDeadlineHours} horas para tu cita. Para cambios,{" "}
              <a className="text-plum underline" href={whatsappLink(`Hola AMARA, necesito ayuda con mi reserva ${booking.codeDisplay}.`)} target="_blank" rel="noopener noreferrer">
                escríbenos por WhatsApp
              </a>
              .
            </p>
          )}
          <AskAlmaButton className="btn btn-ghost" question={`Tengo una pregunta sobre mi reserva ${booking.codeDisplay}.`} />
        </div>
      </div>

      {mode === "cancel" && (
        <div className="rounded-[28px] bg-rose-50 p-8 ring-1 ring-rose-200">
          <h3 className="text-3xl">¿Seguro que deseas cancelar?</h3>
          <p className="mt-2 text-ink-soft">Liberaremos tu espacio y te enviaremos la confirmación de cancelación a tu correo.</p>
          {error && <p className="mt-4 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-wine-800">{error}</p>}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" onClick={cancel} disabled={loading} className="btn btn-primary">
              {loading ? "Cancelando…" : "Sí, cancelar"}
            </button>
            <button type="button" onClick={() => setMode("view")} className="btn btn-ghost">
              Mantener mi reserva
            </button>
          </div>
        </div>
      )}

      {mode === "reschedule" && auth && (
        <div className="animate-fade-up">
          <h3 className="text-3xl">Elige tu nuevo horario</h3>
          <p className="mt-2 text-ink-soft">Mantendremos tus servicios y preferencias. Solo cambia el momento.</p>
          <div className="mt-6">
            <DateTimePicker items={items} date={date} time={time} onChange={onDateTime} exclude={{ code: auth.code, email: auth.email, token: auth.token }} />
          </div>
          {error && <p className="mt-4 rounded-2xl bg-rose-100 px-4 py-3 text-sm text-wine-800">{error}</p>}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button type="button" onClick={reschedule} disabled={!date || !time || loading} className="btn btn-primary">
              {loading ? "Guardando…" : date && time ? `Confirmar ${formatLongDate(date).split(",")[0]} ${formatTime12(time)}` : "Confirmar nuevo horario"}
            </button>
            <button type="button" onClick={() => setMode("view")} className="btn btn-ghost">
              Volver
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
