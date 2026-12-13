import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Download,
  FileText,
  Lock,
  Printer,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { InstitutionalPrintReport } from './InstitutionalPrintReport';
import { PrintPreviewModal } from './PrintPreviewModal';
import {
  COURSES,
  getSubjectsForCourse,
  SCHOOL_YEARS,
  TRIMESTERS,
} from '../data/seedData';
import {
  ActiveSession,
  CourseId,
  EvaluationSheet,
  ScoreValue,
  Student,
  Teacher,
  Trimester,
} from '../types';
import {
  canAccessConsolidado,
  computeStudentRowAverage,
  downloadCsv,
  getLatestSheetsBySubjectForPeriod,
  getRoleDisplayName,
  isSessionIdentified,
  mapScoreToMinedecQualitative,
  scoreToScaleCode,
  scoreToScaleLabel,
} from '../utils/evaluation';

interface ConsolidadoViewProps {
  students: Student[];
  teachers: Teacher[];
  sheets: EvaluationSheet[];
  session: ActiveSession;
  selectedSchoolYear: string;
  selectedTrimester: Trimester;
  selectedDate: string;
  selectedCourseId: CourseId;
  onChangeSchoolYear: (val: string) => void;
  onChangeTrimester: (val: Trimester) => void;
  onChangeDate: (val: string) => void;
  onChangeCourseId: (val: CourseId) => void;
  onOpenRoleModal: () => void;
  onSyncData: () => void;
}

