import type { Skill } from "./services";

/**
 * Equipo AMARA.
 * TODO(propietario): reemplazar nombres, biografías y fotos con los datos reales del equipo.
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
  years: number;
  skills: Skill[];
  specialties: string[];
  initials: string;
  calendarId?: string;
};

export const PROFESSIONALS: Professional[] = [
  {
    id: "terapeuta-1",
    name: "Terapeuta de masaje senior",
    role: "Masoterapia y aromaterapia",
    bio: "Especialista en masaje relajante y aromaterapia. Diseña cada sinergia de aceites según lo que tu cuerpo necesita ese día.",
    years: 8,
    skills: ["masaje"],
    specialties: ["Masaje relajante", "Aromaterapia y pindas", "Rituales en pareja"],
    initials: "TS",
  },
  {
    id: "terapeuta-2",
    name: "Terapeuta de masaje",
    role: "Masoterapia y rituales sensoriales",
    bio: "Formación en técnicas de relajación profunda y terapias con calor. Cuida cada detalle del ritual para que la experiencia sea inolvidable.",
    years: 5,
    skills: ["masaje"],
    specialties: ["Pindas calientes", "Lavanda y CBD", "Rituales en pareja"],
    initials: "TM",
  },
  {
    id: "esteticista-1",
    name: "Esteticista facial y corporal",
    role: "Cuidado facial y corporal",
    bio: "Experta en cuidado de la piel, limpiezas profundas y aparatología corporal. Su prioridad es que salgas con una piel luminosa y respetada.",
    years: 7,
    skills: ["facial", "corporal", "masaje"],
    specialties: ["Rituales faciales", "Aparatología corporal", "Masaje relajante"],
    initials: "EF",
  },
];

export function getProfessional(id: string): Professional | undefined {
  return PROFESSIONALS.find((p) => p.id === id);
}

export function professionalsFor(skill: Skill): Professional[] {
  return PROFESSIONALS.filter((p) => p.skills.includes(skill));
}
