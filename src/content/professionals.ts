import type { Service, Skill } from "./services";

/**
 * Equipo AMARA.
 * TODO(propietario): validar la biografía.
 * - `skills` define qué servicios puede atender cada profesional. Vacío: el perfil se
 *   muestra en la página, pero todavía no recibe reservas en línea.
 * - `specialties` describe su formación; no todo lo que aparece ahí está en el catálogo.
 * - Los masajes en pareja requieren 2 profesionales con la habilidad "masaje".
 * - `calendarId` (opcional): calendario propio del profesional dentro de la cuenta del
 *   propietario. Sus eventos se tomarán como tiempo no disponible para esa persona.
 */
export type Professional = {
  id: string;
  name: string;
  role: string;
  bio: string;
  /** Años de experiencia, para el mínimo del equipo que muestra la portada. */
  years: number;
  /** Cómo se escribe la experiencia, p. ej. "8 años de experiencia". */
  experience: string;
  skills: Skill[];
  specialties: string[];
  initials: string;
  /** Foto para la portada (4:5) y miniatura cuadrada. Sin foto se muestran las iniciales. */
  photo?: { src: string; mini: string; alt: string };
  calendarId?: string;
};

export const PROFESSIONALS: Professional[] = [
  {
    id: "lina-ortiz",
    name: "Lina Marcela Ortiz",
    role: "Cosmetología y bienestar",
    bio: "Te acompaña en cada ritual de principio a fin: facial, aromaterapia, masajes relajantes, experiencias en pareja y tratamientos corporales.",
    years: 5,
    experience: "Más de 5 años de experiencia",
    skills: ["facial", "corporal", "masaje"],
    specialties: ["Rituales faciales", "Aromaterapia", "Masajes relajantes", "Rituales en pareja", "Moldeo corporal"],
    initials: "LO",
    photo: {
      src: "/images/lina-marcela.jpg",
      mini: "/images/lina-marcela-mini.jpg",
      alt: "Terapeuta de AMARA con uniforme rosado durante una sesión, entre velas y madera",
    },
  },
  {
    id: "isabel-ramirez",
    name: "Isabel Cristina Ramírez Acevedo",
    role: "Enfermera y cosmetóloga",
    bio: "Une la enfermería y la cosmetología en el cuidado de la piel y el bienestar.",
    years: 5,
    experience: "5 años de experiencia",
    // TODO(propietario): confirmar qué rituales atiende y su horario antes de darle agenda.
    skills: [],
    specialties: ["Cosmetología", "Enfermería"],
    initials: "IR",
    photo: {
      src: "/images/isabel-ramirez.jpg",
      mini: "/images/isabel-ramirez-mini.jpg",
      alt: "Isabel Cristina Ramírez, con uniforme rosado, realiza un masaje facial a una clienta",
    },
  },
  {
    id: "yessica-gutierrez",
    name: "Yessica Gutiérrez",
    role: "Cosmetóloga",
    bio: "Especializada en cuidado facial, limpiezas profundas, depilación y masajes relajantes.",
    years: 8,
    experience: "8 años de experiencia",
    // TODO(propietario): confirmar qué rituales atiende y su horario antes de darle agenda.
    skills: [],
    specialties: ["Cuidado facial", "Limpiezas profundas", "Depilación", "Masajes relajantes"],
    initials: "YG",
    photo: {
      src: "/images/yessica-facial.jpg",
      mini: "/images/yessica-facial-mini.jpg",
      alt: "Yessica Gutiérrez, con uniforme rosado y guantes, realiza un facial a una clienta",
    },
  },
];

/** Quienes reciben reservas en línea. */
export const BOOKABLE_TEAM = PROFESSIONALS.filter((p) => p.skills.length > 0);

/** Si solo una persona recibe reservas, no se pregunta por el profesional al reservar. */
export const SOLO = BOOKABLE_TEAM.length === 1;

/**
 * Un servicio se confirma al instante si hay suficientes profesionales para atenderlo.
 * Los rituales en pareja piden dos: con menos, la reserva entra como solicitud, aparta
 * el horario y el spa la confirma desde el panel.
 */
export function instantBooking(service: Pick<Service, "skill" | "professionalsRequired">): boolean {
  return professionalsFor(service.skill).length >= service.professionalsRequired;
}

export function getProfessional(id: string): Professional | undefined {
  return PROFESSIONALS.find((p) => p.id === id);
}

export function professionalsFor(skill: Skill): Professional[] {
  return PROFESSIONALS.filter((p) => p.skills.includes(skill));
}
