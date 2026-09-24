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
    specialties: ["Masaje relajante", "Aromaterapia", "Rituales en pareja"],
    initials: "TS",
  },
  {
    id: "terapeuta-2",
    name: "Terapeuta de masaje",
    role: "Masoterapia y rituales sensoriales",
    bio: "Formación en técnicas de relajación profunda y terapias con calor. Cuida cada detalle del ritual para que la experiencia sea inolvidable.",
    years: 5,
    skills: ["masaje"],
    specialties: ["Rituales sensoriales", "Toques de calor", "Masaje en pareja"],
    initials: "TM",
  },
  {
    id: "esteticista-1",
    name: "Esteticista facial",
    role: "Cuidado de la piel",
    bio: "Experta en diagnóstico de piel y limpiezas profundas. Su prioridad es que salgas con un rostro luminoso y una piel respetada.",
    years: 7,
    skills: ["facial", "masaje"],
    specialties: ["Limpieza facial", "Alta frecuencia", "Masaje relajante"],
    initials: "EF",
  },
  {
    id: "salud-1",
    name: "Profesional de salud",
    role: "Sueroterapia y biorregulación",
    bio: "Personal de salud certificado en terapias intravenosas y protocolos biorreguladores Heel. Te acompaña durante toda la sesión.",
    years: 10,
    skills: ["sueroterapia"],
    specialties: ["Sueroterapia", "Protocolos Heel", "Valoración previa"],
    initials: "PS",
  },
];

export function getProfessional(id: string): Professional | undefined {
  return PROFESSIONALS.find((p) => p.id === id);
}

export function professionalsFor(skill: Skill): Professional[] {
  return PROFESSIONALS.filter((p) => p.skills.includes(skill));
}
