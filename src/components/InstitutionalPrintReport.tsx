import React from 'react';
import { COURSES, SKILLS } from '../data/seedData';
import {
  CourseId,
  EvaluationSheet,
  ScaleCode,
  ScoreValue,
  Student,
  StudentSkillScores,
  Teacher,
  Trimester,
} from '../types';
import {
  computeSkillColumnAverages,
  computeStudentRowAverage,
  mapScoreToMinedecQualitative,
  scoreToScaleCode,
  scoreToScaleLabel,
} from '../utils/evaluation';

interface InstitutionalPrintReportProps {
  mode: 'calificacion' | 'consolidado';
  students: Student[];
  teachers: Teacher[];
  schoolYear: string;
  trimester: Trimester;
  date: string;
  courseId: CourseId;
  // Calificacion-specific props
  subject?: string;
  teacherName?: string;
  draftScores?: Record<string, StudentSkillScores>;
  // Consolidado-specific props
  subjects?: string[];
  latestSheetsBySubject?: Record<string, EvaluationSheet>;
  tutorName?: string;
}

const SCALE_ITEMS: Array<{
  code: ScaleCode;
  val: number;
  label: string;
  meaning: string;
  range: string;
  barColor: string;
  badgeBg: string;
  badgeText: string;
}> = [
  {
    code: 'S',
    val: 4,
    label: 'SIEMPRE',
    meaning: 'Demuestra de manera constante habilidades cognitivas, sociales y emocionales.',
    range: '3.50 - 4.00',
    barColor: '#10965C',
    badgeBg: '#DCFCE7',
    badgeText: '#166534',
  },
  {
    code: 'F',
    val: 3,
    label: 'FRECUENTEMENTE',
    meaning: 'Muestra de forma regular actitudes positivas de convivencia y autorregulación.',
    range: '2.50 - 3.49',
    barColor: '#0277BD',
    badgeBg: '#E0F2FE',
    badgeText: '#075985',
  },
  {
    code: 'O',
    val: 2,
    label: 'OCASIONALMENTE',
    meaning: 'Evidencia las habilidades de manera intermitente; requiere acompañamiento.',
    range: '1.50 - 2.49',
    barColor: '#E68A00',
    badgeBg: '#FEF3C7',
    badgeText: '#92400E',
  },
  {
    code: 'N',
    val: 1,
    label: 'NUNCA',
    meaning: 'Dificultad persistente; requiere seguimiento formativo de tutoría y DECE.',
    range: '1.00 - 1.49',
    barColor: '#DC2626',
    badgeBg: '#FEE2E2',
    badgeText: '#991B1B',
  },
];

