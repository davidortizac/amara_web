# AMARA Spa · Sitio web y reservas

Sitio web de AMARA ("conecta tu interior"): catálogo de servicios, reservas en línea conectadas al calendario del propietario (Google Calendar o Microsoft 365), cotizador de paquetes y **Alma**, una asistente de IA para resolver dudas.

## Qué incluye

| Área | Detalle |
| --- | --- |
| **Sitio** | Inicio, catálogo `/servicios`, detalle de cada servicio (preparación, cuidados, contraindicaciones), equipo, preguntas frecuentes y redes sociales. |
| **Reservas** `/reservar` | Flujo de 4 pasos: servicios (uno o un paquete de hasta 4), profesional (o "sin preferencia"), fecha y hora con disponibilidad real, y datos de contacto. La cotización en vivo se calcula con los precios de lista. |
| **Agenda automática** | Cada reserva se crea como evento en el calendario del propietario, y el cliente recibe la confirmación, los cambios y la cancelación por correo (ver "Correos al cliente"). |
| **Mis reservas** `/mis-reservas` | Consultar, reprogramar o cancelar con código + correo, o con el enlace firmado que llega en el correo. |
| **Alma (IA)** | Chat que explica servicios, procesos, preparación, horarios y pagos, cotiza, consulta horarios reales, genera un enlace de reserva precargado y ayuda a consultar reservas. |

## Reglas de agenda

Configurables en [`src/content/business.ts`](src/content/business.ts) (`SCHEDULE`):

- Lunes a viernes, primera sesión 11:00 a. m. y **última sesión a las 5:00 p. m.** (la sesión puede terminar después).
- Una visita reservada en línea termina a más tardar a las 8:00 p. m. (`latestEndTime`): un paquete de 4 h inicia hasta las 4:00 p. m. y, más tarde, se acuerda por WhatsApp.
- Horarios cada 30 min, pausa de 30 min entre citas, antelación mínima de 24 h y hasta 30 días en adelante.
- Festivos de Colombia calculados automáticamente (Ley Emiliani), más fechas extra de cierre.
- Un servicio puede exigir más antelación que la general con `minNoticeHours` en [`services.ts`](src/content/services.ts).
- Una visita puede combinar hasta 4 servicios seguidos (máx. 4 h). Cada tramo se asigna a un profesional con la habilidad requerida; los rituales en pareja requieren **dos** y, mientras solo una persona reciba reservas en línea, entran como solicitud: apartan el horario y el spa los confirma en `/panel` (`instantBooking`).
- Cambios y cancelaciones en línea hasta 8 h antes. El spa puede mover o cancelar en cualquier momento desde `/panel`.

### Cómo se calcula la disponibilidad

El calendario del propietario es la **única fuente de verdad**, así que no hay base de datos:

- **Reservas AMARA**: guardan en propiedades privadas del evento qué profesional atiende cada tramo. Solo ocupan a esos profesionales.
- **Cualquier otro evento del propietario** (reunión, vacaciones, cierre) **bloquea todo el spa** en ese horario. Si un evento no debe bloquear, márcalo como "Disponible/Libre".
- Opcional: cada profesional puede tener su propio calendario (`calendarId` en [`professionals.ts`](src/content/professionals.ts)); sus eventos lo bloquean solo a él o ella.
- Tras crear una reserva se vuelve a leer el día. Si otra reserva hecha segundos antes tomó el mismo espacio, la nueva se revierte y el cliente elige otro horario.

## Panel del spa (`/panel`)

Agenda de 7 días, cancelar con motivo, mover citas, marcar asistencia e historial de 12 meses (tabla `novedades` en la D1 `USAGE_DB`). Código: [`panel-auth.ts`](src/lib/panel-auth.ts), [`novedades.ts`](src/lib/novedades.ts) y el final de [`bookings.ts`](src/lib/bookings.ts).

