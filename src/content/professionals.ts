import type { Service, Skill } from "./services";

/**
 * Equipo AMARA.
 * TODO(propietario): validar la biografía.
 * - `skills` define qué servicios puede atender cada profesional.
 * - Los masajes en pareja requieren 2 profesionales con la habilidad "masaje".
 * - `calendarId` (opcional): calendario propio del profesional dentro de la cuenta del
 *   propietario. Sus eventos se tomarán como tiempo no disponible para esa persona.
 */
export type Professional = {
  id: string;
  name: string;
  role: string;
  bio: string;
  /** Años de experiencia; se muestra como "más de N años". */
  years: number;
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
    skills: ["facial", "corporal", "masaje"],
    specialties: ["Rituales faciales", "Aromaterapia", "Masajes relajantes", "Rituales en pareja", "Moldeo corporal"],
    initials: "LO",
    photo: {
      src: "/images/lina-marcela.jpg",
      mini: "/images/lina-marcela-mini.jpg",
      alt: "Terapeuta de AMARA con uniforme rosado durante una sesión, entre velas y madera",
    },
  },
];

/** Con una sola persona en el equipo no se pregunta por el profesional al reservar. */
export const SOLO = PROFESSIONALS.length === 1;

/**
 * Un servicio se reserva en línea si hay suficientes profesionales para atenderlo.
 * Los rituales en pareja piden dos: con menos, se coordinan por WhatsApp.
 */
export function bookableOnline(service: Pick<Service, "skill" | "professionalsRequired">): boolean {
  return professionalsFor(service.skill).length >= service.professionalsRequired;
}

export function getProfessional(id: string): Professional | undefined {
  return PROFESSIONALS.find((p) => p.id === id);
}

export function professionalsFor(skill: Skill): Professional[] {
  return PROFESSIONALS.filter((p) => p.skills.includes(skill));
}
