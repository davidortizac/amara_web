"use client";

import Link from "next/link";
import { SOCIAL } from "@/content/business";
import { getService } from "@/content/services";
import type { BookingView } from "@/lib/bookings";
import { downloadIcs, googleCalendarUrl } from "@/lib/calendar-links";
import { formatCOP } from "@/lib/pricing";
import { formatTime12 } from "@/lib/time";
import { Petals } from "../Petals";
import { Calendar, Check, Download, GemHeart, SOCIAL_ICONS } from "../icons";

export function BookingConfirmation({ booking, title = "¡Tu experiencia está reservada!" }: { booking: BookingView; title?: string }) {
  const event = {
    title: `AMARA · ${booking.items.map((i) => getService(i.serviceId)?.shortName ?? i.name).join(" + ")}`,
    date: booking.date,
    time: booking.time,
    endTime: booking.endTime,
    details: `Reserva ${booking.codeDisplay}\n${booking.items.map((i) => `${formatTime12(i.time)} ${i.name}`).join("\n")}`,
    uid: booking.code,
  };
  const prep = [...new Set(booking.items.flatMap((i) => getService(i.serviceId)?.preparation ?? []))].slice(0, 4);
  const manageHref = `/mis-reservas?codigo=${booking.code}&t=${booking.manageToken}`;

  return (
    <div className="mx-auto max-w-3xl">
      <div className="relative overflow-hidden rounded-[36px] bg-white shadow-[0_40px_100px_-50px_rgba(135,50,84,0.6)] ring-1 ring-sand-200">
        <div className="bg-blush relative overflow-hidden px-6 py-12 text-center sm:px-12">
          <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
          <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
          <div className="relative">
            <span className="mx-auto inline-flex h-20 w-20 animate-fade-up items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-mauve-400/50">
              <GemHeart className="h-11 w-11 text-mauve-500" strokeWidth={2.2} />
            </span>
            <h2 className="mt-7 text-4xl leading-tight md:text-5xl">{booking.pending ? "Recibimos tu solicitud" : title}</h2>
            <p className="mx-auto mt-4 max-w-md text-ink-soft">
              Gracias, {booking.name.split(" ")[0]}.{" "}
              {booking.pending ? "Apartamos este horario y te confirmaremos la cita en" : "Te enviamos la confirmación a"}{" "}
              <strong className="font-medium text-wine-800">{booking.email}</strong>.{!booking.pending && " Te esperamos con todo listo para ti."}
            </p>
            <div className="mx-auto mt-8 inline-flex flex-col items-center rounded-2xl border border-dashed border-mauve-500/60 bg-white/70 px-8 py-4">
              <span className="text-[0.65rem] uppercase tracking-[0.3em] text-ink-soft">Código de reserva</span>
              <span className="mt-1 font-display text-4xl tracking-[0.12em] text-wine-800">{booking.codeDisplay}</span>
            </div>
          </div>
        </div>

        <div className="space-y-8 px-6 py-10 sm:px-12">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="eyebrow">Cuándo</p>
              <p className="mt-2 font-display text-2xl text-wine-800">{booking.dateLabel}</p>
              <p className="text-ink-soft">
                {formatTime12(booking.time)} – {formatTime12(booking.endTime)}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="eyebrow">Inversión</p>
              <p className="mt-2 font-sans font-semibold text-3xl text-wine-800">{formatCOP(booking.quote.total)}</p>
              <p className="text-xs text-ink-soft">{booking.plan ? "Valor total del plan" : "Pagas el día de tu cita"}</p>
            </div>
          </div>

          {booking.plan && (
            <p className="rounded-2xl bg-rose-50 px-5 py-4 text-sm leading-relaxed text-wine-800">
              Es la primera sesión de tu plan <strong className="font-medium">{booking.plan.name}</strong>, que incluye {booking.plan.contents}. Ese día programamos contigo las siguientes. {booking.plan.terms}
            </p>
          )}

          <ul className="divide-y divide-sand-200 rounded-3xl bg-rose-50/60 px-6">
            {booking.items.map((i) => (
              <li key={i.serviceId} className="flex flex-col gap-1 py-4 sm:flex-row sm:items-center sm:justify-between">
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

          {!booking.pending && <div className="grid gap-3 sm:grid-cols-2">
            <a href={googleCalendarUrl(event)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost !px-4 !text-[0.7rem]">
              <Calendar className="h-4 w-4" /> Google Calendar
            </a>
            <button type="button" onClick={() => downloadIcs(event)} className="btn btn-ghost !px-4 !text-[0.7rem]">
              <Download className="h-4 w-4" /> Outlook / iCal
            </button>
          </div>}

          {prep.length > 0 && (
            <div>
              <p className="eyebrow">Para tu preparación</p>
              <ul className="mt-4 space-y-2.5">
                {prep.map((p) => (
                  <li key={p} className="flex gap-3 text-ink-soft">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-mauve-500" /> {p}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="mauve-rule" />
          <div className="flex flex-col items-center justify-between gap-6 sm:flex-row">
            <Link href={manageHref} className="text-sm text-plum underline decoration-mauve-400 underline-offset-4">
              Reprogramar o cancelar mi reserva
            </Link>
            <div className="flex items-center gap-3">
              <span className="text-xs uppercase tracking-[0.2em] text-ink-soft">Síguenos</span>
              {SOCIAL.map((s) => {
                const Icon = SOCIAL_ICONS[s.id];
                return (
                  <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-mauve-400/50 text-plum hover:bg-rose-50">
                    <Icon className="h-4 w-4" />
                  </a>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
