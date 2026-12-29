/**
 * Genera docs/procesos.md desde src/content, para que la documentación, la web
 * y Alma compartan una sola fuente. Uso: npm run docs:procesos
 */
import { writeFileSync } from "node:fs";
import { build } from "esbuild";

const { outputFiles } = await build({
  stdin: {
    contents: `export * from "@/content/services"; export * from "@/content/plans"; export * from "@/content/business"; export * from "@/content/professionals"; export { formatCOP } from "@/lib/pricing";`,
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
| ${cop(s.price)} ${s.guests === 2 ? "por pareja" : "por persona"} | ${min(s)} | ${s.guests} | ${c.bookableOnline(s) ? `${s.professionalsRequired} (${team})` : `${team} · por WhatsApp`} | ${s.minNoticeHours ?? c.SCHEDULE.minNoticeHours} h |
${s.note ? `\n> **Importante:** ${s.note}\n` : ""}
**Desarrollo de la sesión**

${steps(s.includes)}

**Preparación**

${list(s.preparation)}

**Cuidados posteriores**

${list(s.aftercare)}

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

Fuente de precios, nombres y descripciones: catálogo de diciembre de 2026 (imágenes en \`docs/\`). El desarrollo detallado, la preparación, los cuidados y las contraindicaciones no vienen en el catálogo: **son una propuesta que el equipo debe validar antes de publicar**.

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
3. La cita se crea en el calendario del propietario y se invita al cliente por correo.
4. ${c.POLICIES.cancellation}

### Ritual en pareja

1. Se coordina por WhatsApp, con mínimo 24 horas. La web no lo agenda mientras el equipo tenga una sola persona.
2. El equipo define cómo atender a las dos personas y bloquea ese espacio en el calendario del propietario.
3. En la experiencia completa, el equipo confirma al recibirlos el masaje (pindas o lavanda y CBD), la bebida y las restricciones alimentarias.

### Tratamiento con microagujas o aparatología

1. Antes de empezar se revisan antecedentes, medicamentos y contraindicaciones.
2. Si hay una contraindicación, la sesión se adapta o se reprograma.
3. Se explican los resultados esperables, que varían en cada persona, y los cuidados posteriores.

### Venta y seguimiento de un plan

1. La persona elige el plan en \`/servicios#planes\` o con Alma y escribe por WhatsApp.
2. El equipo confirma el plan, la valoración y la forma de pago. En moldeo: 50 % al iniciar y 50 % en la tercera sesión.
3. Cada sesión se agenda por separado. Si se reserva en la web, la cita muestra el precio de lista: el equipo debe anotar que pertenece a un plan.
4. El equipo lleva la cuenta de sesiones usadas, cuotas y vigencia (3 meses en moldeo). **La web no lleva este control.**

## Por confirmar

- [ ] Página 05 del catálogo, **Relajantes**: no se recibió. Se conserva el masaje relajante con aceites del catálogo anterior.
- [ ] Cómo se atienden los rituales en pareja: el catálogo habla de "ambas terapeutas" y hoy el equipo es una sola persona.
- [ ] Duraciones marcadas con \\*.
- [ ] Nombre del ritual de ${cop(360000)}: el catálogo repite "Ritual calma compartida"; aquí se llama "Experiencia completa".
- [ ] Forma de pago y vigencia de los planes faciales. El catálogo solo las define para moldeo.
- [ ] Preparación, cuidados y contraindicaciones, en especial microagujas, CBD y aparatología.
- [ ] Requisitos sanitarios vigentes en Colombia para microagujas, aparatología y productos con CBD, con un asesor.
- [ ] La frase "hasta aproximadamente 2 cm desde la primera sesión" (Escultura Total): tener sustento, porque es publicidad.
- [ ] En el catálogo impreso, corregir "capitación" por "cavitación" (página Corporal).
`;

writeFileSync("docs/procesos.md", md);
console.log(`docs/procesos.md: ${c.SERVICES.length} servicios, ${c.PLANS.length} planes`);
