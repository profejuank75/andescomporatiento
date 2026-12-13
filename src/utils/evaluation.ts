import {
  EvaluationSheet,
  ScaleCode,
  ScaleLabel,
  ScoreValue,
  SkillKey,
  Student,
  StudentSkillScores,
  UserRole,
} from '../types';

export const SKILL_KEYS: SkillKey[] = [
  'autoconocimiento',
  'pensamiento_critico',
  'manejo_problemas',
  'toma_decisiones',
  'trabajo_equipo',
  'empatia',
  'manejo_conflictos',
  'comunicacion_asertiva',
  'manejo_emociones',
];

export const CONSOLIDATED_ALLOWED_ROLES: UserRole[] = [
  'tutor',
  'rectorado',
  'secretaria',
  'coordinador',
  'dece',
];

export function canAccessConsolidado(role: UserRole): boolean {
  return CONSOLIDATED_ALLOWED_ROLES.includes(role);
}

export function getRoleDisplayName(role: UserRole): string {
  switch (role) {
    case 'docente':
      return 'Docente de Materia';
    case 'tutor':
      return 'Docente Tutor';
    case 'coordinador':
      return 'Coordinador Académico';
    case 'dece':
      return 'DECE';
    case 'secretaria':
      return 'Secretaría';
    case 'rectorado':
      return 'Rectorado';
  }
}

export function scoreToScaleCode(score: number): ScaleCode {
  const rounded = Math.round(score);
  if (rounded >= 4) return 'S';
  if (rounded === 3) return 'F';
  if (rounded === 2) return 'O';
  return 'N';
}

export function scoreToScaleLabel(score: number): ScaleLabel {
  const rounded = Math.round(score);
  if (rounded >= 4) return 'SIEMPRE';
  if (rounded === 3) return 'FRECUENTEMENTE';
  if (rounded === 2) return 'OCASIONALMENTE';
  return 'NUNCA';
}

export function computeStudentRowAverage(scores?: StudentSkillScores): {
  exact: number | null;
  rounded: ScoreValue | null;
  code: ScaleCode | null;
  label: ScaleLabel | null;
  completedCount: number;
} {
  if (!scores) {
    return { exact: null, rounded: null, code: null, label: null, completedCount: 0 };
  }
  const values = SKILL_KEYS.map((key) => scores[key]).filter(
    (v): v is ScoreValue => typeof v === 'number' && v >= 1 && v <= 4
  );

  if (values.length === 0) {
    return { exact: null, rounded: null, code: null, label: null, completedCount: 0 };
  }

  const sum = values.reduce((acc, v) => acc + v, 0);
  const exact = sum / values.length;
  const clampedRounded = Math.min(4, Math.max(1, Math.round(exact))) as ScoreValue;

  return {
    exact,
    rounded: clampedRounded,
    code: scoreToScaleCode(clampedRounded),
    label: scoreToScaleLabel(clampedRounded),
    completedCount: values.length,
  };
}

export function computeSkillColumnAverages(
  students: Student[],
  scoresMap: Record<string, StudentSkillScores>
): Record<SkillKey, { exact: number | null; rounded: ScoreValue | null; code: ScaleCode | null }> {
  const result = {} as Record<
    SkillKey,
    { exact: number | null; rounded: ScoreValue | null; code: ScaleCode | null }
  >;

  for (const key of SKILL_KEYS) {
    const vals = students
      .map((s) => scoresMap[s.id]?.[key])
      .filter((v): v is ScoreValue => typeof v === 'number' && v >= 1 && v <= 4);

    if (vals.length === 0) {
      result[key] = { exact: null, rounded: null, code: null };
    } else {
      const exact = vals.reduce((a, b) => a + b, 0) / vals.length;
      const rounded = Math.min(4, Math.max(1, Math.round(exact))) as ScoreValue;
      result[key] = {
        exact,
        rounded,
        code: scoreToScaleCode(rounded),
      };
    }
  }

  return result;
}

