import type { Metadata } from "next";
import { Suspense } from "react";
import { BookingWizard } from "@/components/booking/BookingWizard";
import { Petals } from "@/components/Petals";

export const metadata: Metadata = {
  title: "Reservar cita en línea",
  alternates: { canonical: "/reservar" },
  description: "Reserva en línea tu experiencia AMARA: elige servicios, profesional, fecha y hora. Confirmación inmediata.",
};

export default function ReservarPage() {
  return (
    <>
      <section className="bg-blush relative overflow-hidden pb-14 pt-36 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto max-w-3xl px-5 text-center">
          <p className="eyebrow animate-fade-up">Reserva en línea</p>
          <h1 className="mt-4 animate-fade-up text-5xl leading-[1.02] [animation-delay:120ms] md:text-6xl">
            Tu momento <span className="text-plum">empieza aquí</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl animate-fade-up text-lg text-ink-soft [animation-delay:240ms]">
            Diseña tu visita en pocos pasos. Verás la disponibilidad real y tu cotización en todo momento.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-7xl px-5 py-14 md:px-8">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-[28px] bg-rose-50" />}>
          <BookingWizard />
        </Suspense>
      </div>
    </>
  );
}