- **Entrada:** cuenta de Google. Solo pasan los correos de `PANEL_EMAILS` (separados por coma; si no se define, el correo de contacto). Usa el mismo cliente OAuth del calendario.
- **Configuración única:** en Google Cloud → Google Auth Platform → Clientes, agregar `https://amaraspa.com.co/api/panel/callback` como URI de redireccionamiento autorizado.
- **Avisos al spa:** cada reserva, cambio o cancelación hecha por un cliente crea un evento corto y "libre" en el calendario, con alarma. No ocupa la agenda.
- **En local:** con `CALENDAR_PROVIDER=mock` y `npm run dev` hay una entrada de prueba sin Google. No existe en producción.

## Catálogo, planes y procesos

- **Guías de cuidado** facial (`/cuidados`) y corporal (`/cuidados/corporal`): textos en `services.ts` (`preparation`, `aftercare`, `expect`, `MASSAGE_CARE`, `BODY_CARE`); drenaje, señales de alarma y fotos en [`src/content/care.ts`](src/content/care.ts).
- **Servicios:** [`src/content/services.ts`](src/content/services.ts). Cuatro secciones: Facial, Aromaterapia, Parejas y Corporal.
- **Planes de varias sesiones:** [`src/content/plans.ts`](src/content/plans.ts). Se muestran en `/servicios#planes` y en cada servicio, y se reservan en `/reservar?plan=ID` (primera sesión). La web no controla sesiones usadas, cuotas ni vigencia.
- **Documentación de procesos:** [`docs/procesos.md`](docs/procesos.md). Se genera desde el contenido; tras cambiarlo ejecuta `npm run docs:procesos`.

## Puesta en marcha local

```bash
npm install
cp .env.example .env.local   # completa BOOKING_SECRET (openssl rand -base64 32)
npm run dev                  # http://localhost:3000
npm test                     # pruebas de agenda, festivos y cotización
```

Con `CALENDAR_PROVIDER=mock` las reservas se guardan en `.data/mock-calendar.json`, así puedes probar todo sin credenciales. Sin `ANTHROPIC_API_KEY`, Alma responde con un mensaje que remite a WhatsApp.

## Conectar Google Calendar

