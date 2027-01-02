import { BUSINESS, PAYMENT, SCHEDULE, SITE_URL, whatsappLink } from "@/content/business";
import { careGuideFor } from "@/content/care";
import { getService } from "@/content/services";
import type { BookingView } from "./bookings";
import { googleCalendarUrl, icsContent } from "./calendar-links";
import { formatCOP } from "./pricing";
import { formatTime12 } from "./time";

/**
 * Correos de AMARA al cliente. Usan tablas y estilos en línea porque Gmail y
 * Outlook ignoran las hojas de estilo. Nunca incluyen las notas de salud.
 */
export type MailKind = "confirmacion" | "solicitud" | "cambio" | "cancelacion" | "dia-antes" | "dos-horas";
export type Mail = { subject: string; html: string; text: string; ics?: string };

const WINE = "#873254";
const PLUM = "#965b6b";
const INK = "#4a2632";
const SOFT = "#71404c";
const LINE = "#f2dfd9";
const SANS = "font-family:Poppins,'Helvetica Neue',Arial,sans-serif";
const SERIF = "font-family:Italiana,Georgia,'Times New Roman',serif";

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const link = (href: string, label: string) => `<a href="${esc(href)}" style="color:${WINE};text-decoration:underline">${esc(label)}</a>`;
const heading = (t: string) => `<h2 style="margin:0 0 12px;${SERIF};font-size:24px;line-height:1.25;font-weight:400;color:${WINE}">${esc(t)}</h2>`;
const para = (html: string, style = "") => `<p style="margin:0 0 12px;${SANS};font-size:15px;line-height:1.6;color:${SOFT};${style}">${html}</p>`;
const row = (html: string, style = "") => `<tr><td class="lado" style="padding:28px 40px 0;${style}">${html}</td></tr>`;

function button(href: string, label: string, solid = true) {
  const look = solid ? `background:${WINE};color:#fff9f3;border:1px solid ${WINE}` : `background:#ffffff;color:${WINE};border:1px solid #d3a5ae`;
  return `<a href="${esc(href)}" style="display:inline-block;margin:0 8px 10px 0;padding:14px 26px;border-radius:999px;${look};${SANS};font-size:15px;line-height:1.3;font-weight:500;text-decoration:none">${esc(label)}</a>`;
}

/** "Piel limpia: ven sin maquillaje" → la primera parte en negrita. */
function tip(t: string) {
  const i = t.indexOf(": ");
  return i > 0 && i < 60 ? `<strong style="font-weight:600;color:${WINE}">${esc(t.slice(0, i + 1))}</strong>${esc(t.slice(i + 1))}` : esc(t);
}

const COPY: Record<MailKind, { subject: string; title: string; lead: string }> = {
  confirmacion: { subject: "Tu cita está confirmada", title: "Tu cita está confirmada", lead: "Ya tenemos tu espacio reservado. Aquí está todo lo que necesitas antes de venir." },
  solicitud: { subject: "Recibimos tu solicitud", title: "Recibimos tu solicitud", lead: "Apartamos este horario para ustedes. Revisamos la disponibilidad del equipo y te confirmamos por correo; todavía no es una cita confirmada." },
  cambio: { subject: "Tu cita cambió de horario", title: "Tu cita cambió de horario", lead: "Estos son los nuevos datos de tu cita. Si la habías agregado a tu calendario, actualízala." },
  "dia-antes": { subject: "Mañana es tu cita", title: "Mañana es tu cita", lead: "Te esperamos mañana en AMARA Spa. Esto es lo que conviene tener en cuenta antes de venir." },
  "dos-horas": { subject: "Tu cita es hoy", title: "Tu cita es hoy", lead: "Ya casi es hora: te esperamos en AMARA Spa." },
  cancelacion: { subject: "Tu cita fue cancelada", title: "Tu cita fue cancelada", lead: "Esta cita ya no está en nuestra agenda. Si la habías agregado a tu calendario, puedes borrarla." },
};

