import { COURSES, getSubjectsForCourse, SKILLS } from '../data/seedData';
import {
  CourseId,
  EvaluationSheet,
  LinkedSpreadsheet,
  ScoreValue,
  Sexo,
  SkillKey,
  Student,
  Teacher,
  Trimester,
} from '../types';
import {
  computeStudentRowAverage,
  getLatestSheetsBySubjectForPeriod,
  mapScoreToMinedecQualitative,
  scoreToScaleLabel,
  SKILL_KEYS,
} from '../utils/evaluation';

const REQUIRED_TABS = [
  'Nomina_Estudiantes',
  'Carga_Horaria_Docentes',
  'Calificaciones',
  'Consolidado_Resumen',
] as const;

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const match = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);
  if (match && match[1]) return match[1];
  return trimmed;
}

async function apiFetch(url: string, accessToken: string, options: RequestInit = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg =
      data?.error?.message || `Error ${res.status} al comunicarse con Google Workspace.`;
    throw new Error(msg);
  }
  return data;
}

const DEFAULT_SHEET_TITLE = 'Andes College - Comportamiento 2026-2027';

export async function listAppSpreadsheets(
  accessToken: string
): Promise<LinkedSpreadsheet[]> {
  try {
    const q = encodeURIComponent(
      "mimeType='application/vnd.google-apps.spreadsheet' and trashed=false"
    );
    const url = `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,webViewLink,modifiedTime)&orderBy=modifiedTime desc&pageSize=15`;
    const data = await apiFetch(url, accessToken);
    const files = (data.files ?? []) as Array<{
      id: string;
      name: string;
      webViewLink?: string;
      modifiedTime?: string;
    }>;
    return files.map((f) => ({
      id: f.id,
      name: f.name,
      url: f.webViewLink || `https://docs.google.com/spreadsheets/d/${f.id}/edit`,
      lastSyncedAt: f.modifiedTime,
    }));
  } catch {
    return [];
  }
}

export async function createAndesSpreadsheet(
  accessToken: string,
  title = 'Andes College - Comportamiento 2026-2027'
): Promise<LinkedSpreadsheet> {
  const body = {
    properties: { title, locale: 'es_EC' },
    sheets: REQUIRED_TABS.map((t) => ({ properties: { title: t } })),
  };
  const data = await apiFetch(
    'https://sheets.googleapis.com/v4/spreadsheets',
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
  return {
    id: data.spreadsheetId,
    name: data.properties?.title || title,
    url: data.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${data.spreadsheetId}/edit`,
  };
}

export async function ensureSpreadsheetTabs(
  accessToken: string,
  spreadsheetId: string
): Promise<LinkedSpreadsheet> {
  const meta = await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}?fields=spreadsheetId,properties.title,spreadsheetUrl,sheets.properties.title`,
    accessToken
  );

  const existingTitles = new Set<string>(
    (meta.sheets ?? []).map((s: { properties?: { title?: string } }) => s.properties?.title || '')
  );

  const missingTabs = REQUIRED_TABS.filter((tab) => !existingTitles.has(tab));
  if (missingTabs.length > 0) {
    await apiFetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}:batchUpdate`,
      accessToken,
      {
        method: 'POST',
        body: JSON.stringify({
          requests: missingTabs.map((title) => ({
            addSheet: { properties: { title } },
          })),
        }),
      }
    );
  }

  return {
    id: meta.spreadsheetId,
    name: meta.properties?.title || 'Hoja de Cálculo Conectada',
    url: meta.spreadsheetUrl || `https://docs.google.com/spreadsheets/d/${meta.spreadsheetId}/edit`,
  };
}