1. En [Google Cloud Console](https://console.cloud.google.com/) crea un proyecto y habilita **Google Calendar API** y **Gmail API** (para los correos de confirmación).
2. Configura la *pantalla de consentimiento OAuth* (tipo Externo) y **publícala en producción**. En modo "Prueba" el token vence a los 7 días.
3. Crea credenciales **ID de cliente OAuth → Aplicación web** con URI de redirección `http://localhost:5173/callback`.
4. Obtén el refresh token con la cuenta dueña del calendario:
   ```bash
   GOOGLE_CLIENT_ID=... GOOGLE_CLIENT_SECRET=... node scripts/google-oauth.mjs
   ```
5. Variables: `CALENDAR_PROVIDER=google`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` y, si no usas el calendario principal, `GOOGLE_CALENDAR_ID`.

Permisos solicitados: `calendar.events` (ver y editar eventos) y `gmail.send` (solo enviar; no permite leer el correo).

### Correos al cliente

Con `EMAIL_PROVIDER=gmail`, la página envía la confirmación, el cambio y la cancelación con el formato de AMARA ([`mail.ts`](src/lib/mail.ts) y [`mail-template.ts`](src/lib/mail-template.ts)) desde el correo de contacto, con el archivo `.ics` adjunto. El cliente deja de ser invitado del evento. Si el envío falla, se le invita desde el calendario. Sin la variable, los correos los envía Google Calendar. Vista previa en local: `/api/panel/correo?tipo=confirmacion` (también `cambio` y `cancelacion`).

## Conectar Microsoft 365

Se usa Microsoft Graph con credenciales de aplicación (no vencen como los tokens de usuario):

1. En [Entra ID → Registros de aplicaciones](https://entra.microsoft.com/) registra una app nueva.
2. En **Permisos de API → Microsoft Graph → Permisos de aplicación** agrega `Calendars.ReadWrite` y **concede consentimiento de administrador**.
3. En **Certificados y secretos** crea un secreto de cliente.
4. Recomendado: limita la app al buzón del propietario con una [Application Access Policy](https://learn.microsoft.com/graph/auth-limit-mailbox-access) o con RBAC para aplicaciones de Exchange.
5. Variables: `CALENDAR_PROVIDER=microsoft`, `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_CALENDAR_USER` (correo del propietario) y, opcionalmente, `MS_CALENDAR_ID`.

## Asistente de IA (Alma)

Alma funciona con varios proveedores de IA. Se elige con `AI_PROVIDER`, sin cambiar código:

| `AI_PROVIDER` | Servicio | Clave | Modelo por defecto |
| --- | --- | --- | --- |
| `google` | Gemini (Google AI Studio) | `GEMINI_API_KEY` | `gemini-flash-latest` |
| `anthropic` | Claude | `ANTHROPIC_API_KEY` | `claude-opus-5` |
| `openai` | OpenAI | `OPENAI_API_KEY` | `gpt-5.4-mini` |
| `compatible` | Cualquier API compatible con OpenAI (OpenRouter, DeepSeek, Groq, Mistral, Ollama…) | `AI_API_KEY` + `AI_BASE_URL` | se indica en `AI_MODEL` |

- `AI_MODEL` cambia el modelo de cualquier proveedor. Si `AI_PROVIDER` está vacío, se usa el primer proveedor que tenga clave. Sin ninguna clave, Alma responde con un mensaje que remite a WhatsApp.
- **Lo común a todos:** personalidad, límites y conocimiento viven en [`src/lib/assistant/prompt.ts`](src/lib/assistant/prompt.ts). Las herramientas `cotizar`, `consultar_disponibilidad`, `crear_enlace_reserva` y `consultar_reserva` viven en [`src/lib/assistant/tools.ts`](src/lib/assistant/tools.ts). La información sale de los mismos archivos de contenido que la web.
- **Adaptadores:** [`src/lib/assistant/providers/`](src/lib/assistant/providers/). Cada uno traduce las herramientas al formato de su proveedor y maneja streaming y bloqueos de contenido. Para agregar otro proveedor basta con implementar la interfaz `AssistantProvider` y registrarlo en `providers/index.ts`.
- Alma **no confirma citas por sí sola**: entrega un enlace precargado y la persona confirma con sus datos.

### Obtener la clave de Google AI (Gemini)

1. Entra a [Google AI Studio](https://aistudio.google.com/apikey) con la cuenta del negocio y crea una API key.
2. Configura `AI_PROVIDER=google` y `GEMINI_API_KEY=<tu clave>`.
3. Para producción, activa la facturación en el proyecto de Google Cloud asociado. El nivel gratuito tiene límites bajos y Google puede usar esos datos para mejorar sus productos.

## Despliegue en Cloudflare Workers

Se usa [OpenNext para Cloudflare](https://opennext.js.org/cloudflare). Las páginas estáticas e imágenes se sirven desde los *assets* de Workers (gratis e ilimitados) y las rutas dinámicas (reservas, chat) corren en el Worker. **Plan recomendado: Workers Paid (US$5/mes).** El plan gratuito limita a 10 ms de CPU por solicitud, insuficiente para Next.js.

### Probar localmente en el runtime de Workers

```bash
cp .env.local .dev.vars          # variables para wrangler (excluido de git)
npm run preview                  # compila con OpenNext y abre http://localhost:8787
```

Para esta prueba con el calendario de prueba, agrega `ALLOW_MOCK_CALENDAR=true`. En producción el mock está bloqueado a propósito.

### Primer despliegue

1. **Cuenta y plan.** Crea la cuenta en Cloudflare y activa *Workers Paid* en *Workers & Pages → Plans*.
2. **Dominio.** Cómpralo en *Cloudflare Registrar* o agrega tu dominio actual y cambia los *nameservers* a los de Cloudflare.
3. **Turnstile.** En *Turnstile → Add widget* registra el dominio (y `localhost` para pruebas). Obtienes una *site key* (pública) y una *secret key*.
4. **Conectar GitHub (despliegue automático).** En *Workers & Pages → Create → Import a repository* elige `davidortizac/amara_web`:
   - Build command: `npx opennextjs-cloudflare build`
   - Deploy command: `npm run verificar:despliegue && npx opennextjs-cloudflare deploy`
   - *Build variables*: `NEXT_PUBLIC_SITE_URL` (p. ej. `https://amaraspa.com.co`) y `NEXT_PUBLIC_TURNSTILE_SITE_KEY`. Se incrustan al compilar.

   Cada `git push` a `main` desplegará una nueva versión. Alternativa manual: `npx wrangler login` y luego `npm run deploy`, **desde una copia limpia sin `.env.local` ni `.dev.vars`**: OpenNext incrusta esas variables en el Worker, incluidas las claves y el calendario de prueba. `npm run deploy` se detiene si las encuentra.
5. **Secretos de runtime.** En el Worker `amara-web` → *Settings → Variables and Secrets*, agrégalos como tipo **Secret**: los secretos se conservan entre despliegues, las variables de texto creadas en el panel no.

   | Secreto | Valor |
   | --- | --- |
   | `BOOKING_SECRET` | `openssl rand -base64 32` |
   | `TURNSTILE_SECRET_KEY` | secret key de Turnstile |
   | `CALENDAR_PROVIDER` | `google` o `microsoft` |
   | `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` (y `GOOGLE_CALENDAR_ID` si aplica) | ver "Conectar Google Calendar" |
   | o `MS_TENANT_ID`, `MS_CLIENT_ID`, `MS_CLIENT_SECRET`, `MS_CALENDAR_USER` | ver "Conectar Microsoft 365" |
   | `AI_PROVIDER`, `GEMINI_API_KEY`, `AI_MODEL`, `AI_FALLBACK_MODEL` | asistente |

   Desde la terminal también funciona `npx wrangler secret put NOMBRE`.
6. **Dominio del Worker.** `amaraspa.com.co` y `www.amaraspa.com.co` están en `routes` de [`wrangler.jsonc`](wrangler.jsonc): se crean al desplegar, con certificado HTTPS. `www` redirige al dominio principal.
7. **Endurecer la zona** (gratis, en el panel del dominio):
   - *SSL/TLS → Edge Certificates*: activar **Always Use HTTPS**.
   - *Security → Bots*: activar **Bot Fight Mode**.
   - *Security → WAF*: dejar activas las reglas administradas gratuitas.
8. **Verificar:** abrir el sitio, hacer una reserva real y confirmar que llega al calendario, y probar el chat.

### Recordatorios por WhatsApp

El Worker revisa la agenda cada 15 minutos (`triggers` en `wrangler.jsonc`) y escribe a cada persona el día anterior (desde las 10:00 a. m.) y dos horas antes de su cita. Horas y nombres de plantilla: `REMINDERS` en [`business.ts`](src/content/business.ts). No se envía nada hasta tener los secretos `WHATSAPP_TOKEN` (usuario del sistema, permiso `whatsapp_business_messaging`) y `WHATSAPP_PHONE_ID`. El número no puede estar activo en la app de WhatsApp.

Plantillas en Meta, categoría **Utilidad**, idioma **Español**, variables por número:

- `recordatorio_dia_antes`: «Hola, {{1}}. Te recordamos tu cita en AMARA Spa: mañana, {{2}}, a las {{3}}. Si necesitas cambiarla o cancelarla, hazlo con el botón hasta 8 horas antes. Este número solo envía recordatorios.» Botón de URL dinámica **Ver mi cita**: `https://amaraspa.com.co/r/{{1}}`.
- `recordatorio_dos_horas`: «Hola, {{1}}. Tu cita en AMARA Spa es hoy a las {{2}}. ¡Te esperamos! Si tienes un imprevisto, escríbenos al WhatsApp 305 342 2547. Este número solo envía recordatorios.»

El panel muestra si WhatsApp aceptó cada recordatorio; no confirma la lectura ni la entrega.

### Seguridad incluida

| Capa | Dónde |
| --- | --- |
| HTTPS, DDoS y WAF | Cloudflare (zona) |
| Límite de solicitudes por IP (reservas 3/min, consultas 6/min, chat 8/min, disponibilidad 60/min) | `ratelimits` en [`wrangler.jsonc`](wrangler.jsonc) + [`src/lib/rate-limit.ts`](src/lib/rate-limit.ts) |
| Tope de consumo de IA: 40 mensajes por visitante al día, 2 millones de tokens al día y 20 millones al mes (al llegar, Alma remite a WhatsApp) | `CHAT_LIMITS` en [`business.ts`](src/content/business.ts) + D1 `amara-uso`, [`src/lib/assistant/usage.ts`](src/lib/assistant/usage.ts). Consumo: `npm run uso:chat` |
| Anti-bots en reservas y chat (el chat entrega un pase de 2 h tras la primera verificación) | Turnstile, [`src/lib/turnstile.ts`](src/lib/turnstile.ts) |
| CSP, HSTS, anti-clickjacking, nosniff, Referrer y Permissions-Policy | [`next.config.ts`](next.config.ts) |
| Enlaces de gestión firmados (HMAC) y códigos de reserva aleatorios | [`src/lib/signing.ts`](src/lib/signing.ts) |
| Campo trampa anti-bots y validación de datos en el servidor | [`src/lib/bookings.ts`](src/lib/bookings.ts) |
| Datos de salud solo con autorización expresa (Ley 1581) | formulario de reserva + servidor |
| Calendario de prueba bloqueado en producción | [`src/lib/calendar/index.ts`](src/lib/calendar/index.ts) |

### Costos estimados

| Concepto | Costo |
| --- | --- |
| Cloudflare Workers Paid | US$5/mes (incluye 10 millones de solicitudes; assets gratis) |
| Turnstile, DDoS, WAF básico, certificados | Gratis |
| Dominio | ~US$10–40/año según extensión |
| Gemini API (nivel pago) | Por uso; pocos dólares al mes con el tráfico de un spa |

**Gemini en producción:** activa la facturación del proyecto en [Google AI Studio](https://aistudio.google.com/). En el nivel gratuito Google usa las conversaciones para mejorar sus productos y da la prioridad más baja en horas de alta demanda (errores 503). Configura además un **presupuesto con alertas** en *Google Cloud → Billing → Budgets & alerts*. Si el modelo principal está saturado, Alma reintenta automáticamente y luego usa `AI_FALLBACK_MODEL`.

## Estructura

```
src/
  content/        ← textos, precios, equipo, horarios, pagos y políticas (editar aquí)
  lib/
    scheduling.ts ← motor de disponibilidad (funciones puras, con pruebas)
    bookings.ts   ← crear / consultar / reprogramar / cancelar
    calendar/     ← conectores Google, Microsoft y mock
    assistant/    ← prompt y herramientas de Alma
    holidays.ts   ← festivos de Colombia
    pricing.ts    ← cotizador
  components/     ← UI (reserva, chat, tarjetas, íconos)
  app/            ← páginas y rutas API (incluye /privacidad y /terminos)
tests/            ← pruebas (vitest)
wrangler.jsonc    ← configuración del Worker de Cloudflare (límites de solicitudes)
open-next.config.ts
scripts/          ← utilidades (token OAuth de Google, documentación de procesos)
```

## SEO

Estrategia, búsquedas por página y pendientes: [`docs/seo.md`](docs/seo.md).

## Pendientes del propietario

Todo está marcado con `TODO(propietario)` en el código:

- [ ] Validar las biografías del equipo (`src/content/professionals.ts`).
- [ ] Definir qué rituales y horario atienden Isabel y Yessica: con `skills` vacío se muestran en la portada, pero no reciben reservas en línea.
- [ ] Dirección, Facebook y TikTok (hoy no se muestran); confirmar que `@marcelaortizcosmetologa` es el Instagram (`src/content/business.ts`).
- [ ] Confirmar medios de pago y si se exige abono en algún servicio (`PAYMENT`).
- [ ] Resolver los puntos de "Por confirmar" en [`docs/procesos.md`](docs/procesos.md) (duraciones, planes faciales, textos de salud).
- [ ] Reemplazar las fotos de `public/images/` (recortadas del catálogo en baja resolución) por los originales en alta calidad.
- [ ] Razón social y NIT en `LEGAL` (`business.ts`), y revisión de `/privacidad` y `/terminos` por un asesor legal.
- [ ] Opcional: activar descuentos por paquete (`PACKAGE_DISCOUNTS`).
