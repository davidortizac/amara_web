/**
 * Genera docs/procesos.md desde src/content, para que la documentación, la web
 * y Alma compartan una sola fuente. Uso: npm run docs:procesos
 */
import { writeFileSync } from "node:fs";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `export * from "@/content/services"; export * from "@/content/plans"; export * from "@/content/care"; export * from "@/content/business"; export * from "@/content/professionals"; export { formatCOP } from "@/lib/pricing";`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: "esm",
  platform: "node",
  tsconfig: "tsconfig.json",
});
const c = await import(`data:text/javascript;base64,${Buffer.from(outputFiles[0].contents).toString("base64")}`);

const cop = (n) => c.formatCOP(n).replace(/\s/g, "");
const list = (items) => items.map((i) => `- ${i}`).join("\n");
const steps = (items) => items.map((i, n) => `${n + 1}. ${i}`).join("\n");
const min = (s) => `${s.durationMin} min${s.durationEstimated ? " \\*" : ""}`;

const services = c.CATEGORY_ORDER.map((cat) => {
  const items = c.SERVICES.filter((s) => s.category === cat);
  return `## ${c.CATEGORY_LABELS[cat]}\n\n${c.CATEGORY_INTROS[cat] ? `${c.CATEGORY_INTROS[cat]}\n\n` : ""}${items
    .map((s) => {
      const team = c.professionalsFor(s.skill).map((p) => p.name).join(", ");
      return `### ${s.name}

${s.description}

| Precio | Duración | Personas | Profesionales | Antelación mínima |
| --- | --- | --- | --- | --- |
| ${cop(s.price)} ${s.guests === 2 ? "por pareja" : "por persona"} | ${min(s)} | ${s.guests} | ${c.instantBooking(s) ? `${s.professionalsRequired} (${team})` : `${team} · por solicitud`} | ${s.minNoticeHours ?? c.SCHEDULE.minNoticeHours} h |
${s.note ? `\n> **Importante:** ${s.note}\n` : ""}
**Desarrollo de la sesión**

${steps(s.includes)}

**Preparación**

${list(s.preparation)}

**Cuidados posteriores${s.aftercareWindow ? ` (${s.aftercareWindow})` : ""}**

${list(s.aftercare)}
${s.expect ? `
**Qué esperar**

${list(s.expect)}
` : ""}
**No recomendado, o requiere consulta previa**

${list(s.contraindications)}`;
    })
    .join("\n\n")}`;
}).join("\n\n");

const plans = Object.entries(c.PLAN_LABELS)
  .map(
    ([cat, label]) => `### ${label}

${c.PLAN_TERMS[cat]}

| Plan | Incluye | Precio | A precio de lista | Ahorro |
| --- | --- | --- | --- | --- |
${c.PLANS.filter((p) => p.category === cat)
  .map((p) => `| ${p.name} | ${c.planContents(p)} | ${cop(p.price)} | ${cop(c.planListPrice(p))} | ${cop(c.planSavings(p))} |`)
  .join("\n")}`,
  )
  .join("\n\n");