export const ConsolidadoView: React.FC<ConsolidadoViewProps> = ({
  students,
  teachers,
  sheets,
  session,
  selectedSchoolYear,
  selectedTrimester,
  selectedDate,
  selectedCourseId,
  onChangeSchoolYear,
  onChangeTrimester,
  onChangeDate,
  onChangeCourseId,
  onOpenRoleModal,
  onSyncData,
}) => {
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);

  const identified = isSessionIdentified(session, teachers);
  const hasTutorCourse =
    session.role !== 'tutor' || Boolean(session.tutorCourseId);
  const hasAccess =
    identified && canAccessConsolidado(session.role) && hasTutorCourse;

  // If user is a Tutor, lock view strictly to their assigned tutorCourseId
  const effectiveCourseId: CourseId =
    session.role === 'tutor' && session.tutorCourseId
      ? session.tutorCourseId
      : selectedCourseId;

  const currentCourseInfo = useMemo(
    () => COURSES.find((c) => c.id === effectiveCourseId) ?? COURSES[0],
    [effectiveCourseId]
  );

  const courseTutor = useMemo(() => {
    return teachers.find((t) => t.tutorCourseId === effectiveCourseId);
  }, [teachers, effectiveCourseId]);

  const courseStudents = useMemo(() => {
    return students
      .filter((s) => s.courseId === effectiveCourseId)
      .sort((a, b) => `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`));
  }, [students, effectiveCourseId]);

  const courseSubjects = useMemo(
    () => getSubjectsForCourse(effectiveCourseId, teachers).map((s) => s.subject),
    [effectiveCourseId, teachers]
  );

  const latestSheetsBySubject = useMemo(
    () =>
      getLatestSheetsBySubjectForPeriod(
        sheets,
        effectiveCourseId,
        selectedSchoolYear,
        selectedTrimester,
        selectedDate
      ),
    [sheets, effectiveCourseId, selectedSchoolYear, selectedTrimester, selectedDate]
  );

  const submittedSubjectsCount = courseSubjects.filter(
    (sub) => Boolean(latestSheetsBySubject[sub])
  ).length;

  const consolidatedRows = useMemo(() => {
    return courseStudents.map((student) => {
      const subjectResults: Record<
        string,
        { val: ScoreValue | null; exact: number | null; code: string | null }
      > = {};

      const validSubjectAvgs: number[] = [];

      for (const subject of courseSubjects) {
        const sheet = latestSheetsBySubject[subject];
        if (sheet && sheet.scores[student.id]) {
          const avg = computeStudentRowAverage(sheet.scores[student.id]);
          subjectResults[subject] = {
            val: avg.rounded,
            exact: avg.exact,
            code: avg.code,
          };
          if (avg.exact !== null) {
            validSubjectAvgs.push(avg.exact);
          }
        } else {
          subjectResults[subject] = { val: null, exact: null, code: null };
        }
      }

      const finalExact =
        validSubjectAvgs.length > 0
          ? validSubjectAvgs.reduce((a, b) => a + b, 0) / validSubjectAvgs.length
          : null;
      const finalRounded =
        finalExact !== null
          ? (Math.min(4, Math.max(1, Math.round(finalExact))) as ScoreValue)
          : null;
      const finalIndicator =
        finalRounded !== null ? scoreToScaleLabel(finalRounded) : null;
      const minedec = mapScoreToMinedecQualitative(finalExact);

      return {
        student,
        subjectResults,
        finalExact,
        finalRounded,
        finalIndicator,
        cuant: minedec.cuant,
        cualit: minedec.cualit,
        descriptor: minedec.descriptor,
      };
    });
  }, [courseStudents, courseSubjects, latestSheetsBySubject]);

  const handleExportConsolidatedCsv = () => {
    const headers = [
      'ORD',
      'APELLIDOS Y NOMBRES',
      'CÉDULA',
      ...courseSubjects.flatMap((s) => [`${s} (VAL)`, `${s} (IND)`]),
      'VALOR FINAL (1-4)',
      'INDICADOR',
      'CUANTITATIVO (10)',
      'CUALITATIVO (MINEDEC)',
      'DESCRIPCIÓN CUALITATIVA',
    ];

    const rows: string[][] = [
      ['UNIDAD EDUCATIVA ANDES COLLEGE - CONSOLIDADO DEL COMPORTAMIENTO'],
      [
        `Año Lectivo: ${selectedSchoolYear}`,
        `Trimestre: ${selectedTrimester}`,
        `Fecha de corte: ${selectedDate}`,
      ],
      [
        `Curso: ${currentCourseInfo.fullName} (${currentCourseInfo.paralelo})`,
        `Docente Tutor: ${courseTutor?.apellidosNombres ?? 'Por asignar'}`,
        `Emitido por: ${getRoleDisplayName(session.role)} (${session.userName})`,
      ],
      [],
      headers,
      ...consolidatedRows.map((row, idx) => [
        String(idx + 1),
        `${row.student.apellidos} ${row.student.nombres}`,
        row.student.cedula || 'Pendiente',
        ...courseSubjects.flatMap((sub) => {
          const r = row.subjectResults[sub] ?? { val: null, code: null };
          return [r.val !== null ? String(r.val) : '', r.code ?? ''];
        }),
        row.finalRounded !== null ? String(row.finalRounded) : '',
        row.finalIndicator ?? '',
        row.cuant,
        row.cualit,
        row.descriptor,
      ]),
    ];

    downloadCsv(
      `consolidado_${currentCourseInfo.id}_${selectedTrimester.replace(/\s+/g, '_')}_${selectedDate}.csv`,
      rows
    );
  };

  if (!hasAccess) {
    return (
      <section className="bg-white border border-slate-200 rounded-xl p-8 sm:p-12 max-w-2xl mx-auto my-8 text-center space-y-5">
        <div className="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center mx-auto text-[#133A7C]">
          <Lock className="w-6 h-6" />
        </div>
        <div className="space-y-2">
          <div className="text-xs font-medium text-slate-500">
            Control de Acceso Institucional ·{' '}
            {identified ? getRoleDisplayName(session.role) : 'Sesión sin identificar'}
          </div>
          <h1 className="font-display text-2xl font-bold text-slate-900 text-balance">
            Acceso Restringido al Consolidado
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {!identified ? (
              <>
                Para ingresar al cuadro consolidado debes{' '}
                <strong className="text-slate-900">
                  identificarte con tu nombre y número de cédula
                </strong>{' '}
                y contar con perfil de{' '}
                <strong className="text-slate-900">
                  Docente Tutor (solo su curso), DECE, Rectorado, Secretaría o Coordinador Académico
                </strong>
                .
              </>
            ) : (
              <>
                Por disposición institucional, el resumen consolidado de comportamiento es visible
                únicamente para el{' '}
                <strong className="text-slate-900">
                  Docente Tutor de cada curso, DECE, Rectorado, Secretaría y Coordinador Académico
                </strong>
                . Como Docente de Materia puedes registrar y consultar tus asignaturas en la pestaña{' '}
                <strong className="text-slate-900">Calificación</strong>.
              </>
            )}
          </p>
        </div>
        <div className="pt-2">
          <button
            type="button"
            onClick={onOpenRoleModal}
            className="px-5 py-2.5 text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors inline-flex items-center gap-2"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>{identified ? 'Cambiar perfil de acceso' : 'Identificarme con cédula'}</span>
          </button>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <section className="no-print bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-medium text-slate-500 flex flex-wrap items-center gap-2">
              <span>Unidad Educativa Andes College</span>
              <span aria-hidden="true">·</span>
              <span>Acceso autorizado: {getRoleDisplayName(session.role)}</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Consolidado General del Comportamiento
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Tutor asignado:{' '}
              <strong className="text-slate-900">
                {courseTutor?.apellidosNombres ?? 'Por asignar en nómina'}
              </strong>{' '}
              · {currentCourseInfo.fullName} (Paralelo {currentCourseInfo.paralelo})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsPrintPreviewOpen(true)}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>Vista previa</span>
            </button>
            <button
              type="button"
              onClick={handleExportConsolidatedCsv}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>Exportar CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir Acta</span>
            </button>
          </div>
        </div>

        {/* Period & Course Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-slate-200">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Año Lectivo
            </label>
            <select
              value={selectedSchoolYear}
              onChange={(e) => onChangeSchoolYear(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {SCHOOL_YEARS.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Trimestre
            </label>
            <select
              value={selectedTrimester}
              onChange={(e) => onChangeTrimester(e.target.value as Trimester)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {TRIMESTERS.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Fecha de Consulta (hasta)
            </label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => onChangeDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            />
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Grado / Curso
            </label>
            <select
              value={effectiveCourseId}
              disabled={session.role === 'tutor' && Boolean(session.tutorCourseId)}
              onChange={(e) => onChangeCourseId(e.target.value as CourseId)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} · Par. {c.paralelo}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subject Submission Coverage */}
        <div className="pt-3 border-t border-slate-200 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-700">
              Cobertura de asignaturas registradas ({currentCourseInfo.label})
            </span>
            <span className="font-mono font-semibold text-[#133A7C] tabular-nums">
              {submittedSubjectsCount} de {courseSubjects.length} materias
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {courseSubjects.map((sub) => {
              const sheet = latestSheetsBySubject[sub];
              const teacherAssign = teachers.find((t) =>
                t.assignments.some(
                  (a) => a.courseId === effectiveCourseId && a.subject === sub
                )
              );
              const teacherPhone = teacherAssign?.telefono?.trim() || '0984403748';
              const teacherName = teacherAssign?.apellidosNombres || 'Docente';
              const courseLabel = currentCourseInfo.label;
              const whatsappMsg = encodeURIComponent(
                `Estimado/a ${teacherName}, le recordamos que aún se encuentra pendiente de registrar la hoja de calificación de comportamiento de ${sub} para ${courseLabel}. Por favor ingrese a la plataforma Andes College y guarde su información.`
              );
              const whatsappUrl = `https://wa.me/593${teacherPhone.replace(/^0/, '')}?text=${whatsappMsg}`;

              return (
                <div
                  key={sub}
                  className={`px-2.5 py-1 rounded-md border text-[11px] flex items-center gap-2 ${
                    sheet
                      ? 'border-[#5B8C15]/40 bg-[#5B8C15]/8 text-[#3F6212]'
                      : 'border-amber-300 bg-amber-50 text-amber-950'
                  }`}
                >
                  {sheet ? (
                    <CheckCircle2 className="w-3 h-3 shrink-0 text-[#5B8C15]" />
                  ) : (
                    <Clock className="w-3 h-3 shrink-0 text-[#B45309]" />
                  )}
                  <span className="truncate max-w-[200px]">{sub}</span>
                  {!sheet && (
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title={`Enviar WhatsApp a ${teacherName} (${teacherPhone})`}
                      className="ml-1 inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold transition-colors"
                    >
                      <span>WhatsApp</span>
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Print-only Formal Institutional Report */}
      <div className="hidden print:block print-only-report">
        <InstitutionalPrintReport
          mode="consolidado"
          students={students}
          teachers={teachers}
          schoolYear={selectedSchoolYear}
          trimester={selectedTrimester}
          date={selectedDate}
          courseId={effectiveCourseId}
          subjects={courseSubjects}
          latestSheetsBySubject={latestSheetsBySubject}
          tutorName={courseTutor?.apellidosNombres}
        />
      </div>

      {/* DESKTOP CONSOLIDATED TABLE (lg and up) */}
      <section className="no-print hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-bold text-slate-700 bg-slate-50">
                <th rowSpan={2} className="py-3 px-2.5 text-center border-r border-slate-200 w-10">
                  ORD
                </th>
                <th rowSpan={2} className="py-3 px-3 border-r border-slate-200 min-w-[220px]">
                  APELLIDOS Y NOMBRES DEL ESTUDIANTE
                </th>
                {courseSubjects.map((sub) => (
                  <th
                    key={sub}
                    colSpan={2}
                    className="py-2 px-1.5 text-center border-r border-slate-200 bg-[#5B8C15]/10 text-[#3F6212] min-w-[78px]"
                  >
                    <div className="leading-tight line-clamp-2">{sub}</div>
                  </th>
                ))}
                <th rowSpan={2} className="py-2 px-2 text-center border-r border-slate-200 bg-slate-100 w-14">
                  VALOR
                </th>
                <th rowSpan={2} className="py-2 px-2.5 text-center border-r border-slate-200 bg-slate-100 min-w-[115px]">
                  INDICADOR
                </th>
                <th colSpan={2} className="py-2 px-2 text-center bg-[#C9820B]/12 text-[#92400E]">
                  COMPORTAMIENTO
                </th>
              </tr>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[9px] font-mono text-slate-500">
                {courseSubjects.map((sub) => (
                  <React.Fragment key={`${sub}-sub`}>
                    <th className="py-1.5 px-1 text-center border-r border-slate-200">VAL</th>
                    <th className="py-1.5 px-1 text-center border-r border-slate-200">IND</th>
                  </React.Fragment>
                ))}
                <th className="py-1.5 px-2 text-center border-r border-slate-200 bg-[#C9820B]/8">
                  CUANT.
                </th>
                <th className="py-1.5 px-2 text-center bg-[#C9820B]/8">CUALIT.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {consolidatedRows.map((row, idx) => (
                <tr key={row.student.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-2.5 px-2 text-center font-mono text-slate-500 border-r border-slate-200 tabular-nums">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 font-medium text-slate-900 border-r border-slate-200">
                    {row.student.apellidos} {row.student.nombres}
                  </td>

                  {courseSubjects.map((sub) => {
                    const res = row.subjectResults[sub] ?? { val: null, code: null };
                    return (
                      <React.Fragment key={`${row.student.id}-${sub}`}>
                        <td className="py-2.5 px-1 text-center font-mono border-r border-slate-200 tabular-nums text-slate-800">
                          {res.val !== null ? res.val : '—'}
                        </td>
                        <td
                          className={`py-2.5 px-1 text-center font-mono border-r border-slate-200 ${
                            res.code === 'S'
                              ? 'text-[#4D7C0F] font-bold'
                              : res.code === 'F'
                              ? 'text-[#133A7C] font-bold'
                              : res.code === 'O'
                              ? 'text-[#B45309] font-bold'
                              : res.code === 'N'
                              ? 'text-rose-700 font-bold'
                              : 'text-slate-300'
                          }`}
                        >
                          {res.code ?? '·'}
                        </td>
                      </React.Fragment>
                    );
                  })}

                  <td className="py-2.5 px-2 text-center font-mono font-bold text-slate-900 border-r border-slate-200 bg-slate-50/60 tabular-nums">
                    {row.finalRounded ?? '—'}
                  </td>
                  <td className="py-2.5 px-2.5 text-center font-mono font-semibold text-[11px] border-r border-slate-200 bg-slate-50/60 text-slate-800">
                    {row.finalIndicator ?? 'PENDIENTE'}
                  </td>
                  <td className="py-2.5 px-2 text-center font-mono font-bold border-r border-slate-200 bg-[#C9820B]/5 text-slate-900 tabular-nums">
                    {row.cuant}
                  </td>
                  <td
                    title={row.descriptor}
                    className="py-2.5 px-2 text-center font-mono font-bold bg-[#C9820B]/5 text-[#133A7C]"
                  >
                    {row.cualit}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* MOBILE & TABLET CONSOLIDATED CARDS (< lg) */}
      <section className="no-print lg:hidden space-y-3">
        {consolidatedRows.map((row, idx) => {
          const isExpanded = expandedStudentId === row.student.id;
          return (
            <div
              key={row.student.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedStudentId(isExpanded ? null : row.student.id)
                }
                className="w-full p-4 flex items-center justify-between gap-3 text-left min-h-[64px]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    #{idx + 1} · {row.finalIndicator ?? 'Sin registros'}
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {row.student.apellidos} {row.student.nombres}
                  </div>
                  <div className="text-xs text-slate-600 truncate">
                    {row.descriptor}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-base font-bold text-[#133A7C]">
                      {row.cualit}
                    </div>
                    <div className="text-[11px] text-slate-600">
                      {row.cuant}/10 · Val {row.finalRounded ?? '—'}
                    </div>
                  </div>
                  {isExpanded ? (
                    <ChevronUp className="w-4 h-4 text-slate-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400" />
                  )}
                </div>
              </button>

              {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-slate-200 bg-slate-50/50 divide-y divide-slate-200">
                  {courseSubjects.map((sub) => {
                    const r = row.subjectResults[sub] ?? { val: null, code: null };
                    return (
                      <div
                        key={sub}
                        className="py-2 flex items-center justify-between gap-3 text-xs"
                      >
                        <span className="text-slate-700 font-medium">{sub}</span>
                        <span className="font-mono tabular-nums font-semibold text-slate-900">
                          {r.val !== null ? `${r.val} (${r.code})` : 'Pendiente'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title={`Consolidado · ${currentCourseInfo.label}`}
      >
        <InstitutionalPrintReport
          mode="consolidado"
          students={students}
          teachers={teachers}
          schoolYear={selectedSchoolYear}
          trimester={selectedTrimester}
          date={selectedDate}
          courseId={effectiveCourseId}
          subjects={courseSubjects}
          latestSheetsBySubject={latestSheetsBySubject}
          tutorName={courseTutor?.apellidosNombres}
        />
      </PrintPreviewModal>
    </div>
  );
};
