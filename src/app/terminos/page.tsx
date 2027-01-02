import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/LegalPage";
import { BUSINESS, HOURS_TEXT, LEGAL, PAYMENT, POLICIES, SCHEDULE } from "@/content/business";
import { PLAN_HOW_TO, PLAN_TERMS } from "@/content/plans";

export const metadata: Metadata = {
  title: "Términos del servicio",
  alternates: { canonical: "/terminos" },
  description: "Condiciones de reserva, pago, cancelación y uso del sitio de AMARA Spa.",
};

export default function TerminosPage() {
  return (
    <LegalPage eyebrow="Condiciones" title="Términos del servicio" updated={LEGAL.lastUpdated}>
      <p>
        Al reservar o usar este sitio aceptas las siguientes condiciones. Las prestamos {LEGAL.companyName} ({LEGAL.taxId}),
        bajo la marca {BUSINESS.name}.
      </p>

      <h2>1. Reservas</h2>
      <ul>
        <li>Atendemos en este horario: {HOURS_TEXT}. No atendemos festivos.</li>
        <li>La reserva se confirma al completar el formulario y recibir el código de reserva y la confirmación en tu correo.</li>
        <li>Los horarios dependen de la disponibilidad real de nuestro equipo en el momento de reservar.</li>
      </ul>

      <h2>2. Precios y pagos</h2>
      <ul>
        <li>Los precios se expresan en pesos colombianos (COP), son por sesión y corresponden a los publicados al momento de reservar.</li>
        <li>Los paquetes armados en el sitio se cotizan con los precios de lista de cada servicio, salvo que se indique un descuento.</li>
        {PAYMENT.methods.map((m) => (
          <li key={m.id}>
            {m.label}: {m.detail}
          </li>
        ))}
        <li>{PAYMENT.depositText}</li>
        <li>Planes de varias sesiones: {PLAN_HOW_TO}</li>
        <li>Planes de moldeo corporal: {PLAN_TERMS.corporal}</li>
        <li>{PAYMENT.invoiceText}</li>
      </ul>

      <h2>3. Cambios y cancelaciones</h2>
      <ul>
        <li>{POLICIES.cancellation}</li>
        <li>
          Los cambios en línea se permiten hasta {SCHEDULE.changeDeadlineHours} horas antes desde{" "}
          <Link href="/mis-reservas" className="text-plum underline">Mis reservas</Link>.
        </li>
        <li>{POLICIES.lateArrival}</li>
        <li>Nos reservamos el derecho de reprogramar una cita por causas de fuerza mayor, informándote con la mayor anticipación posible.</li>
      </ul>

      <h2>4. Salud y bienestar</h2>
      <ul>
        <li>{POLICIES.health}</li>
        <li>Revisa en cada servicio las indicaciones de preparación y los casos en que no se recomienda. Podemos adaptar o reprogramar la sesión por tu seguridad.</li>
        <li>Los tratamientos con microagujas o aparatología requieren una valoración previa. Los resultados varían en cada persona.</li>
        <li>{POLICIES.minimumAge}</li>
      </ul>

      <h2>5. Asistente virtual</h2>
      <p>
        El asistente del sitio usa inteligencia artificial. Sus respuestas son orientativas, pueden contener errores y no
        constituyen consejo médico. Las citas solo se confirman al completar el formulario de reserva. Ante cualquier duda,
        prevalece la información de nuestro equipo.
      </p>

      <h2>6. Uso del sitio</h2>
      <p>
        No está permitido usar el sitio para reservas falsas, intentos de acceso no autorizado ni envíos automatizados.
        Los textos, imágenes y la marca {BUSINESS.name} pertenecen a sus titulares y no pueden reproducirse sin autorización.
      </p>

      <h2>7. Datos personales</h2>
      <p>
        Tratamos tus datos según nuestra{" "}
        <Link href="/privacidad" className="text-plum underline">política de tratamiento de datos personales</Link>.
      </p>

      <h2>8. Ley aplicable y contacto</h2>
      <p>
        Estos términos se rigen por las leyes de la República de Colombia. Para cualquier inquietud escríbenos al WhatsApp{" "}
        <strong>{BUSINESS.phoneDisplay}</strong> o al correo <a href={`mailto:${BUSINESS.email}`}>{BUSINESS.email}</a>.
      </p>
    </LegalPage>
  );
}
