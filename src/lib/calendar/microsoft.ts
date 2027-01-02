/**
 * Microsoft 365 (Outlook) vía Microsoft Graph con credenciales de aplicación
 * (client credentials). Requiere el permiso de aplicación Calendars.ReadWrite
 * con consentimiento de administrador. Ver README → "Conectar Microsoft 365".
 */
import { CalendarError, type BookingMeta, type CalendarEvent, type CalendarProvider, type EventInput } from "./types";

const GRAPH = "https://graph.microsoft.com/v1.0";
// Propiedades extendidas con un GUID propio de AMARA.
const NS = "{8f1d6a52-3b7e-4c2a-9a41-5d0c7e2b9f13}";
const PROP_CODE = `String ${NS} Name amaraCode`;
const PROP_DATA = `String ${NS} Name amaraData`;

type GraphEvent = {
  id: string;
  subject?: string;
  isAllDay?: boolean;
  isCancelled?: boolean;
  showAs?: string;
  start: { dateTime: string; timeZone: string };
  end: { dateTime: string; timeZone: string };
  singleValueExtendedProperties?: { id: string; value: string }[];
};

export class MicrosoftCalendarProvider implements CalendarProvider {
  readonly name = "microsoft" as const;
  private token?: { value: string; expires: number };

  constructor(
    private readonly cfg: {
      tenantId: string;
      clientId: string;
      clientSecret: string;
      /** Correo del buzón del propietario. */
      userEmail: string;
      calendarId?: string;
    },
  ) {}