export function buildSheetsPayload(
  students: Student[],
  teachers: Teacher[],
  sheets: EvaluationSheet[]
) {
  const courseMap = new Map(COURSES.map((c) => [c.id, c]));
  const studentMap = new Map(students.map((s) => [s.id, s]));

  // 1. Nomina_Estudiantes
  const nominaRows: string[][] = [
    ['ID', 'APELLIDOS', 'NOMBRES', 'CEDULA', 'CURSO_ID', 'CURSO', 'PARALELO', 'SEXO'],
    ...students.map((s) => [
      s.id,
      s.apellidos,
      s.nombres,
      s.cedula || '',
      s.courseId,
      courseMap.get(s.courseId)?.label ?? s.courseId,
      s.paralelo,
      s.sexo,
    ]),
  ];

  // 2. Carga_Horaria_Docentes
  const cargaRows: string[][] = [
    ['DOCENTE', 'CEDULA', 'TELEFONO', 'CORREO', 'CURSO_ID', 'CURSO', 'PARALELO', 'ASIGNATURA', 'HORAS_SEMANALES'],
  ];
  for (const t of teachers) {
    if (t.assignments.length === 0) {
      cargaRows.push([t.apellidosNombres, t.cedula, t.telefono, t.correo, '', '', '', 'Sin asignación', '0']);
    } else {
      for (const a of t.assignments) {
        cargaRows.push([
          t.apellidosNombres,
          t.cedula,
          t.telefono,
          t.correo,
          a.courseId,
          courseMap.get(a.courseId)?.label ?? a.courseId,
          a.paralelo,
          a.subject,
          String(a.weeklyHours),
        ]);
      }
    }
  }

  // 3. Calificaciones
  const califHeaders = [
    'ID_HOJA',
    'ANIO_LECTIVO',
    'TRIMESTRE',
    'FECHA',
    'CURSO_ID',
    'CURSO',
    'PARALELO',
    'ASIGNATURA',
    'DOCENTE',
    'DOCENTE_CEDULA',
    'ESTUDIANTE_ID',
    'ESTUDIANTE',
    'SEXO',
    ...SKILLS.map((sk) => sk.name.toUpperCase()),
    'PROMEDIO_EXACTO',
    'VALOR_1_A_4',
    'INDICADOR',
    'ACTUALIZADO',
  ];

  const califRows: string[][] = [califHeaders];
  for (const sheet of sheets) {
    const courseLabel = courseMap.get(sheet.courseId)?.label ?? sheet.courseId;
    for (const [studentId, sc] of Object.entries(sheet.scores)) {
      const avg = computeStudentRowAverage(sc);
      if (avg.completedCount === 0) continue;
      const st = studentMap.get(studentId);
      califRows.push([
        sheet.id,
        sheet.schoolYear,
        sheet.trimester,
        sheet.date,
        sheet.courseId,
        courseLabel,
        sheet.paralelo,
        sheet.subject,
        sheet.teacherName,
        sheet.teacherCedula,
        studentId,
        st ? `${st.apellidos} ${st.nombres}` : studentId,
        st?.sexo ?? '',
        ...SKILL_KEYS.map((k) => (sc[k] ? String(sc[k]) : '')),
        avg.exact !== null ? avg.exact.toFixed(2) : '',
        avg.rounded !== null ? String(avg.rounded) : '',
        avg.label ?? '',
        sheet.updatedAt,
      ]);
    }
  }

  // 4. Consolidado_Resumen (grouped by unique schoolYear + trimester + courseId)
  const consolidadoRows: string[][] = [
    [
      'ANIO_LECTIVO',
      'TRIMESTRE',
      'ULTIMA_FECHA',
      'CURSO_ID',
      'CURSO',
      'ESTUDIANTE',
      'MATERIAS_REGISTRADAS',
      'PROMEDIO_1_A_4',
      'VALOR_1_A_4',
      'INDICADOR',
      'CUANTITATIVO_10',
      'CUALITATIVO_MINEDEC',
      'DESCRIPCION',
    ],
  ];

  const periodCourseCombos = new Set<string>();
  for (const sh of sheets) {
    periodCourseCombos.add(`${sh.schoolYear}|${sh.trimester}|${sh.courseId}`);
  }

  for (const combo of periodCourseCombos) {
    const [schoolYear, trimester, courseId] = combo.split('|') as [string, Trimester, CourseId];
    const latestMap = getLatestSheetsBySubjectForPeriod(sheets, courseId, schoolYear, trimester);
    const courseSubjects = getSubjectsForCourse(courseId, teachers).map((s) => s.subject);
    const maxDate = Object.values(latestMap)
      .map((s) => s.date)
      .sort()
      .pop() ?? '';
    const courseLabel = courseMap.get(courseId)?.label ?? courseId;

    const courseStudents = students.filter((s) => s.courseId === courseId);
    for (const st of courseStudents) {
      const avgs: number[] = [];
      for (const sub of Object.keys(latestMap)) {
        const sc = latestMap[sub]?.scores[st.id];
        if (sc) {
          const r = computeStudentRowAverage(sc);
          if (r.exact !== null) avgs.push(r.exact);
        }
      }
      const finalExact =
        avgs.length > 0 ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null;
      const finalRounded =
        finalExact !== null
          ? (Math.min(4, Math.max(1, Math.round(finalExact))) as ScoreValue)
          : null;
      const minedec = mapScoreToMinedecQualitative(finalExact);

      consolidadoRows.push([
        schoolYear,
        trimester,
        maxDate,
        courseId,
        courseLabel,
        `${st.apellidos} ${st.nombres}`,
        `${avgs.length}/${courseSubjects.length || Object.keys(latestMap).length}`,
        finalExact !== null ? finalExact.toFixed(2) : '',
        finalRounded !== null ? String(finalRounded) : '',
        finalRounded !== null ? scoreToScaleLabel(finalRounded) : '',
        minedec.cuant,
        minedec.cualit,
        minedec.descriptor,
      ]);
    }
  }

  return { nominaRows, cargaRows, califRows, consolidadoRows };
}

