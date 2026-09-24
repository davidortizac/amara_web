/**
 * Metadatos de una reserva AMARA guardados dentro del propio evento del
 * calendario (propiedades privadas). Así el calendario del propietario es la
 * única fuente de verdad y no se necesita base de datos.
 */
export type BookingMeta = {
  code: string;
  name: string;
  email: string;
  phone: string;
  /** Tramos de la visita: servicio, profesionales y desfase en minutos desde el inicio. */
  items: { s: string; p: string[]; o: number }[];
  /** Cliente pidió profesional específico (por servicio). */
  pref?: Record<string, string>;
  /** Notas del cliente (recortadas). */
  n?: string;
  /** Fecha de creación ISO. */
  c: string;
};

export type CalendarEvent = {
  id: string;
  start: Date;
  end: Date;
  allDay: boolean;
  /** El evento no bloquea tiempo (marcado como "libre"). */
  free: boolean;
  summary?: string;
  booking?: BookingMeta;
};

export type EventInput = {
  summary: string;
  descriptionText: string;
  descriptionHtml: string;
  start: Date;
  end: Date;
  attendee?: { email: string; name: string };
  meta: BookingMeta;
};

export interface CalendarProvider {
  readonly name: "google" | "microsoft" | "mock";
  /** Eventos del calendario principal (o de `calendarId`) que se cruzan con el rango. */
  listEvents(start: Date, end: Date, calendarId?: string): Promise<CalendarEvent[]>;
  createEvent(input: EventInput): Promise<CalendarEvent>;
  updateEvent(id: string, input: EventInput): Promise<CalendarEvent>;
  cancelEvent(id: string, reason?: string): Promise<void>;
  findByCode(code: string): Promise<CalendarEvent | null>;
}

export class CalendarError extends Error {
  constructor(
    message: string,
    readonly status?: number,
  ) {
    super(message);
    this.name = "CalendarError";
  }
}