  private async accessToken(): Promise<string> {
    if (this.token && this.token.expires > Date.now() + 60_000) return this.token.value;
    const res = await fetch(
      `https://login.microsoftonline.com/${encodeURIComponent(this.cfg.tenantId)}/oauth2/v2.0/token`,
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: this.cfg.clientId,
          client_secret: this.cfg.clientSecret,
          scope: "https://graph.microsoft.com/.default",
          grant_type: "client_credentials",
        }),
        cache: "no-store",
      },
    );
    if (!res.ok) throw new CalendarError(`Microsoft OAuth: ${res.status} ${await res.text()}`, res.status);
    const json = (await res.json()) as { access_token: string; expires_in: number };
    this.token = { value: json.access_token, expires: Date.now() + json.expires_in * 1000 };
    return json.access_token;
  }

  private async request<T>(url: string, init: RequestInit = {}): Promise<T> {
    const res = await fetch(url.startsWith("http") ? url : `${GRAPH}${url}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${await this.accessToken()}`,
        "Content-Type": "application/json",
        Prefer: 'outlook.timezone="UTC"',
        ...init.headers,
      },
      cache: "no-store",
    });
    if (!res.ok) throw new CalendarError(`Microsoft Graph: ${res.status} ${await res.text()}`, res.status);
    return (res.status === 202 || res.status === 204 ? undefined : await res.json()) as T;
  }

  private get user() {
    return `/users/${encodeURIComponent(this.cfg.userEmail)}`;
  }

  private calendarPath(calendarId?: string) {
    const id = calendarId ?? this.cfg.calendarId;
    return id ? `${this.user}/calendars/${encodeURIComponent(id)}` : `${this.user}/calendar`;
  }

  private static expand = `$expand=singleValueExtendedProperties($filter=id eq '${PROP_CODE}' or id eq '${PROP_DATA}')`;

  async listEvents(start: Date, end: Date, calendarId?: string): Promise<CalendarEvent[]> {
    const qs = new URLSearchParams({
      startDateTime: start.toISOString(),
      endDateTime: end.toISOString(),
      $top: "500",
      $select: "subject,start,end,isAllDay,isCancelled,showAs",
    });
    let url: string | undefined =
      `${this.calendarPath(calendarId)}/calendarView?${qs}&${MicrosoftCalendarProvider.expand}`;
    const out: CalendarEvent[] = [];
    while (url) {
      const page: { value: GraphEvent[]; "@odata.nextLink"?: string } = await this.request(url);
      for (const ev of page.value) {
        const parsed = toCalendarEvent(ev);
        if (parsed) out.push(parsed);
      }
      url = page["@odata.nextLink"];
    }
    return out;
  }

  private body(input: EventInput) {
    const utc = (d: Date) => d.toISOString().replace("Z", "");
    return {
      subject: input.summary,
      body: { contentType: "HTML", content: input.descriptionHtml },
      start: { dateTime: utc(input.start), timeZone: "UTC" },
      end: { dateTime: utc(input.end), timeZone: "UTC" },
      attendees: input.attendee
        ? [{ emailAddress: { address: input.attendee.email, name: input.attendee.name }, type: "required" }]
        : [],
      categories: ["AMARA"],
      showAs: "busy",
      isReminderOn: true,
      allowNewTimeProposals: false,
      singleValueExtendedProperties: [
        { id: PROP_CODE, value: input.meta.code },
        { id: PROP_DATA, value: JSON.stringify(input.meta) },
      ],
    };
  }

  async createEvent(input: EventInput): Promise<CalendarEvent> {
    const ev = await this.request<GraphEvent>(`${this.calendarPath()}/events`, {
      method: "POST",
      body: JSON.stringify(this.body(input)),
    });
    return toCalendarEvent({ ...ev, singleValueExtendedProperties: this.body(input).singleValueExtendedProperties })!;
  }

  async updateEvent(id: string, input: EventInput): Promise<CalendarEvent> {
    const body = this.body(input);
    const ev = await this.request<GraphEvent>(`${this.user}/events/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify(body),
    });
    return toCalendarEvent({ ...ev, singleValueExtendedProperties: body.singleValueExtendedProperties })!;
  }

  async cancelEvent(id: string, reason?: string, message?: string): Promise<void> {
    // "cancel" envía la cancelación a los invitados; el organizador es el propietario.
    await this.request<void>(`${this.user}/events/${encodeURIComponent(id)}/cancel`, {
      method: "POST",
      body: JSON.stringify({ comment: message ?? reason ?? "Reserva cancelada." }),
    });
  }

  async setMeta(id: string, meta: BookingMeta): Promise<void> {
    await this.request(`${this.user}/events/${encodeURIComponent(id)}`, {
      method: "PATCH",
      body: JSON.stringify({ singleValueExtendedProperties: [{ id: PROP_DATA, value: JSON.stringify(meta) }] }),
    });
  }

  async createNotice(title: string, description: string): Promise<void> {
    const start = new Date(Date.now() + 3 * 60_000);
    const utc = (d: Date) => d.toISOString().replace("Z", "");
    await this.request(`${this.calendarPath()}/events`, {
      method: "POST",
      body: JSON.stringify({
        subject: title,
        body: { contentType: "Text", content: description },
        start: { dateTime: utc(start), timeZone: "UTC" },
        end: { dateTime: utc(new Date(start.getTime() + 5 * 60_000)), timeZone: "UTC" },
        showAs: "free",
        isReminderOn: true,
        reminderMinutesBeforeStart: 0,
      }),
    });
  }

  async findByCode(code: string): Promise<CalendarEvent | null> {
    const safe = code.replace(/'/g, "");
    const filter = `singleValueExtendedProperties/Any(ep: ep/id eq '${PROP_CODE}' and ep/value eq '${safe}')`;
    const page = await this.request<{ value: GraphEvent[] }>(
      `${this.user}/events?$filter=${encodeURIComponent(filter)}&${MicrosoftCalendarProvider.expand}&$top=5`,
    );
    const ev = page.value.find((e) => !e.isCancelled);
    return ev ? toCalendarEvent(ev) : null;
  }
}

function toCalendarEvent(ev: GraphEvent): CalendarEvent | null {
  if (ev.isCancelled) return null;
  const asUtc = (s: string) => new Date(/[zZ]|[+-]\d\d:\d\d$/.test(s) ? s : `${s}Z`);
  const dataProp = ev.singleValueExtendedProperties?.find((p) => p.id.toLowerCase() === PROP_DATA.toLowerCase());
  let booking: BookingMeta | undefined;
  if (dataProp) {
    try {
      booking = JSON.parse(dataProp.value) as BookingMeta;
    } catch {
      booking = undefined;
    }
  }
  return {
    id: ev.id,
    start: asUtc(ev.start.dateTime),
    end: asUtc(ev.end.dateTime),
    allDay: Boolean(ev.isAllDay),
    free: ev.showAs === "free",
    summary: ev.subject,
    booking,
  };
}