export function computeDistributionBySex(
  students: Student[],
  scoresMap: Record<string, StudentSkillScores>
): Record<ScaleCode, { H: number; M: number; total: number }> {
  const dist: Record<ScaleCode, { H: number; M: number; total: number }> = {
    N: { H: 0, M: 0, total: 0 },
    O: { H: 0, M: 0, total: 0 },
    F: { H: 0, M: 0, total: 0 },
    S: { H: 0, M: 0, total: 0 },
  };

  for (const student of students) {
    const rowAvg = computeStudentRowAverage(scoresMap[student.id]);
    if (rowAvg.code) {
      dist[rowAvg.code][student.sexo] += 1;
      dist[rowAvg.code].total += 1;
    }
  }

  return dist;
}

export function mapScoreToMinedecQualitative(avg1to4: number | null): {
  cuant: string;
  cualit: string;
  descriptor: string;
} {
  if (avg1to4 === null) {
    return { cuant: '—', cualit: '—', descriptor: 'Sin registros suficientes' };
  }
  const cuantNum = Math.min(10, Math.max(1, Number((avg1to4 * 2.5).toFixed(1))));
  const cuant = Number.isInteger(cuantNum) ? `${cuantNum}` : cuantNum.toFixed(1);

  if (avg1to4 >= 3.75) {
    return {
      cuant,
      cualit: 'A+',
      descriptor: 'Desarrollo socioemocional ejemplar (Siempre)',
    };
  }
  if (avg1to4 >= 3.25) {
    return {
      cuant,
      cualit: 'A',
      descriptor: 'Convivencia armónica y autorregulación consolidada',
    };
  }
  if (avg1to4 >= 2.75) {
    return {
      cuant,
      cualit: 'B+',
      descriptor: 'Cumple frecuentemente los criterios de convivencia',
    };
  }
  if (avg1to4 >= 2.25) {
    return {
      cuant,
      cualit: 'B',
      descriptor: 'Desarrollo en proceso; requiere acompañamiento formativo',
    };
  }
  if (avg1to4 >= 1.5) {
    return {
      cuant,
      cualit: 'C',
      descriptor: 'Ocasional; requiere seguimiento tutoría y DECE',
    };
  }
  return {
    cuant,
    cualit: 'D',
    descriptor: 'Alerta temprana; intervención psicopedagógica prioritaria',
  };
}

export function buildSheetId(params: {
  schoolYear: string;
  trimester: string;
  date: string;
  courseId: string;
  subject: string;
}): string {
  return `${params.schoolYear}|${params.trimester}|${params.date}|${params.courseId}|${params.subject}`;
}

export function validateEcuadorianCedula(cedula: string): boolean {
  const clean = cedula.trim();
  if (!clean) return true; // optional until filled
  return /^\d{9,10}$/.test(clean);
}

export function downloadCsv(filename: string, rows: string[][]): void {
  const escapeCell = (cell: string) => {
    const str = String(cell ?? '');
    if (/[",\n;]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' + rows.map((row) => row.map(escapeCell).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function sheetHasAnyScores(sheet?: EvaluationSheet | null): boolean {
  if (!sheet || !sheet.scores) return false;
  return Object.values(sheet.scores).some((sc) =>
    SKILL_KEYS.some((key) => {
      const val = sc?.[key];
      return typeof val === 'number' && val >= 1 && val <= 4;
    })
  );
}

export function getLatestSheetsBySubjectForPeriod(
  sheets: EvaluationSheet[],
  courseId: string,
  schoolYear: string,
  trimester: string,
  maxDate?: string
): Record<string, EvaluationSheet> {
  const filtered = sheets
    .filter(
      (s) =>
        s.courseId === courseId &&
        s.schoolYear === schoolYear &&
        s.trimester === trimester &&
        (!maxDate || s.date <= maxDate) &&
        sheetHasAnyScores(s)
    )
    .sort((a, b) => a.date.localeCompare(b.date));

  const map: Record<string, EvaluationSheet> = {};
  for (const sheet of filtered) {
    map[sheet.subject] = sheet;
  }
  return map;
}
