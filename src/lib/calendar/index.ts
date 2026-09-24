import "server-only";
import { BUSINESS } from "@/content/business";
import { GoogleCalendarProvider } from "./google";
import { MicrosoftCalendarProvider } from "./microsoft";
import { MockCalendarProvider } from "./mock";
import { CalendarError, type CalendarProvider } from "./types";

export * from "./types";

let instance: CalendarProvider | undefined;

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Falta la variable de entorno ${name}`);
  return value;
}

/** Proveedor configurado con CALENDAR_PROVIDER = google | microsoft | mock. */
export function calendar(): CalendarProvider {
  if (instance) return instance;
  const provider = (process.env.CALENDAR_PROVIDER ?? "mock").toLowerCase();
  const sendInvites = process.env.CALENDAR_SEND_INVITES !== "false";

  if (provider === "google") {
    instance = new GoogleCalendarProvider({
      clientId: required("GOOGLE_CLIENT_ID"),
      clientSecret: required("GOOGLE_CLIENT_SECRET"),
      refreshToken: required("GOOGLE_REFRESH_TOKEN"),
      calendarId: process.env.GOOGLE_CALENDAR_ID || "primary",
      timezone: BUSINESS.timezone,
      sendInvites,
    });
  } else if (provider === "microsoft") {
    instance = new MicrosoftCalendarProvider({
      tenantId: required("MS_TENANT_ID"),
      clientId: required("MS_CLIENT_ID"),
      clientSecret: required("MS_CLIENT_SECRET"),
      userEmail: required("MS_CALENDAR_USER"),
      calendarId: process.env.MS_CALENDAR_ID || undefined,
    });
  } else {
    // En producción el calendario de prueba solo se permite de forma explícita
    // (p. ej. para `npm run preview`), para que nadie reserve en una agenda inexistente.
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_MOCK_CALENDAR !== "true") {
      console.error("[calendar] CALENDAR_PROVIDER no configurado en producción.");
      throw new CalendarError("Agenda no configurada: define CALENDAR_PROVIDER (google o microsoft).");
    }
    instance = new MockCalendarProvider();
  }
  return instance;
}