function formatDisplayDate(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0].slice(-2)}`;
  }
  return isoDate;
}

function formatCurrentTimestamp(): string {
  const now = new Date();
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yy = String(now.getFullYear()).slice(-2);
  const hh = String(now.getHours()).padStart(2, '0');
  const min = String(now.getMinutes()).padStart(2, '0');
  return `${dd}/${mm}/${yy} ${hh}:${min}`;
}

function abbreviateSubject(subject: string): string {
  const map: Record<string, string> = {
    'Lengua y Literatura': 'Lengua',
    'Matemática': 'Matem.',
    'Matemáticas': 'Matem.',
    'Estudios Sociales': 'E. Soc.',
    'Ciencias Naturales': 'CC.NN.',
    'Inglés': 'Inglés',
    'Educación Cultural y Artística': 'ECA',
    'Educación Cultural y Artística (Música)': 'ECA Mús.',
    'Educación Física': 'Ed. Fís.',
    'Computación': 'Comput.',
    'Robótica e Informática': 'Robót.',
    'Animación a la Lectura': 'Anim. Lec.',
    'Acompañamiento Integral en el Aula': 'Acomp.',
    'Orientación Vocacional y Profesional': 'OVP',
    'Física': 'Física',
    'Química': 'Química',
    'Biología': 'Biología',
    'Historia': 'Historia',
    'Filosofía': 'Filosofía',
    'Educación para la Ciudadanía': 'Ciudad.',
    'Emprendimiento y Gestión': 'Emprend.',
    'Cívica': 'Cívica',
  };
  return map[subject] ?? (subject.length > 8 ? `${subject.slice(0, 7)}.` : subject);
}

export const InstitutionalPrintReport: React.FC<InstitutionalPrintReportProps> = ({
  mode,
  students,
  teachers,
  schoolYear,
  trimester,
  date,
  courseId,
  subject = '',
  teacherName = '',
  draftScores = {},
  subjects = [],
  latestSheetsBySubject = {},
  tutorName = '',
}) => {
  const courseInfo = COURSES.find((c) => c.id === courseId) ?? COURSES[0];

  const courseStudents = [...students]
    .filter((s) => s.courseId === courseId)
    .sort((a, b) =>
      `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`)
    );

  const isDense = courseStudents.length > 10;
  const isVeryDense = courseStudents.length > 18;

  const maleCount = courseStudents.filter((s) => s.sexo === 'H').length;
  const femaleCount = courseStudents.filter((s) => s.sexo === 'M').length;

  const secretariaTeacher = teachers.find((t) => t.defaultRole === 'secretaria');
  const secretariaLabel = secretariaTeacher
    ? `Abg. ${secretariaTeacher.apellidosNombres}`
    : 'Abg. POMBOZA CAIZA YOSELIN SOLANGE';

  const studentMetrics = courseStudents.map((student) => {
    if (mode === 'calificacion') {
      const sc = draftScores[student.id] ?? {};
      const avg = computeStudentRowAverage(sc);
      const minedec = mapScoreToMinedecQualitative(avg.exact);
      return {
        student,
        scores: sc,
        exact: avg.exact,
        rounded: avg.rounded,
        code: avg.code,
        label: avg.label,
        cuant: minedec.cuant,
        cualit: minedec.cualit,
        subjectResults: {} as Record<
          string,
          { val: ScoreValue | null; code: string | null }
        >,
      };
    }

    const subjectResults: Record<
      string,
      { val: ScoreValue | null; code: string | null }
    > = {};
    const validAvgs: number[] = [];

    for (const sub of subjects) {
      const sheet = latestSheetsBySubject[sub];
      if (sheet && sheet.scores[student.id]) {
        const avg = computeStudentRowAverage(sheet.scores[student.id]);
        subjectResults[sub] = { val: avg.rounded, code: avg.code };
        if (avg.exact !== null) validAvgs.push(avg.exact);
      } else {
        subjectResults[sub] = { val: null, code: null };
      }
    }

    const exact =
      validAvgs.length > 0
        ? validAvgs.reduce((a, b) => a + b, 0) / validAvgs.length
        : null;
    const rounded =
      exact !== null
        ? (Math.min(4, Math.max(1, Math.round(exact))) as ScoreValue)
        : null;
    const code = rounded !== null ? scoreToScaleCode(rounded) : null;
    const label = rounded !== null ? scoreToScaleLabel(rounded) : null;
    const minedec = mapScoreToMinedecQualitative(exact);

    return {
      student,
      scores: {} as StudentSkillScores,
      exact,
      rounded,
      code,
      label,
      cuant: minedec.cuant,
      cualit: minedec.cualit,
      subjectResults,
    };
  });

  const evaluatedMetrics = studentMetrics.filter((m) => m.exact !== null);
  const overallExact =
    evaluatedMetrics.length > 0
      ? evaluatedMetrics.reduce((acc, m) => acc + (m.exact ?? 0), 0) /
        evaluatedMetrics.length
      : null;
  const overallMinedec = mapScoreToMinedecQualitative(overallExact);
  const overallCode = overallExact !== null ? scoreToScaleCode(overallExact) : null;
  const overallLabel = overallExact !== null ? scoreToScaleLabel(overallExact) : null;

  const scaleCounts: Record<ScaleCode, number> = { S: 0, F: 0, O: 0, N: 0 };
  for (const m of evaluatedMetrics) {
    if (m.code) scaleCounts[m.code] += 1;
  }
  const totalEvaluated = evaluatedMetrics.length;

  const rankedStudents = [...evaluatedMetrics]
    .sort((a, b) => (b.exact ?? 0) - (a.exact ?? 0))
    .slice(0, 3);

  const belowMinimumStudents = evaluatedMetrics.filter(
    (m) => (m.exact ?? 4) < 2.5
  );

  const columnAverages =
    mode === 'calificacion'
      ? computeSkillColumnAverages(courseStudents, draftScores)
      : null;

  const submittedSubjectsCount =
    mode === 'consolidado'
      ? subjects.filter((sub) => Boolean(latestSheetsBySubject[sub])).length
      : 0;

  // Bar Chart Geometry
  const maxBarCount = Math.max(4, ...Object.values(scaleCounts));
  const barStep = maxBarCount <= 5 ? 1 : Math.ceil(maxBarCount / 4);
  const barTop = Math.ceil(maxBarCount / barStep) * barStep;

  // Donut Chart Geometry
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  const timestampStr = formatCurrentTimestamp();
  const rowCellPad = isVeryDense
    ? 'py-[1.5px]'
    : isDense
    ? 'py-[2.5px]'
    : 'py-[3.5px]';

  return (
    <div className="bg-white text-slate-900 font-sans w-full max-w-[820px] mx-auto px-4 py-1 print:px-0 print:py-0 print:max-w-none">
      {/* Top Institutional Decorative Wave Banner */}
      <div className="w-full overflow-hidden mb-1.5">
        <svg
          viewBox="0 0 1200 54"
          preserveAspectRatio="none"
          className="w-full h-8 block"
          aria-hidden="true"
        >
          <path
            d="M0,0 L1200,0 L1200,8 C980,7 780,30 520,39 C280,47 120,40 0,51 Z"
            fill="#133A7C"
          />
          <path
            d="M0,49 C160,32 390,41 660,26 C890,15 1050,10 1200,10 L1200,17 C1030,19 860,27 640,37 C390,47 170,40 0,53 Z"
            fill="#689F1B"
          />
          <path
            d="M360,40 C620,33 890,19 1200,13 L1200,23 C920,30 650,42 360,40 Z"
            fill="#EA580C"
          />
        </svg>
      </div>

      {/* Formal Report Title */}
      <div className="text-center mb-2">
        <h1 className="font-display text-[13.5px] font-extrabold tracking-wide text-slate-900 uppercase">
          {mode === 'calificacion'
            ? 'REPORTE DE EVALUACIÓN DEL COMPORTAMIENTO POR ASIGNATURA'
            : 'REPORTE CONSOLIDADO DE EVALUACIÓN DEL COMPORTAMIENTO'}
        </h1>
      </div>

      {/* Metadata Two-Column Table */}
      <table className="w-full border-collapse text-[9px] mb-2 border border-slate-300">
        <tbody>
          <tr className="border-b border-slate-300">
            <td className="bg-slate-100 font-bold text-slate-700 px-2 py-1 w-[15%] border-r border-slate-300">
              {mode === 'calificacion' ? 'DOCENTE:' : 'TUTOR:'}
            </td>
            <td className="px-2 py-1 w-[39%] font-medium text-slate-900 border-r border-slate-300">
              {mode === 'calificacion'
                ? teacherName || 'Por asignar'
                : tutorName || 'Por asignar en nómina'}
            </td>
            <td className="bg-slate-100 font-bold text-slate-700 px-2 py-1 w-[16%] border-r border-slate-300">
              AÑO LECTIVO:
            </td>
            <td className="px-2 py-1 w-[30%] font-mono text-slate-900">
              {schoolYear}
            </td>
          </tr>
          <tr className="border-b border-slate-300">
            <td className="bg-slate-100 font-bold text-slate-700 px-2 py-1 border-r border-slate-300">
              CURSO:
            </td>
            <td className="px-2 py-1 font-medium text-slate-900 border-r border-slate-300">
              {courseInfo.fullName}
            </td>
            <td className="bg-slate-100 font-bold text-slate-700 px-2 py-1 border-r border-slate-300">
              PARALELO:
            </td>
            <td className="px-2 py-1 font-mono text-slate-900">
              {courseInfo.paralelo}
            </td>
          </tr>
          <tr>
            <td className="bg-slate-100 font-bold text-slate-700 px-2 py-1 border-r border-slate-300">
              {mode === 'calificacion' ? 'ASIGNATURA:' : 'COBERTURA:'}
            </td>
            <td className="px-2 py-1 font-medium text-slate-900 border-r border-slate-300">
              {mode === 'calificacion'
                ? subject
                : `${submittedSubjectsCount} de ${subjects.length} materias registradas`}
            </td>
            <td className="bg-slate-100 font-bold text-slate-700 px-2 py-1 border-r border-slate-300">
              PERÍODO:
            </td>
            <td className="px-2 py-1 text-slate-900">
              {trimester.toUpperCase()} · Corte {formatDisplayDate(date)}
            </td>
          </tr>
        </tbody>
      </table>

      {/* 4 KPI Summary Cards */}
      <div className="grid grid-cols-4 gap-2 mb-2 break-inside-avoid">
        <div className="border border-slate-300 border-t-[3px] border-t-[#133A7C] rounded-sm px-2 py-1.5 text-center bg-white">
          <div className="text-[8.5px] font-bold text-slate-500 uppercase tracking-wide">
            Promedio General
          </div>
          <div className="font-mono text-[15px] font-extrabold text-slate-900 leading-tight tabular-nums">
            {overallExact !== null ? overallExact.toFixed(2) : '—'}
          </div>
          <div className="text-[8px] text-slate-500">
            {overallCode ? `Escala ${overallCode} (${overallMinedec.cuant}/10)` : 'Sin registros'}
          </div>
        </div>

        <div className="border border-slate-300 border-t-[3px] border-t-[#10965C] rounded-sm px-2 py-1.5 text-center bg-white">
          <div className="text-[8.5px] font-bold text-slate-500 uppercase tracking-wide">
            Total Alumnos
          </div>
          <div className="font-mono text-[15px] font-extrabold text-slate-900 leading-tight tabular-nums">
            {courseStudents.length}
          </div>
          <div className="text-[8px] text-slate-500">Matriculados activos</div>
        </div>

        <div className="border border-slate-300 border-t-[3px] border-t-[#0277BD] rounded-sm px-2 py-1.5 text-center bg-white">
          <div className="text-[8.5px] font-bold text-slate-500 uppercase tracking-wide">
            Total Hombres
          </div>
          <div className="font-mono text-[15px] font-extrabold text-slate-900 leading-tight tabular-nums">
            {maleCount}
          </div>
          <div className="text-[8px] text-slate-500">Alumnos masculinos</div>
        </div>

        <div className="border border-slate-300 border-t-[3px] border-t-[#DC2626] rounded-sm px-2 py-1.5 text-center bg-white">
          <div className="text-[8.5px] font-bold text-slate-500 uppercase tracking-wide">
            Total Mujeres
          </div>
          <div className="font-mono text-[15px] font-extrabold text-slate-900 leading-tight tabular-nums">
            {femaleCount}
          </div>
          <div className="text-[8px] text-slate-500">Alumnas femeninas</div>
        </div>
      </div>

      {/* Mode-Specific Breakdown: 9 Skills Compact Strip */}
      {mode === 'calificacion' && columnAverages && (
        <div className="border border-slate-300 rounded-sm overflow-hidden mb-2 break-inside-avoid">
          <div className="bg-[#EBF4FA] px-2.5 py-1 border-b border-slate-300 flex items-center justify-between">
            <span className="text-[9px] font-bold text-[#133A7C]">
              Promedio por Habilidad Socioemocional (Escala 1.00 – 4.00)
            </span>
            <span className="text-[8.5px] font-mono text-slate-600">
              {overallLabel ? `General: ${overallLabel}` : 'Pendiente'}
            </span>
          </div>
          <div className="grid grid-cols-9 divide-x divide-slate-200 text-center bg-white">
            {SKILLS.map((sk) => {
              const col = columnAverages[sk.id];
              return (
                <div key={sk.id} className="px-1 py-1">
                  <div className="text-[7.5px] font-semibold text-slate-600 leading-tight h-5 flex items-center justify-center">
                    {sk.shortName}
                  </div>
                  <div className="font-mono text-[10px] font-bold text-slate-900 mt-0.5 tabular-nums">
                    {col.exact !== null ? col.exact.toFixed(2) : '—'}
                  </div>
                  <div className="font-mono text-[8px] font-bold text-[#133A7C]">
                    {col.code ?? '·'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Escala Cualitativa del Comportamiento */}
      <div className="border border-slate-300 rounded-sm overflow-hidden mb-2 break-inside-avoid">
        <div className="bg-[#EBF4FA] px-2.5 py-1 border-b border-slate-300">
          <span className="text-[9px] font-bold text-[#133A7C]">
            Escala Cualitativa de Comportamiento (Acuerdo MINEDEC-00082-A-2026)
          </span>
        </div>
        <table className="w-full border-collapse text-[8.5px]">
          <thead>
            <tr className="border-b border-slate-300 bg-slate-50 text-slate-700 font-bold">
              <th className="py-0.5 px-2 text-center w-16">ESCALA</th>
              <th className="py-0.5 px-2 text-left">SIGNIFICADO</th>
              <th className="py-0.5 px-2 text-right w-20">RANGO</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {SCALE_ITEMS.map((item) => (
              <tr key={item.code}>
                <td className="py-0.5 px-2 text-center">
                  <span
                    className="inline-block px-1.5 py-[1px] rounded-sm font-mono font-bold text-[8px]"
                    style={{
                      backgroundColor: item.badgeBg,
                      color: item.badgeText,
                    }}
                  >
                    {item.val} · {item.code}
                  </span>
                </td>
                <td className="py-0.5 px-2 text-slate-700">
                  <strong className="text-slate-900">{item.label}:</strong>{' '}
                  {item.meaning}
                </td>
                <td className="py-0.5 px-2 text-right font-mono font-semibold text-slate-800 tabular-nums">
                  {item.range}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Dual Visual Charts Row */}
      <div className="grid grid-cols-2 gap-2.5 mb-2 break-inside-avoid">
        {/* Left: SVG Bar Chart */}
        <div className="border border-slate-300 rounded-sm p-2 bg-white">
          <div className="text-[9px] font-bold text-slate-800 text-center mb-1">
            # Alumnos por Escala
          </div>
          <svg
            viewBox="0 0 280 112"
            className="w-full h-24"
            aria-label="Gráfico de barras de alumnos por escala"
          >
            {Array.from({ length: Math.floor(barTop / barStep) + 1 }).map((_, idx) => {
              const val = idx * barStep;
              const y = 88 - (val / barTop) * 66;
              return (
                <g key={val}>
                  <line
                    x1="30"
                    y1={y}
                    x2="265"
                    y2={y}
                    stroke="#E2E8F0"
                    strokeWidth="1"
                  />
                  <text
                    x="24"
                    y={y + 3}
                    textAnchor="end"
                    fontSize="8"
                    fill="#64748B"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {val}
                  </text>
                </g>
              );
            })}

            {SCALE_ITEMS.map((item, idx) => {
              const count = scaleCounts[item.code];
              const barWidth = 34;
              const x = 48 + idx * 54;
              const height = (count / barTop) * 66;
              const y = 88 - height;
              return (
                <g key={item.code}>
                  {count > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={barWidth}
                      height={height}
                      fill={item.barColor}
                      rx="1"
                    />
                  )}
                  <text
                    x={x + barWidth / 2}
                    y={Math.max(14, y - 3)}
                    textAnchor="middle"
                    fontSize="8.5"
                    fontWeight="700"
                    fill="#0F172A"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {count}
                  </text>
                  <text
                    x={x + barWidth / 2}
                    y="102"
                    textAnchor="middle"
                    fontSize="8"
                    fontWeight="600"
                    fill="#334155"
                  >
                    {item.code} ({item.val})
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {/* Right: SVG Donut Chart */}
        <div className="border border-slate-300 rounded-sm p-2 bg-white">
          <div className="text-[9px] font-bold text-slate-800 text-center mb-1">
            % Alumnos por Escala
          </div>
          <div className="flex items-center justify-center gap-3 h-24">
            <svg
              viewBox="0 0 116 116"
              className="w-24 h-24 shrink-0"
              aria-label="Gráfico circular de porcentajes por escala"
            >
              {totalEvaluated === 0 ? (
                <circle
                  cx="58"
                  cy="58"
                  r={radius}
                  fill="none"
                  stroke="#E2E8F0"
                  strokeWidth="20"
                />
              ) : (
                SCALE_ITEMS.map((item) => {
                  const count = scaleCounts[item.code];
                  if (count === 0) return null;
                  const segLen = (count / totalEvaluated) * circumference;
                  const offset = cumulativeOffset;
                  cumulativeOffset += segLen;
                  return (
                    <circle
                      key={item.code}
                      cx="58"
                      cy="58"
                      r={radius}
                      fill="none"
                      stroke={item.barColor}
                      strokeWidth="20"
                      strokeDasharray={`${segLen} ${circumference}`}
                      strokeDashoffset={-offset}
                      transform="rotate(-90 58 58)"
                    />
                  );
                })
              )}
              <circle cx="58" cy="58" r="24" fill="#FFFFFF" />
              <text
                x="58"
                y="56"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="800"
                fill="#0F172A"
                fontFamily="JetBrains Mono, monospace"
              >
                {totalEvaluated}
              </text>
              <text
                x="58"
                y="67"
                textAnchor="middle"
                fontSize="6.5"
                fill="#64748B"
              >
                evaluados
              </text>
            </svg>

            <div className="space-y-1 text-[8.5px]">
              {SCALE_ITEMS.map((item) => {
                const count = scaleCounts[item.code];
                const pct =
                  totalEvaluated > 0
                    ? ((count / totalEvaluated) * 100).toFixed(1)
                    : '0.0';
                return (
                  <div key={item.code} className="flex items-center gap-1.5">
                    <span
                      className="w-2 h-2 rounded-[2px] shrink-0 inline-block"
                      style={{ backgroundColor: item.barColor }}
                    />
                    <span className="font-semibold text-slate-700 w-14">
                      {item.code} ({item.label.slice(0, 5)}):
                    </span>
                    <span className="font-mono font-bold text-slate-900 tabular-nums">
                      {pct}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Full Student Evaluation Table */}
      <div className="border border-slate-300 rounded-sm overflow-hidden mb-2">
        <div className="bg-[#EBF4FA] px-2.5 py-1 border-b border-slate-300">
          <span className="text-[9px] font-bold text-[#133A7C]">
            {mode === 'calificacion'
              ? 'Nómina y Detalle de Habilidades Evaluadas'
              : 'Matriz Consolidada por Asignatura y Equivalencia MINEDEC'}
          </span>
        </div>

        {mode === 'calificacion' ? (
          <table className="w-full border-collapse text-[8px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-300 text-slate-700 font-bold">
                <th className="py-1 px-1 text-center border-r border-slate-200 w-6">
                  #
                </th>
                <th className="py-1 px-1.5 text-left border-r border-slate-200">
                  ESTUDIANTE
                </th>
                {SKILLS.map((sk) => (
                  <th
                    key={sk.id}
                    className="py-1 px-0.5 text-center border-r border-slate-200 w-8"
                  >
                    {sk.shortName.split(' ')[0].slice(0, 6)}
                  </th>
                ))}
                <th className="py-1 px-1 text-center border-r border-slate-200 w-10">
                  PROM
                </th>
                <th className="py-1 px-1 text-center w-20">ESCALA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {studentMetrics.map((m, idx) => (
                <tr key={m.student.id} className="break-inside-avoid">
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono text-slate-500 border-r border-slate-200 tabular-nums`}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className={`${rowCellPad} px-1.5 font-medium text-slate-900 border-r border-slate-200`}
                  >
                    {m.student.apellidos} {m.student.nombres}
                  </td>
                  {SKILLS.map((sk) => {
                    const val = m.scores[sk.id];
                    return (
                      <td
                        key={sk.id}
                        className={`${rowCellPad} px-0.5 text-center font-mono text-slate-800 border-r border-slate-200 tabular-nums`}
                      >
                        {val ?? '—'}
                      </td>
                    );
                  })}
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono font-bold text-slate-900 border-r border-slate-200 tabular-nums`}
                  >
                    {m.exact !== null ? m.exact.toFixed(2) : '—'}
                  </td>
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono font-bold text-[#133A7C]`}
                  >
                    {m.label ?? 'PENDIENTE'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full border-collapse text-[7.5px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-300 text-slate-700 font-bold">
                <th className="py-1 px-1 text-center border-r border-slate-200 w-5">
                  #
                </th>
                <th className="py-1 px-1.5 text-left border-r border-slate-200">
                  ESTUDIANTE
                </th>
                {subjects.map((sub) => (
                  <th
                    key={sub}
                    className="py-1 px-0.5 text-center border-r border-slate-200 leading-tight"
                    title={sub}
                  >
                    {abbreviateSubject(sub)}
                  </th>
                ))}
                <th className="py-1 px-1 text-center border-r border-slate-200 w-7">
                  VAL
                </th>
                <th className="py-1 px-1 text-center border-r border-slate-200 w-9">
                  CUANT
                </th>
                <th className="py-1 px-1 text-center w-9">CUALIT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {studentMetrics.map((m, idx) => (
                <tr key={m.student.id} className="break-inside-avoid">
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono text-slate-500 border-r border-slate-200 tabular-nums`}
                  >
                    {idx + 1}
                  </td>
                  <td
                    className={`${rowCellPad} px-1.5 font-medium text-slate-900 border-r border-slate-200`}
                  >
                    {m.student.apellidos} {m.student.nombres}
                  </td>
                  {subjects.map((sub) => {
                    const res = m.subjectResults[sub];
                    return (
                      <td
                        key={sub}
                        className={`${rowCellPad} px-0.5 text-center font-mono border-r border-slate-200 tabular-nums`}
                      >
                        {res && res.val !== null ? (
                          <span>
                            <strong>{res.val}</strong>
                            <span className="text-slate-500">{res.code}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    );
                  })}
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono font-bold text-slate-900 border-r border-slate-200 tabular-nums`}
                  >
                    {m.rounded ?? '—'}
                  </td>
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono font-bold text-slate-900 border-r border-slate-200 tabular-nums`}
                  >
                    {m.cuant}
                  </td>
                  <td
                    className={`${rowCellPad} px-1 text-center font-mono font-bold text-[#133A7C]`}
                  >
                    {m.cualit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Closing Unbreakable Block: Ranking + Alerts + Signatures + Footer
          Keeping these grouped in one break-inside-avoid block guarantees
          signatures NEVER appear orphaned alone on a trailing page. */}
      <div className="break-inside-avoid">
        {/* Side-by-side Mejores Promedios & Seguimiento */}
        <div className="grid grid-cols-12 gap-2.5 mb-3">
          <div className="col-span-7 border border-slate-300 rounded-sm overflow-hidden">
            <div className="bg-[#EBF4FA] px-2.5 py-1 border-b border-slate-300">
              <span className="text-[9px] font-bold text-[#133A7C]">
                Mejores Promedios (Top 3)
              </span>
            </div>
            {rankedStudents.length === 0 ? (
              <div className="px-2.5 py-2 text-[8.5px] text-slate-500 text-center">
                Sin calificaciones registradas aún.
              </div>
            ) : (
              <table className="w-full border-collapse text-[8.5px]">
                <tbody className="divide-y divide-slate-200">
                  {rankedStudents.map((m, idx) => (
                    <tr key={m.student.id}>
                      <td className="py-1 px-2 text-center font-mono font-bold text-slate-700 w-6 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-1 px-1.5 font-medium text-slate-900 truncate max-w-[180px]">
                        {m.student.apellidos} {m.student.nombres}
                      </td>
                      <td className="py-1 px-2 text-right font-mono font-bold text-[#10965C] tabular-nums whitespace-nowrap">
                        {m.exact?.toFixed(2)} ({m.code})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="col-span-5 border border-slate-300 rounded-sm overflow-hidden flex flex-col">
            <div className="bg-[#FEE2E2] px-2.5 py-1 border-b border-slate-300">
              <span className="text-[9px] font-bold text-[#991B1B]">
                Seguimiento (&lt; 2.50 · O / N)
              </span>
            </div>
            {belowMinimumStudents.length === 0 ? (
              <div className="bg-[#F0FDF4] px-2.5 py-2 text-[8.5px] font-semibold text-[#166534] text-center flex-1 flex items-center justify-center">
                Ningún alumno debajo de Frecuentemente (2.50).
              </div>
            ) : (
              <table className="w-full border-collapse text-[8px]">
                <tbody className="divide-y divide-slate-200">
                  {belowMinimumStudents.slice(0, 4).map((m) => (
                    <tr key={m.student.id}>
                      <td className="py-1 px-2 font-medium text-slate-900 truncate max-w-[130px]">
                        {m.student.apellidos} {m.student.nombres}
                      </td>
                      <td className="py-1 px-2 text-right font-mono font-bold text-[#DC2626] tabular-nums whitespace-nowrap">
                        {m.exact?.toFixed(2)} ({m.code})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Signatures Block */}
        <div className="grid grid-cols-2 gap-14 px-8 pt-6 pb-2.5 text-center text-[9px]">
          <div>
            <div className="border-t border-slate-800 pt-1 font-bold text-slate-900 uppercase">
              {secretariaLabel}
            </div>
            <div className="font-bold text-slate-700 uppercase tracking-wide text-[8.5px]">
              SECRETARÍA
            </div>
          </div>

          <div>
            <div className="border-t border-slate-800 pt-1 font-bold text-slate-900 uppercase">
              {mode === 'calificacion'
                ? teacherName || 'DOCENTE RESPONSABLE'
                : tutorName || 'DOCENTE TUTOR'}
            </div>
            <div className="font-bold text-slate-700 uppercase tracking-wide text-[8.5px]">
              {mode === 'calificacion' ? 'FIRMA DEL DOCENTE' : 'FIRMA DEL TUTOR'}
            </div>
          </div>
        </div>

        {/* Institutional Footer */}
        <div className="pt-1">
          <div className="flex items-center justify-between text-[8px] text-slate-600 mb-1 font-mono">
            <span>Fecha: {timestampStr}</span>
            <span>Unidad Educativa Andes College · Acuerdo MINEDEC-00082-A-2026</span>
          </div>

          <div className="border-t border-slate-400 pt-1.5 grid grid-cols-4 items-center text-[8px] text-slate-700">
            <div className="flex items-center justify-center pr-2 border-r border-slate-900 h-9">
              <svg
                viewBox="0 0 180 54"
                className="h-8 w-auto"
                aria-label="Logo Unidad Educativa Andes College"
              >
                <path
                  d="M14,42 C8,22 22,8 42,10 C32,14 23,26 24,42 Z"
                  fill="#76B82A"
                />
                <path
                  d="M26,34 L38,16 L47,26 L56,14 L68,30 C58,24 50,24 44,32 C38,26 32,28 26,34 Z"
                  fill="#EA580C"
                />
                <circle cx="48" cy="11" r="4" fill="#F59E0B" />
                <text
                  x="72"
                  y="31"
                  fontFamily="Plus Jakarta Sans, sans-serif"
                  fontWeight="800"
                  fontSize="19"
                  fill="#133A7C"
                  letterSpacing="0.5"
                >
                  ANDES
                </text>
                <text
                  x="110"
                  y="44"
                  fontFamily="DM Sans, sans-serif"
                  fontWeight="600"
                  fontSize="11"
                  fill="#475569"
                >
                  college
                </text>
              </svg>
            </div>

            <div className="px-2 text-center leading-tight border-r border-slate-900 h-9 flex flex-col justify-center">
              <div className="font-semibold text-slate-900">Riobamba-Ecuador</div>
              <div>Vía a Licto Km 5 ½ Sector</div>
              <div>San Miguel de Tunshi · EC060105</div>
            </div>

            <div className="px-2 text-center leading-tight border-r border-slate-900 h-9 flex flex-col justify-center font-mono tabular-nums">
              <div>Teléfono: 0961312989</div>
              <div>WhatsApp: 0939136901</div>
            </div>

            <div className="pl-2 text-center h-9 flex items-center justify-center">
              <span className="font-display italic font-semibold text-[10.5px] text-slate-900 tracking-tight">
                andescollege.edu.ec
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