export function bookingMail(kind: MailKind, b: BookingView, origin: string, reason?: string): Mail {
  const copy = COPY[kind];
  const active = kind !== "cancelacion";
  const firm = kind === "confirmacion" || kind === "cambio";
  const soon = kind === "dos-horas";
  const place = soon || kind === "dia-antes" ? "¿Aún no tienes la ubicación exacta? Responde este correo y te la enviamos" : BUSINESS.address;
  const payment = b.plan ? `Pagas en el spa. ${b.plan.terms}` : firm ? PAYMENT.depositText : kind !== "solicitud" ? "Pagas en el spa." : "Sin anticipo. Pagas el día de tu cita.";
  const planText = b.plan && `Es la primera sesión de tu plan ${b.plan.name}, que incluye ${b.plan.contents}. Ese día programamos contigo las siguientes.`;
  const first = b.name.split(" ")[0];
  const services = b.items.map((i) => getService(i.serviceId)).filter((s) => s !== undefined);
  const prep = [...new Set(services.flatMap((s) => s.preparation))];
  const guides = [...new Map(services.map(careGuideFor).filter((g) => g !== undefined).map((g) => [g.href, g])).values()];
  const manage = `${origin}/mis-reservas?codigo=${b.code}&t=${b.manageToken}`;
  const when = `${b.dateLabel}, de ${formatTime12(b.time)} a ${formatTime12(b.endTime)}`;
  const event = {
    title: `AMARA Spa · ${b.items.map((i) => getService(i.serviceId)?.shortName ?? i.name).join(" + ")}`,
    date: b.date,
    time: b.time,
    endTime: b.endTime,
    details: `Reserva ${b.codeDisplay}\n${b.items.map((i) => `${formatTime12(i.time)} ${i.name}`).join("\n")}\n\nModificar o cancelar: ${manage}`,
    uid: b.code,
  };
  const calendarUrl = googleCalendarUrl(event);
  const change = `Puedes modificarla o cancelarla sin costo hasta ${SCHEDULE.changeDeadlineHours} horas antes. También puedes entrar a ${origin}/mis-reservas con tu código y este correo.`;
  const late = "Si falta menos tiempo, escríbenos por WhatsApp";
  const health =
    "Nuestros servicios son estéticos y de bienestar: no reemplazan la valoración ni el tratamiento de un profesional de la salud, y los resultados varían en cada persona. Si estás en embarazo, tienes una condición médica o tomas medicamentos, cuéntanos antes de tu cita. Los datos de salud son sensibles: entregarlos es opcional y solo los usamos, con tu autorización, para adaptar tu sesión.";
  const data = `AMARA Spa trata tu nombre, correo, celular y los datos de tu reserva para gestionar tu cita, según la Ley 1581 de 2012. Puedes conocer, actualizar, corregir o pedir que eliminemos tus datos escribiendo a ${BUSINESS.email}.`;
  const whatsapp = whatsappLink(`Hola AMARA, te escribo por mi reserva ${b.codeDisplay}.`);

  const sessions = b.items
    .map((i, n) => {
      const s = getService(i.serviceId);
      const price = b.quote.lines.find((l) => l.serviceId === i.serviceId)?.price;
      return `<tr><td style="padding:14px 0;${n ? `border-top:1px solid ${LINE};` : ""}${SANS};font-size:15px;line-height:1.5;color:${SOFT}"><span style="${SERIF};font-size:20px;color:${WINE}">${esc(i.name)}</span><br>${formatTime12(i.time)}${s ? ` · ${s.durationMin} min` : ""} · Con ${esc(i.professionals.join(" y "))}</td><td align="right" valign="top" style="padding:16px 0 14px 12px;${n ? `border-top:1px solid ${LINE};` : ""}${SANS};font-size:15px;color:${INK};white-space:nowrap">${price === undefined ? "" : formatCOP(price)}</td></tr>`;
    })
    .join("");
  const discount = b.quote.discount
    ? `<tr><td style="padding:10px 0;border-top:1px solid ${LINE};${SANS};font-size:15px;color:${SOFT}">Descuento de paquete</td><td align="right" style="padding:10px 0;border-top:1px solid ${LINE};${SANS};font-size:15px;color:${INK}">-${formatCOP(b.quote.discount)}</td></tr>`
    : "";

  const body = [
    row(
      `<h1 style="margin:0 0 14px;${SERIF};font-size:34px;line-height:1.15;font-weight:400;color:${WINE}">${esc(copy.title)}</h1>${para(`Hola, ${esc(first)}. ${esc(copy.lead)}`, "font-size:16px")}${reason ? para(`<strong style="font-weight:600;color:${WINE}">Motivo:</strong> ${esc(reason)}`) : ""}`,
      "padding-top:36px;",
    ),
    row(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff5f0;border-radius:20px"><tr><td style="padding:22px 24px"><p style="margin:0;${SERIF};font-size:23px;line-height:1.3;color:${WINE}">${esc(b.dateLabel)}</p><p style="margin:4px 0 0;${SANS};font-size:16px;line-height:1.5;color:${INK}">${formatTime12(b.time)} a ${formatTime12(b.endTime)}</p>${active ? `<p style="margin:10px 0 0;${SANS};font-size:14px;line-height:1.5;color:${SOFT}">${esc(place)}.</p>` : ""}<p style="margin:16px 0 0;padding-top:16px;border-top:1px solid #f0c9c4;${SANS};font-size:14px;color:${SOFT}">Código de reserva<br><strong style="font-size:24px;letter-spacing:2px;color:${WINE}">${b.codeDisplay}</strong></p></td></tr></table>`,
      "padding-top:12px;",
    ),
    row(
      `${heading(active ? "Tu sesión" : "La sesión cancelada")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${sessions}${active ? `${discount}<tr><td style="padding:14px 0 0;border-top:1px solid #d3a5ae;${SANS};font-size:16px;font-weight:600;color:${INK}">Total</td><td align="right" style="padding:14px 0 0;border-top:1px solid #d3a5ae;${SANS};font-size:20px;font-weight:600;color:${WINE};white-space:nowrap">${formatCOP(b.quote.total)}</td></tr>` : ""}</table>${active && planText ? para(esc(planText), "margin-top:12px;font-size:14px") : ""}${active ? para(esc(payment), "margin-top:12px;font-size:14px") : ""}`,
    ),
  ];
  if (soon) {
    body.push(row(`${heading("¿Tienes un imprevisto?")}${para(`${link(whatsapp, "Escríbenos por WhatsApp")} y te ayudamos.`, "font-size:14px")}`));
  } else if (active) {
    if (firm) body.push(row(`${heading("Agrégala a tu calendario")}${button(calendarUrl, "Agregar a Google Calendar")}${para("¿Usas iPhone u Outlook? Abre el archivo adjunto <strong>reserva-amara.ics</strong>.", "font-size:14px")}`));
    body.push(
      row(
        `${heading("Antes de tu cita")}<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${prep.map((p) => `<tr><td width="20" valign="top" style="padding:0 0 10px;${SANS};font-size:15px;line-height:1.6;color:${PLUM}">•</td><td style="padding:0 0 10px;${SANS};font-size:15px;line-height:1.6;color:${SOFT}">${tip(p)}</td></tr>`).join("")}</table>${para([...guides.map((g) => link(`${origin}${g.href}`, g.label)), ...services.map((s) => link(`${origin}/servicios/${s.slug}`, `Cuándo no se recomienda: ${s.shortName}`))].join("<br>"), "font-size:14px;line-height:1.9")}`,
      ),
      row(`${heading("¿Necesitas cambiarla?")}${button(manage, "Modificar o cancelar mi cita")}${para(`${esc(change).replace(`${origin}/mis-reservas`, link(`${origin}/mis-reservas`, "Mis reservas"))} ${link(whatsapp, late)}.`, "font-size:14px")}`),
    );
  } else {
    body.push(row(`${button(`${origin}/reservar`, "Elegir otro horario")}`));
  }
  body.push(
    row(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding-top:22px;border-top:1px solid ${LINE}"><p style="margin:0 0 12px;${SANS};font-size:13px;line-height:1.6;color:${SOFT}"><strong style="font-weight:600">Tu salud.</strong> ${esc(health)}</p><p style="margin:0;${SANS};font-size:13px;line-height:1.6;color:${SOFT}"><strong style="font-weight:600">Tus datos personales.</strong> ${esc(data)} ${link(`${origin}/privacidad`, "Política de datos")} · ${link(`${origin}/terminos`, "Términos")}</p></td></tr></table>`,
      "padding-bottom:36px;",
    ),
  );

  const html = `<!doctype html>
<html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(copy.title)}</title>
<style>@media (max-width:480px){.lado{padding-left:22px!important;padding-right:22px!important}.marco{padding:0!important}}</style></head>
<body style="margin:0;padding:0;background:#fff9f3">
<div style="display:none;max-height:0;overflow:hidden">${esc(when)}. Código ${b.codeDisplay}.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fff9f3"><tr><td align="center" class="marco" style="padding:28px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:1px solid ${LINE};border-radius:28px;overflow:hidden">
<tr><td align="center" style="padding:26px 20px;background:#fff0ea"><a href="${esc(origin)}"><img src="${esc(origin)}/images/correo-logo.png" width="170" height="90" alt="AMARA Spa" style="display:block;border:0;${SERIF};font-size:30px;color:${WINE}"></a></td></tr>
${body.join("\n")}
<tr><td align="center" style="padding:24px 24px 26px;background:${WINE};${SANS};font-size:14px;line-height:1.7;color:#fff0ea"><strong style="font-weight:600">AMARA Spa</strong> · ${esc(BUSINESS.city)}<br><a href="mailto:${BUSINESS.email}" style="color:#fff0ea">${BUSINESS.email}</a></td></tr>
</table></td></tr></table></body></html>`;

  const text = [
    copy.title,
    `Hola, ${first}. ${copy.lead}`,
    reason && `Motivo: ${reason}`,
    `${when}\n${active ? `${place}\n` : ""}Código de reserva: ${b.codeDisplay}`,
    b.items.map((i) => `- ${formatTime12(i.time)}: ${i.name}, con ${i.professionals.join(" y ")}`).join("\n"),
    active && `Total: ${formatCOP(b.quote.total)}. ${payment}`,
    active && planText,
    firm && `Agregar a Google Calendar: ${calendarUrl}`,
    active && !soon && `Antes de tu cita:\n${prep.map((p) => `- ${p}`).join("\n")}`,
    soon ? `¿Tienes un imprevisto? Escríbenos por WhatsApp: ${BUSINESS.phoneDisplay}.` : active ? `Modificar o cancelar: ${manage}\n${change} ${late}: ${BUSINESS.phoneDisplay}.` : `Elegir otro horario: ${origin}/reservar`,
    `Tu salud. ${health}`,
    `Tus datos personales. ${data} ${origin}/privacidad`,
    `AMARA Spa · ${BUSINESS.city} · ${BUSINESS.email}`,
  ]
    .filter(Boolean)
    .join("\n\n");

  return { subject: `${copy.subject}: ${b.dateLabel.toLowerCase()}, ${formatTime12(b.time)}`, html, text, ics: firm ? icsContent(event) : undefined };
}

