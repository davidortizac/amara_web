import type { Metadata } from "next";
import { Suspense } from "react";
import { ManageBooking } from "@/components/booking/ManageBooking";
import { Petals } from "@/components/Petals";

export const metadata: Metadata = {
  title: "Mis reservas",
  description: "Consulta, reprograma o cancela tu reserva en AMARA Spa.",
  robots: { index: false },
};

export default function MisReservasPage() {
  return (
    <>
      <section className="bg-blush relative overflow-hidden pb-14 pt-36 md:pt-40">
        <Petals className="-right-24 -top-10 h-[420px] w-[420px] text-rose-200/45" />
        <Petals className="-bottom-44 -left-36 h-[420px] w-[420px] text-rose-200/45" />
        <div className="relative mx-auto max-w-3xl px-5 text-center">
          <p className="eyebrow animate-fade-up">Gestiona tu cita</p>
          <h1 className="mt-4 animate-fade-up text-5xl leading-[1.02] [animation-delay:120ms] md:text-6xl">
            Mis <span className="text-plum">reservas</span>
          </h1>
          <p className="mx-auto mt-5 max-w-xl animate-fade-up text-lg text-ink-soft [animation-delay:240ms]">
            Consulta los detalles de tu experiencia, cámbiala de horario o cancélala con total tranquilidad.
          </p>
        </div>
      </section>
      <div className="mx-auto max-w-5xl px-5 py-14 md:px-8">
        <Suspense fallback={<div className="h-72 animate-pulse rounded-[28px] bg-rose-50" />}>
          <ManageBooking />
        </Suspense>
      </div>
    </>
  );
}