export async function syncAllToGoogleSheets(
  accessToken: string,
  spreadsheetId: string,
  students: Student[],
  teachers: Teacher[],
  sheets: EvaluationSheet[]
): Promise<{
  studentsCount: number;
  califRowsCount: number;
  consolidadoRowsCount: number;
}> {
  await ensureSpreadsheetTabs(accessToken, spreadsheetId);
  const { nominaRows, cargaRows, califRows, consolidadoRows } = buildSheetsPayload(
    students,
    teachers,
    sheets
  );

  // Clear existing ranges first so deleted rows don't linger
  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchClear`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        ranges: REQUIRED_TABS.map((t) => `${t}!A1:Z5000`),
      }),
    }
  );

  await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchUpdate`,
    accessToken,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          { range: 'Nomina_Estudiantes!A1', values: nominaRows },
          { range: 'Carga_Horaria_Docentes!A1', values: cargaRows },
          { range: 'Calificaciones!A1', values: califRows },
          { range: 'Consolidado_Resumen!A1', values: consolidadoRows },
        ],
      }),
    }
  );

  return {
    studentsCount: nominaRows.length - 1,
    califRowsCount: califRows.length - 1,
    consolidadoRowsCount: consolidadoRows.length - 1,
  };
}

export async function loadFromGoogleSheets(
  accessToken: string,
  spreadsheetId: string
): Promise<{
  students: Student[] | null;
  sheets: EvaluationSheet[] | null;
}> {
  await ensureSpreadsheetTabs(accessToken, spreadsheetId);
  const ranges = [
    'Nomina_Estudiantes!A2:H5000',
    'Calificaciones!A2:Z5000',
  ]
    .map((r) => `ranges=${encodeURIComponent(r)}`)
    .join('&');

  const data = await apiFetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values:batchGet?${ranges}`,
    accessToken
  );

  const valueRanges = (data.valueRanges ?? []) as Array<{ values?: string[][] }>;
  const nominaValues = valueRanges[0]?.values ?? [];
  const califValues = valueRanges[1]?.values ?? [];

  let parsedStudents: Student[] | null = null;
  if (nominaValues.length > 0) {
    parsedStudents = nominaValues
      .filter((row) => row[0] && row[1] && row[4])
      .map((row) => ({
        id: row[0],
        apellidos: row[1],
        nombres: row[2] || '',
        cedula: row[3] || '',
        courseId: row[4] as CourseId,
        paralelo: row[6] || 'A',
        sexo: (row[7] === 'M' ? 'M' : 'H') as Sexo,
      }));
  }

  let parsedSheets: EvaluationSheet[] | null = null;
  if (califValues.length > 0) {
    const sheetMap = new Map<string, EvaluationSheet>();
    for (const row of califValues) {
      const [
        id,
        schoolYear,
        trimester,
        date,
        courseId,
        ,
        paralelo,
        subject,
        teacherName,
        teacherCedula,
        studentId,
      ] = row;
      if (!id || !studentId || !courseId || !subject) continue;

      if (!sheetMap.has(id)) {
        sheetMap.set(id, {
          id,
          schoolYear: schoolYear || '2026 - 2027',
          trimester: (trimester as Trimester) || 'Primer Trimestre',
          date: date || '2026-12-13',
          courseId: courseId as CourseId,
          paralelo: paralelo || 'A',
          subject,
          teacherName: teacherName || '',
          teacherCedula: teacherCedula || '',
          scores: {},
          updatedAt: row[25] || new Date().toISOString(),
        });
      }

      const targetSheet = sheetMap.get(id)!;
      const skillScores: Partial<Record<SkillKey, ScoreValue>> = {};
      SKILL_KEYS.forEach((key, idx) => {
        const raw = Number(row[13 + idx]);
        if (raw >= 1 && raw <= 4) {
          skillScores[key] = raw as ScoreValue;
        }
      });
      targetSheet.scores[studentId] = skillScores;
    }
    parsedSheets = Array.from(sheetMap.values());
  }

  return { students: parsedStudents, sheets: parsedSheets };
}

export async function autoSyncToInstitutionalSheet(
  accessToken: string,
  currentLinked: LinkedSpreadsheet | null,
  students: Student[],
  teachers: Teacher[],
  sheets: EvaluationSheet[]
): Promise<{
  linkedSheet: LinkedSpreadsheet;
  summary: { studentsCount: number; califRowsCount: number; consolidadoRowsCount: number };
}> {
  let target = currentLinked;

  if (!target) {
    const existingFiles = await listAppSpreadsheets(accessToken);
    const matched = existingFiles.find((f) => f.name === DEFAULT_SHEET_TITLE) ?? existingFiles[0];
    if (matched) {
      target = await ensureSpreadsheetTabs(accessToken, matched.id);
    } else {
      target = await createAndesSpreadsheet(accessToken, DEFAULT_SHEET_TITLE);
    }
  }

  const summary = await syncAllToGoogleSheets(
    accessToken,
    target.id,
    students,
    teachers,
    sheets
  );

  return {
    linkedSheet: {
      ...target,
      lastSyncedAt: new Date().toISOString(),
    },
    summary,
  };
}