const md = `<!-- Archivo generado: no lo edites a mano. Cambia src/content y ejecuta npm run docs:procesos -->

# AMARA · Catálogo y procesos

Fuente de precios, nombres y descripciones: catálogo de diciembre de 2026 (imágenes en \`docs/\`). La preparación, los cuidados y qué esperar vienen de las guías de cuidado de AMARA, publicadas en \`/cuidados\` (facial) y \`/cuidados/corporal\` (masajes, drenaje y moldeo). El desarrollo detallado de los servicios no faciales y las contraindicaciones **son una propuesta que el equipo debe validar**.

\\* Duración estimada: el catálogo no la indica.

## Resumen

| Sección | Servicio | Precio | Duración |
| --- | --- | --- | --- |
${c.CATEGORY_ORDER.flatMap((cat) => c.SERVICES.filter((s) => s.category === cat))
  .map((s) => `| ${c.CATEGORY_LABELS[s.category]} | ${s.name} | ${cop(s.price)}${s.guests === 2 ? " por pareja" : ""} | ${min(s)} |`)
  .join("\n")}

${services}

## Planes de varias sesiones

${c.PLAN_HOW_TO}

${plans}

## Procesos de atención

### Reserva de una sesión

1. La persona elige hasta 4 servicios (máximo ${c.SCHEDULE.maxVisitMin / 60} horas), profesional, fecha y hora en \`/reservar\`, o recibe de Alma un enlace precargado.
2. El sistema valida horario, festivos, antelación mínima y disponibilidad del equipo.
3. La cita se crea en el calendario del propietario y el cliente recibe la confirmación por correo, con su código, el valor, la preparación y el botón para modificarla o cancelarla.
4. ${c.POLICIES.cancellation}
5. El spa recibe un correo en ${c.BUSINESS.email} y un aviso en Google Calendar por cada reserva, cambio o cancelación hecha en la web.
6. La persona recibe un recordatorio por correo el día anterior y otro ${c.REMINDERS.hoursBefore} horas antes. En \`/panel\` se ve si salieron; si alguno falla, el equipo usa **Recordar cita**.

### Gestión desde el spa (\`/panel\`)

1. Entrar con la cuenta de Google del spa y revisar la agenda de los próximos 7 días.
2. Para mover o cancelar una cita, usar el panel y no Google Calendar: así queda en el historial y la persona recibe el motivo por correo.
3. Después de cada cita, marcar si la persona asistió o no.
4. Para cerrar un día u ocupar un espacio, crear el evento en Google Calendar: la web deja de ofrecer ese horario.

### Ritual en pareja

1. Se solicita en \`/reservar\` como los demás, con mínimo ${c.SCHEDULE.minNoticeHours} horas. Mientras una sola persona reciba reservas en línea, entra como solicitud y aparta el horario.
2. El equipo revisa si hay dos terapeutas y, en \`/panel\`, toca **Confirmar cita**, la mueve o la cancela. La persona recibe un correo en cada caso.
3. En la experiencia completa, el equipo confirma al recibirlos el masaje (pindas o lavanda y CBD), la bebida y las restricciones alimentarias.

### Tratamiento con microagujas o aparatología

1. Antes de empezar se revisan antecedentes, medicamentos y contraindicaciones.
2. Si hay una contraindicación, la sesión se adapta o se reprograma.
3. Se explican los resultados esperables, que varían en cada persona, y los cuidados posteriores.

### Seguimiento después de un facial

1. Al terminar, comparte con la persona el enlace de su ritual en \`/cuidados\`.
2. ${c.MEDICAL_SIGNS.intro}
${c.MEDICAL_SIGNS.signs.map((s) => `   - **${s.title}:** ${s.text}`).join("\n")}
3. **${c.MEDICAL_SIGNS.urgent.title}.** ${c.MEDICAL_SIGNS.urgent.text}

### Seguimiento después de un masaje, drenaje o moldeo

1. Al terminar, comparte con la persona el enlace de su sección en \`/cuidados/corporal\`.
2. ${c.BODY_MEDICAL_SIGNS.intro}
${c.BODY_MEDICAL_SIGNS.signs.map((s) => `   - **${s.title}:** ${s.text}`).join("\n")}
3. **${c.BODY_MEDICAL_SIGNS.urgent.title}.** ${c.BODY_MEDICAL_SIGNS.urgent.text}

### Venta y seguimiento de un plan

1. La persona elige el plan en \`/servicios#planes\`, en \`/reservar\` o con Alma, y reserva en línea la primera sesión. La cita muestra el plan y su valor total.
2. El equipo confirma el plan, la valoración y la forma de pago. En moldeo: 50 % al iniciar y 50 % en la tercera sesión.
3. En esa primera visita, el equipo programa las siguientes sesiones directamente en Google Calendar.
4. El equipo lleva la cuenta de sesiones usadas, cuotas y vigencia (3 meses en moldeo). **La web no lleva este control.**

## Por confirmar

- [ ] Cómo se atienden los rituales en pareja: el catálogo habla de "ambas terapeutas" y hoy solo una persona recibe reservas en línea.
- [ ] Duraciones marcadas con \\*.
- [ ] Nombre del ritual de ${cop(360000)}: el catálogo repite "Ritual calma compartida"; aquí se llama "Experiencia completa".
- [ ] Forma de pago y vigencia de los planes faciales. El catálogo solo las define para moldeo.
- [ ] Nombre del facial con microagujas: el catálogo dice "Ritual Porcelana" y la guía de cuidado, "Ritual piel de porcelana". La web usa el del catálogo.
- [ ] Contraindicaciones de todos los servicios.
- [ ] Drenaje linfático manual: si se vende aparte y con qué precio, y si se atiende después de una cirugía (hoy "cirugía reciente en la zona" es contraindicación).
- [ ] Requisitos sanitarios vigentes en Colombia para microagujas, aparatología y productos con CBD, con un asesor.
- [ ] La frase "hasta aproximadamente 2 cm desde la primera sesión" (Escultura Total): tener sustento, porque es publicidad.
- [ ] En el catálogo impreso, corregir "capitación" por "cavitación" (página Corporal).
`;

writeFileSync("docs/procesos.md", md);
console.log(`docs/procesos.md: ${c.SERVICES.length} servicios, ${c.PLANS.length} planes`);