export type SpaNotice = { title: string; name: string; phone: string; email: string; services: string; when: string; before?: string; total?: string; code: string; pending: boolean; hasNotes: boolean };

/** Aviso interno de una reserva, cambio o cancelación. Las notas de salud solo se ven en el panel. */
export function spaMail(n: SpaNotice): Mail {
  const panel = `${SITE_URL}/panel`;
  const rows = [
    ["Cita", n.when],
    ["Antes era", n.before],
    ["Servicio", n.services],
    ["Valor", n.total],
    ["Cliente", n.name],
    ["Celular", n.phone],
    ["Correo", n.email],
    ["Código", n.code],
    ["Notas", n.hasNotes ? "Dejó notas de salud. Míralas en el panel." : undefined],
  ].filter((r): r is [string, string] => !!r[1]);
  const action = n.pending ? "Es una solicitud: confírmala en el panel para que la persona reciba su confirmación." : "Para moverla o cancelarla, usa el panel: la persona recibe el aviso.";
  const html = `<!doctype html>
<html lang="es-CO"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(n.title)}</title></head>
<body style="margin:0;padding:24px 12px;background:#fff9f3"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid ${LINE};border-radius:24px"><tr><td style="padding:28px 24px">
<h1 style="margin:0 0 16px;${SERIF};font-size:28px;line-height:1.2;font-weight:400;color:${WINE}">${esc(n.title)}</h1>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows.map(([k, v]) => `<tr><td width="90" valign="top" style="padding:8px 12px 8px 0;${SANS};font-size:14px;line-height:1.5;color:${SOFT}">${k}</td><td style="padding:8px 0;${SANS};font-size:16px;line-height:1.5;color:${INK}">${esc(v)}</td></tr>`).join("")}</table>
${para(esc(action), "margin:16px 0")}${button(panel, "Abrir el panel")}${para("Si respondes este correo, le escribes directamente a la persona.", "margin:8px 0 0;font-size:14px")}
</td></tr></table></body></html>`;
  const text = [n.title, rows.map(([k, v]) => `${k}: ${v}`).join("\n"), action, `Panel: ${panel}`, "Si respondes este correo, le escribes directamente a la persona."].join("\n\n");
  return { subject: `${n.title}: ${n.name}, ${n.when}`, html, text };
}
