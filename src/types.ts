export type AppTab = 'datos' | 'nomina' | 'calificacion' | 'consolidado';

export type UserRole =
  | 'docente'
  | 'tutor'
  | 'coordinador'
  | 'dece'
  | 'secretaria'
  | 'rectorado';

export type Sexo = 'H' | 'M';

export type CourseId =
  | '1ro-egb'
  | '3ro-egb'
  | '4to-egb'
  | '5to-egb'
  | '6to-egb'
  | '7mo-egb'
  | '8vo-egb'
  | '9no-egb'
  | '10mo-egb'
  | '1ro-bgu'
  | '2do-bgu'
  | '3ro-bgu';

export interface CourseInfo {
  id: CourseId;
  label: string;
  fullName: string;
  nivel: 'EGB Elemental' | 'EGB Media' | 'EGB Superior' | 'Bachillerato (BGU)';
  paralelo: string;
}

export interface Student {
  id: string;
  apellidos: string;
  nombres: string;
  cedula: string;
  courseId: CourseId;
  paralelo: string;
  sexo: Sexo;
  observaciones?: string;
}

export interface CourseSubjectAssignment {
  courseId: CourseId;
  paralelo: string;
  subject: string;
  weeklyHours: number;
}

export interface Teacher {
  id: string;
  apellidosNombres: string;
  cedula: string;
  telefono: string;
  correo: string;
  defaultRole: UserRole;
  tutorCourseId?: CourseId;
  accessKey?: string;
  superAdminKey?: string;
  assignments: CourseSubjectAssignment[];
}

export type SkillCategory = 'Cognitivas' | 'Sociales' | 'Emocionales';

export interface SkillDefinition {
  id: SkillKey;
  category: SkillCategory;
  name: string;
  shortName: string;
  objective: string;
}

export type SkillKey =
  | 'autoconocimiento'
  | 'pensamiento_critico'
  | 'manejo_problemas'
  | 'toma_decisiones'
  | 'trabajo_equipo'
  | 'empatia'
  | 'manejo_conflictos'
  | 'comunicacion_asertiva'
  | 'manejo_emociones';

export type ScoreValue = 1 | 2 | 3 | 4;

export type ScaleCode = 'N' | 'O' | 'F' | 'S';

export type ScaleLabel = 'NUNCA' | 'OCASIONALMENTE' | 'FRECUENTEMENTE' | 'SIEMPRE';

export type Trimester = 'Primer Trimestre' | 'Segundo Trimestre' | 'Tercer Trimestre';

export type StudentSkillScores = Partial<Record<SkillKey, ScoreValue>>;

export interface EvaluationSheet {
  id: string; // `${schoolYear}|${trimester}|${date}|${courseId}|${subject}`
  schoolYear: string;
  trimester: Trimester;
  date: string; // YYYY-MM-DD
  courseId: CourseId;
  paralelo: string;
  subject: string;
  teacherName: string;
  teacherCedula: string;
  scores: Record<string, StudentSkillScores>; // studentId -> skill scores
  updatedAt: string;
}

export interface ActiveSession {
  role: UserRole;
  userName: string;
  cedula: string;
  tutorCourseId?: CourseId;
  isSuperAdmin?: boolean;
}

export interface LinkedSpreadsheet {
  id: string;
  name: string;
  url: string;
  lastSyncedAt?: string;
}
