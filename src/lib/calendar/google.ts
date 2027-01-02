/**
 * Google Calendar vía REST, autenticado con el refresh token OAuth del propietario.
 * Ver README → "Conectar Google Calendar" y scripts/google-oauth.mjs.
 */
import { CalendarError, type BookingMeta, type CalendarEvent, type CalendarProvider, type EventInput } from "./types";

const API = "https://www.googleapis.com/calendar/v3";

type GoogleEvent = {
  id: string;
  status?: string;
  summary?: string;
  transparency?: string;
  start?: { dateTime?: string; date?: string };
  end?: { dateTime?: string; date?: string };
  extendedProperties?: { private?: Record<string, string> };
};

export class GoogleCalendarProvider implements CalendarProvider {
  readonly name = "google" as const;
  private token?: { value: string; expires: number };

  constructor(
    private readonly cfg: {
      clientId: string;
      clientSecret: string;
      refreshToken: string;
      calendarId: string;
      timezone: string;
      sendInvites: boolean;
    },
  ) {}

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expires > Date.now() + 60_000) return this.token.value;
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: this.cfg.clientId,
        client_secret: this.cfg.clientSecret,
        refresh_token: this.cfg.refreshToken,
        grant_type: "refresh_token",
      }),
      cache: "no-store",
    });
    if (!res.ok) throw new CalendarError(`Google OAuth: ${res.status} ${await res.text()}`, res.status);
    const json = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 };
    return json.access_token;
  }

  private async request<T>(path: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(`${API}${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${await this.accessToken()}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
      cache: "no-store",
    });
    if (!res.ok && res.status !== 410) {
      throw new CalendarError(`Google Calendar: ${res.status} ${await res.text()}`, res.status);
    }
    return (res.status === 204 || res.status === 410 ? undefined : await res.json()) as T;
  }

  private cal(calendarId?: string) {
    return encodeURIComponent(calendarId ?? this.cfg.calendarId);
  }

  private get sendUpdates() {
    return this.cfg.sendInvites ? "all" : "none";
  }

  async listEvents(start: Date, end: Date, calendarId?: string): Promise<CalendarEvent[]> {
    const out: CalendarEvent[] = [];
    let pageToken: string | undefined;
    do {
      const qs = new URLSearchParams({
        timeMin: start.toISOString(),
        timeMax: end.toISOString(),
        singleEvents: "true",
        maxResults: "2500",
      });
      if (pageToken) qs.set("pageToken", pageToken);
      const page = await this.request<{ items?: GoogleEvent[]; nextPageToken?: string }>(
        `/calendars/${this.cal(calendarId)}/events?${qs}`,
      );
      for (const ev of page.items ?? []) {
        const parsed = toCalendarEvent(ev);
        if (parsed) out.push(parsed);
      }
      pageToken = page.nextPageToken;
    } while (pageToken);
    return out;
  }

  private body(input: EventInput) {
    return {
      summary: input.summary,
      description: input.descriptionText,
      start: { dateTime: input.start.toISOString(), timeZone: this.cfg.timezone },
      end: { dateTime: input.end.toISOString(), timeZone: this.cfg.timezone },
      attendees: input.attendee ? [{ email: input.attendee.email, displayName: input.attendee.name }] : [],
      extendedProperties: { private: encodeMeta(input.meta) },
      colorId: "4",
      reminders: { useDefault: true },
      guestsCanModify: false,
      guestsCanInviteOthers: false,
    };
  }

  async createEvent(input: EventInput): Promise<CalendarEvent> {
    const ev = await this.request<GoogleEvent>(
      `/calendars/${this.cal()}/events?sendUpdates=${this.sendUpdates}`,
      { method: "POST", body: JSON.stringify(this.body(input)) },
    );
    return toCalendarEvent(ev)!;
  }

  async updateEvent(id: string, input: EventInput): Promise<CalendarEvent> {
    const ev = await this.request<GoogleEvent>(
      `/calendars/${this.cal()}/events/${encodeURIComponent(id)}?sendUpdates=${this.sendUpdates}`,
      { method: "PATCH", body: JSON.stringify(this.body(input)) },
    );
    return toCalendarEvent(ev)!;
  }

  async cancelEvent(id: string, _reason?: string, message?: string): Promise<void> {
    if (message) {
      // El correo de cancelación de Google incluye la descripción: ahí va el motivo.
      await this.request(`/calendars/${this.cal()}/events/${encodeURIComponent(id)}?sendUpdates=none`, {
        method: "PATCH",
        body: JSON.stringify({ description: message }),
      });
    }
    await this.request<void>(
      `/calendars/${this.cal()}/events/${encodeURIComponent(id)}?sendUpdates=${this.sendUpdates}`,
      { method: "DELETE" },
    );
  }

  async setMeta(id: string, meta: BookingMeta): Promise<void> {
    await this.request(`/calendars/${this.cal()}/events/${encodeURIComponent(id)}?sendUpdates=none`, {
      method: "PATCH",
      body: JSON.stringify({ extendedProperties: { private: encodeMeta(meta) } }),
    });
  }

  async createNotice(title: string, description: string): Promise<void> {
    // Unos minutos de margen para que el celular alcance a sincronizar la alarma.
    const start = new Date(Date.now() + 3 * 60_000);
    await this.request(`/calendars/${this.cal()}/events?sendUpdates=none`, {
      method: "POST",
      body: JSON.stringify({
        summary: title,
        description,
        start: { dateTime: start.toISOString(), timeZone: this.cfg.timezone },
        end: { dateTime: new Date(start.getTime() + 5 * 60_000).toISOString(), timeZone: this.cfg.timezone },
        transparency: "transparent",
        colorId: "8",
        reminders: {
          useDefault: false,
          overrides: [
            { method: "popup", minutes: 0 },
            { method: "email", minutes: 0 },
          ],
        },
        extendedProperties: { private: { amaraAviso: "1" } },
      }),
    });
  }

  async findByCode(code: string): Promise<CalendarEvent | null> {
    const qs = new URLSearchParams({
      privateExtendedProperty: `amaraCode=${code}`,
      singleEvents: "true",
      maxResults: "5",
    });
    const page = await this.request<{ items?: GoogleEvent[] }>(`/calendars/${this.cal()}/events?${qs}`);
    const ev = (page.items ?? []).find((e) => e.status !== "cancelled");
    return ev ? toCalendarEvent(ev) : null;
  }
}

function encodeMeta(meta: BookingMeta): Record<string, string> {
  return { amara: "1", amaraCode: meta.code, amaraData: JSON.stringify(meta) };
}

function decodeMeta(props?: Record<string, string>): BookingMeta | undefined {
  if (props?.amara !== "1" || !props.amaraData) return undefined;
  try {
    return JSON.parse(props.amaraData) as BookingMeta;
  } catch {
    return undefined;
  }
}

function toCalendarEvent(ev: GoogleEvent): CalendarEvent | null {
  if (ev.status === "cancelled" || !ev.start || !ev.end) return null;
  const allDay = !ev.start.dateTime;
  // Los eventos de día completo usan fechas locales; se interpretan en hora de Colombia.
  const start = ev.start.dateTime ? new Date(ev.start.dateTime) : new Date(`${ev.start.date}T00:00:00-05:00`);
  const end = ev.end.dateTime ? new Date(ev.end.dateTime) : new Date(`${ev.end.date}T00:00:00-05:00`);
  return {
    id: ev.id,
    start,
    end,
    allDay,
    free: ev.transparency === "transparent",
    summary: ev.summary,
    booking: decodeMeta(ev.extendedProperties?.private),
  };
}
