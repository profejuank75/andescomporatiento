import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Printer,
  RefreshCw,
  RotateCcw,
  Save,
} from 'lucide-react';
import {
  COURSES,
  getSubjectsForCourse,
  getTeacherForCourseSubject,
  SCHOOL_YEARS,
  SKILLS,
  TRIMESTERS,
} from '../data/seedData';
import {
  ActiveSession,
  CourseId,
  EvaluationSheet,
  ScoreValue,
  SkillKey,
  Student,
  StudentSkillScores,
  Teacher,
  Trimester,
} from '../types';
import {
  buildSheetId,
  computeDistributionBySex,
  computeSkillColumnAverages,
  computeStudentRowAverage,
  downloadCsv,
  scoreToScaleCode,
  sheetHasAnyScores,
  SKILL_KEYS,
} from '../utils/evaluation';

interface CalificacionViewProps {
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
  onSaveSheet: (sheet: EvaluationSheet) => void;
  onSyncData: (pendingSheet?: EvaluationSheet) => Promise<void> | void;
}

export const CalificacionView: React.FC<CalificacionViewProps> = ({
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
  onSaveSheet,
  onSyncData,
}) => {
  const courseSubjects = useMemo(
    () => getSubjectsForCourse(selectedCourseId, teachers),
    [selectedCourseId, teachers]
  );

  const [selectedSubject, setSelectedSubject] = useState<string>(
    'Orientación Vocacional y Profesional'
  );
  const [selectedTeacherName, setSelectedTeacherName] = useState<string>(
    'TENEZACA GUAMÁN CAROLINA ROSARIO'
  );
  const [draftScores, setDraftScores] = useState<Record<string, StudentSkillScores>>({});
  const [expandedStudentId, setExpandedStudentId] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const lastLoadedContextRef = useRef<string | null>(null);
  const hasUnsavedChangesRef = useRef(false);

  // Ensure selectedSubject is valid for the active course's carga horaria
  useEffect(() => {
    if (
      courseSubjects.length > 0 &&
      !courseSubjects.some((s) => s.subject === selectedSubject)
    ) {
      setSelectedSubject(courseSubjects[0].subject);
    }
  }, [courseSubjects, selectedSubject]);

  const courseStudents = useMemo(() => {
    return students
      .filter((s) => s.courseId === selectedCourseId)
      .sort((a, b) => `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`));
  }, [students, selectedCourseId]);

  const currentCourseInfo = useMemo(
    () => COURSES.find((c) => c.id === selectedCourseId) ?? COURSES[0],
    [selectedCourseId]
  );

  // Saved dates available for current course + subject to consult historical records
  const savedDatesForContext = useMemo(() => {
    return sheets
      .filter(
        (sh) =>
          sh.schoolYear === selectedSchoolYear &&
          sh.trimester === selectedTrimester &&
          sh.courseId === selectedCourseId &&
          sh.subject === selectedSubject &&
          sheetHasAnyScores(sh)
      )
      .map((sh) => sh.date)
      .sort((a, b) => b.localeCompare(a));
  }, [sheets, selectedSchoolYear, selectedTrimester, selectedCourseId, selectedSubject]);

  const currentSheetId = useMemo(
    () =>
      buildSheetId({
        schoolYear: selectedSchoolYear,
        trimester: selectedTrimester,
        date: selectedDate,
        courseId: selectedCourseId,
        subject: selectedSubject,
      }),
    [selectedSchoolYear, selectedTrimester, selectedDate, selectedCourseId, selectedSubject]
  );

  // Sync draftScores whenever context switches (never overwrite unsaved edits during background sync)
  useEffect(() => {
    const existing = sheets.find((s) => s.id === currentSheetId);
    const contextChanged = lastLoadedContextRef.current !== currentSheetId;

    if (!contextChanged && hasUnsavedChangesRef.current) {
      return;
    }

    lastLoadedContextRef.current = currentSheetId;

    if (existing && sheetHasAnyScores(existing)) {
      setDraftScores(existing.scores);
      setSelectedTeacherName(existing.teacherName);
    } else if (contextChanged) {
      setDraftScores({});
      const matchedTeacher =
        getTeacherForCourseSubject(selectedCourseId, selectedSubject, teachers) ??
        teachers.find((t) => t.apellidosNombres === session.userName) ??
        teachers[0];
      if (matchedTeacher) {
        setSelectedTeacherName(matchedTeacher.apellidosNombres);
      }
    }

    if (contextChanged) {
      hasUnsavedChangesRef.current = false;
      setHasUnsavedChanges(false);
      setSaveFeedback(null);
    }
  }, [currentSheetId, sheets, teachers, selectedCourseId, selectedSubject, session.userName]);

  // Expand first student on mobile by default
  useEffect(() => {
    if (courseStudents.length > 0 && !courseStudents.some((s) => s.id === expandedStudentId)) {
      setExpandedStudentId(courseStudents[0].id);
    }
  }, [courseStudents, expandedStudentId]);

  const markUnsaved = () => {
    hasUnsavedChangesRef.current = true;
    setHasUnsavedChanges(true);
  };

  const handleScoreChange = (studentId: string, skillKey: SkillKey, rawValue: string) => {
    const trimmed = rawValue.trim();
    if (trimmed === '') {
      setDraftScores((prev) => {
        const studentMap = { ...(prev[studentId] ?? {}) };
        delete studentMap[skillKey];
        return { ...prev, [studentId]: studentMap };
      });
      markUnsaved();
      return;
    }

    // Take last typed digit if user types over an existing number (e.g. "43" -> "3")
    const lastChar = trimmed.slice(-1);
    const num = Number(lastChar);
    if (num >= 1 && num <= 4) {
      setDraftScores((prev) => ({
        ...prev,
        [studentId]: {
          ...(prev[studentId] ?? {}),
          [skillKey]: num as ScoreValue,
        },
      }));
      markUnsaved();
    }
  };

  const handleScoreSet = (studentId: string, skillKey: SkillKey, val: ScoreValue) => {
    setDraftScores((prev) => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] ?? {}),
        [skillKey]: val,
      },
    }));
    markUnsaved();
  };

  const handleQuickFill = (score: ScoreValue, onlyEmpty: boolean) => {
    setDraftScores((prev) => {
      const next = { ...prev };
      for (const student of courseStudents) {
        const current = { ...(next[student.id] ?? {}) };
        for (const key of SKILL_KEYS) {
          if (!onlyEmpty || !current[key]) {
            current[key] = score;
          }
        }
        next[student.id] = current;
      }
      return next;
    });
    markUnsaved();
  };

  const handleClearAll = () => {
    setDraftScores({});
    markUnsaved();
  };

  const buildDraftSheet = (): EvaluationSheet => {
    const teacher = teachers.find((t) => t.apellidosNombres === selectedTeacherName);
    const cleanedScores: Record<string, StudentSkillScores> = {};
    for (const [studentId, sc] of Object.entries(draftScores)) {
      const hasVal = SKILL_KEYS.some((k) => {
        const v = sc?.[k];
        return typeof v === 'number' && v >= 1 && v <= 4;
      });
      if (hasVal) {
        cleanedScores[studentId] = sc;
      }
    }
    return {
      id: currentSheetId,
      schoolYear: selectedSchoolYear,
      trimester: selectedTrimester,
      date: selectedDate,
      courseId: selectedCourseId,
      paralelo: currentCourseInfo.paralelo,
      subject: selectedSubject,
      teacherName: selectedTeacherName,
      teacherCedula: teacher?.cedula ?? '',
      scores: cleanedScores,
      updatedAt: new Date().toISOString(),
    };
  };

  const handleSave = () => {
    const sheet = buildDraftSheet();
    if (!sheetHasAnyScores(sheet) && !sheets.some((s) => s.id === currentSheetId)) {
      setSaveFeedback('Ingresa al menos una nota (1–4)');
      return;
    }
    onSaveSheet(sheet);
    hasUnsavedChangesRef.current = false;
    setHasUnsavedChanges(false);
    setSaveFeedback(`Guardado (${selectedDate})`);
  };

  const handleSyncFromCalificacion = async () => {
    if (isSyncing) return;
    const sheet = buildDraftSheet();
    const hasScores = sheetHasAnyScores(sheet);
    try {
      setIsSyncing(true);
      if (hasScores) {
        onSaveSheet(sheet);
        hasUnsavedChangesRef.current = false;
        setHasUnsavedChanges(false);
        await onSyncData(sheet);
        setSaveFeedback(`Guardado y sincronizado (${selectedDate})`);
      } else {
        await onSyncData();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const columnAverages = useMemo(
    () => computeSkillColumnAverages(courseStudents, draftScores),
    [courseStudents, draftScores]
  );

  const overallCourseAverage = useMemo(() => {
    const studentVals = courseStudents
      .map((s) => computeStudentRowAverage(draftScores[s.id]).exact)
      .filter((v): v is number => v !== null);
    if (studentVals.length === 0) return { exact: null, rounded: null, code: null, label: null };
    const exact = studentVals.reduce((a, b) => a + b, 0) / studentVals.length;
    const rounded = Math.min(4, Math.max(1, Math.round(exact))) as ScoreValue;
    return {
      exact,
      rounded,
      code: scoreToScaleCode(rounded),
      label:
        rounded === 4
          ? 'SIEMPRE'
          : rounded === 3
          ? 'FRECUENTEMENTE'
          : rounded === 2
          ? 'OCASIONALMENTE'
          : 'NUNCA',
    };
  }, [courseStudents, draftScores]);

  const distribution = useMemo(
    () => computeDistributionBySex(courseStudents, draftScores),
    [courseStudents, draftScores]
  );

  const handleExportCsv = () => {
    const headers = [
      'ORD',
      'APELLIDOS Y NOMBRES',
      'SEXO',
      ...SKILLS.flatMap((sk) => [`${sk.name} (VAL)`, `${sk.name} (IND)`]),
      'PROMEDIO EXACTO',
      'VALOR REDONDEADO',
      'ESCALA',
    ];
    const rows: string[][] = [
      ['UNIDAD EDUCATIVA ANDES COLLEGE - EVALUACIÓN DEL COMPORTAMIENTO'],
      [`Año Lectivo: ${selectedSchoolYear}`, `Trimestre: ${selectedTrimester}`, `Fecha: ${selectedDate}`],
      [`Curso: ${currentCourseInfo.fullName} - ${currentCourseInfo.paralelo}`, `Asignatura: ${selectedSubject}`, `Docente: ${selectedTeacherName}`],
      [],
      headers,
      ...courseStudents.map((st, idx) => {
        const sc = draftScores[st.id] ?? {};
        const avg = computeStudentRowAverage(sc);
        return [
          String(idx + 1),
          `${st.apellidos} ${st.nombres}`,
          st.sexo,
          ...SKILLS.flatMap((sk) => {
            const val = sc[sk.id];
            return [val ? String(val) : '', val ? scoreToScaleCode(val) : ''];
          }),
          avg.exact !== null ? avg.exact.toFixed(2) : '',
          avg.rounded !== null ? String(avg.rounded) : '',
          avg.label ?? '',
        ];
      }),
    ];
    downloadCsv(
      `calificacion_${currentCourseInfo.id}_${selectedSubject.replace(/\s+/g, '_')}_${selectedDate}.csv`,
      rows
    );
  };

  const indicatorTextColor = (code: string | null) => {
    if (code === 'S') return 'text-[#4D7C0F] font-bold';
    if (code === 'F') return 'text-[#133A7C] font-bold';
    if (code === 'O') return 'text-[#B45309] font-bold';
    if (code === 'N') return 'text-rose-700 font-bold';
    return 'text-slate-400';
  };

  return (
    <div className="space-y-6">
      {/* Configuration & Date Selection Header */}
      <section className="no-print bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Hoja de Calificación por Asignatura
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              Ingresa valores del <strong className="font-mono text-slate-900">1 al 4</strong>; la
              escala (<strong className="font-mono">N, O, F, S</strong>) y los promedios se calculan
              automáticamente.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {saveFeedback && !hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4D7C0F]">
                <CheckCircle2 className="w-4 h-4" />
                <span>{saveFeedback}</span>
              </span>
            )}
            {hasUnsavedChanges && (
              <span className="text-xs font-medium text-[#B45309]">
                Cambios sin guardar
              </span>
            )}
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleSyncFromCalificacion}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-[#3F6212] bg-[#5B8C15]/10 border border-[#5B8C15]/30 hover:bg-[#5B8C15]/15 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar datos'}</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>CSV</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="hidden sm:flex px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors items-center gap-1.5"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir</span>
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Hoja</span>
            </button>
          </div>
        </div>

        {/* Filter Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 pt-4 border-t border-slate-200">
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
              Fecha de Registro
            </label>
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => onChangeDate(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Grado / Curso
            </label>
            <select
              value={selectedCourseId}
              onChange={(e) => onChangeCourseId(e.target.value as CourseId)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {COURSES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label} · Par. {c.paralelo}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Asignatura / Ámbito ({courseSubjects.length})
            </label>
            <select
              value={selectedSubject}
              onChange={(e) => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {courseSubjects.map((item) => (
                <option key={item.subject} value={item.subject}>
                  {item.subject}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Docente Responsable
            </label>
            <select
              value={selectedTeacherName}
              onChange={(e) => setSelectedTeacherName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.apellidosNombres}>
                  {t.apellidosNombres}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Historical Dates & Quick Actions */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 text-xs">
          <div className="flex flex-wrap items-center gap-2 text-slate-600">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>Fechas guardadas para esta materia:</span>
            {savedDatesForContext.length === 0 ? (
              <span className="text-slate-400">Ninguna registrada aún</span>
            ) : (
              savedDatesForContext.map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => onChangeDate(d)}
                  className={`font-mono px-2 py-0.5 rounded border transition-colors ${
                    d === selectedDate
                      ? 'border-[#133A7C] bg-[#133A7C]/8 text-[#133A7C] font-semibold'
                      : 'border-slate-200 hover:border-slate-300 text-slate-700'
                  }`}
                >
                  {d}
                </button>
              ))
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleQuickFill(4, true)}
              className="px-2.5 py-1.5 text-xs font-medium text-[#4D7C0F] bg-[#5B8C15]/10 hover:bg-[#5B8C15]/15 rounded-md transition-colors"
            >
              Completar vacíos con 4 (S)
            </button>
            <button
              type="button"
              onClick={() => handleQuickFill(3, true)}
              className="px-2.5 py-1.5 text-xs font-medium text-[#133A7C] bg-[#133A7C]/8 hover:bg-[#133A7C]/15 rounded-md transition-colors"
            >
              Completar vacíos con 3 (F)
            </button>
            <button
              type="button"
              onClick={handleClearAll}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Print-only Institutional Header */}
      <div className="hidden print:block border-b border-slate-300 pb-4 mb-4">
        <div className="text-lg font-bold text-slate-900">
          UNIDAD EDUCATIVA ANDES COLLEGE · EVALUACIÓN DEL COMPORTAMIENTO
        </div>
        <div className="text-xs text-slate-700 mt-1">
          Año Lectivo: {selectedSchoolYear} · {selectedTrimester} · Fecha: {selectedDate}
        </div>
        <div className="text-xs text-slate-700">
          Curso: {currentCourseInfo.fullName} ({currentCourseInfo.paralelo}) · Asignatura:{' '}
          {selectedSubject} · Docente: {selectedTeacherName}
        </div>
      </div>

      {/* DESKTOP GRADING MATRIX (lg and up) */}
      <section className="hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              {/* Group Headers */}
              <tr className="border-b border-slate-200 text-[11px] font-bold text-slate-700 tracking-wide">
                <th rowSpan={2} className="py-3 px-2.5 text-center border-r border-slate-200 bg-slate-50 w-10">
                  ORD
                </th>
                <th rowSpan={2} className="py-3 px-3 border-r border-slate-200 bg-slate-50 min-w-[230px]">
                  APELLIDOS Y NOMBRES
                </th>
                <th rowSpan={2} className="py-3 px-2 text-center border-r border-slate-200 bg-slate-50 w-12">
                  SEXO
                </th>
                <th colSpan={4} className="py-2 px-2 text-center border-r border-slate-200 bg-[#5B8C15]/10 text-[#3F6212]">
                  HABILIDADES COGNITIVAS
                </th>
                <th colSpan={4} className="py-2 px-2 text-center border-r border-slate-200 bg-[#C9820B]/10 text-[#92400E]">
                  HABILIDADES SOCIALES
                </th>
                <th colSpan={1} className="py-2 px-2 text-center border-r border-slate-200 bg-[#133A7C]/10 text-[#133A7C]">
                  EMOCIONALES
                </th>
                <th colSpan={2} className="py-2 px-3 text-center bg-slate-100 text-slate-900">
                  EVALUACIÓN DEL COMPORTAMIENTO
                </th>
              </tr>
              {/* Individual Skill Headers */}
              <tr className="border-b border-slate-200 bg-slate-50/70 text-[10px] font-semibold text-slate-600">
                {SKILLS.map((sk) => (
                  <th
                    key={sk.id}
                    title={`${sk.name}: ${sk.objective}`}
                    className="py-2.5 px-1.5 text-center border-r border-slate-200 min-w-[78px]"
                  >
                    <div className="leading-tight">{sk.shortName}</div>
                    <div className="mt-1 text-[9px] text-slate-400 font-mono">VAL · IND</div>
                  </th>
                ))}
                <th className="py-2.5 px-2 text-center border-r border-slate-200 w-20">
                  PROM / VAL
                </th>
                <th className="py-2.5 px-3 text-center min-w-[130px]">
                  ESCALA
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {courseStudents.map((student, idx) => {
                const stScores = draftScores[student.id] ?? {};
                const rowAvg = computeStudentRowAverage(stScores);
                return (
                  <tr key={student.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-2 px-2.5 text-center font-mono text-slate-500 border-r border-slate-200 tabular-nums">
                      {idx + 1}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900 border-r border-slate-200">
                      {student.apellidos} {student.nombres}
                    </td>
                    <td className="py-2 px-2 text-center font-mono text-slate-700 border-r border-slate-200">
                      {student.sexo}
                    </td>

                    {SKILLS.map((sk) => {
                      const val = stScores[sk.id];
                      const code = val ? scoreToScaleCode(val) : null;
                      return (
                        <td
                          key={sk.id}
                          className="py-1.5 px-1.5 border-r border-slate-200 text-center"
                        >
                          <div className="flex items-center justify-center gap-1">
                            <input
                              type="text"
                              inputMode="numeric"
                              aria-label={`${student.apellidos} ${sk.name}`}
                              value={val ?? ''}
                              onChange={(e) =>
                                handleScoreChange(student.id, sk.id, e.target.value)
                              }
                              placeholder="–"
                              className="w-8 h-8 text-center font-mono text-sm font-semibold border border-slate-300 rounded bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/40 focus:border-[#133A7C] tabular-nums"
                            />
                            <span
                              className={`w-5 text-center font-mono text-xs ${indicatorTextColor(
                                code
                              )}`}
                            >
                              {code ?? '·'}
                            </span>
                          </div>
                        </td>
                      );
                    })}

                    <td className="py-2 px-2 text-center border-r border-slate-200 font-mono tabular-nums bg-slate-50/60">
                      {rowAvg.rounded !== null ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="font-bold text-sm text-slate-900">
                            {rowAvg.rounded}
                          </span>
                          <span className="text-[10px] text-slate-500">
                            ({rowAvg.exact?.toFixed(2)})
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>

                    <td className="py-2 px-3 text-center bg-slate-50/60">
                      {rowAvg.label ? (
                        <span className={`font-mono text-xs ${indicatorTextColor(rowAvg.code)}`}>
                          {rowAvg.label}
                        </span>
                      ) : (
                        <span className="text-slate-400">Pendiente</span>
                      )}
                    </td>
                  </tr>
                );
              })}

              {/* General Average Row */}
              <tr className="bg-slate-100 border-t-2 border-slate-300 font-semibold text-xs">
                <td colSpan={3} className="py-3 px-3 text-right text-slate-800 border-r border-slate-200">
                  PROMEDIO GENERAL DEL CURSO
                </td>
                {SKILLS.map((sk) => {
                  const colAvg = columnAverages[sk.id];
                  return (
                    <td
                      key={sk.id}
                      className="py-3 px-1.5 text-center border-r border-slate-200 font-mono tabular-nums"
                    >
                      {colAvg.rounded !== null ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <span className="text-slate-900 font-bold">{colAvg.rounded}</span>
                          <span className={indicatorTextColor(colAvg.code)}>
                            {colAvg.code}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                    </td>
                  );
                })}
                <td className="py-3 px-2 text-center border-r border-slate-200 font-mono tabular-nums">
                  {overallCourseAverage.rounded !== null ? (
                    <span className="text-sm font-bold text-slate-900">
                      {overallCourseAverage.rounded}{' '}
                      <span className="text-[10px] font-normal text-slate-500">
                        ({overallCourseAverage.exact?.toFixed(2)})
                      </span>
                    </span>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="py-3 px-3 text-center font-mono">
                  <span className={indicatorTextColor(overallCourseAverage.code)}>
                    {overallCourseAverage.label ?? '—'}
                  </span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* MOBILE & TABLET GRADING CARDS (< lg) */}
      <section className="lg:hidden space-y-3">
        {courseStudents.map((student, idx) => {
          const stScores = draftScores[student.id] ?? {};
          const rowAvg = computeStudentRowAverage(stScores);
          const isExpanded = expandedStudentId === student.id;

          return (
            <div
              key={student.id}
              className="bg-white border border-slate-200 rounded-xl overflow-hidden"
            >
              <button
                type="button"
                onClick={() => setExpandedStudentId(isExpanded ? null : student.id)}
                className="w-full p-4 flex items-center justify-between gap-3 text-left min-h-[60px]"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                    #{idx + 1} · Sexo {student.sexo} · {rowAvg.completedCount}/9 criterios
                  </div>
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {student.apellidos} {student.nombres}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right font-mono tabular-nums">
                    <div className="text-sm font-bold text-slate-900">
                      {rowAvg.rounded !== null ? `${rowAvg.rounded} / 4` : '—'}
                    </div>
                    <div className={`text-[11px] ${indicatorTextColor(rowAvg.code)}`}>
                      {rowAvg.label ?? 'Sin calificar'}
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
                <div className="px-4 pb-4 pt-2 border-t border-slate-200 space-y-4 bg-slate-50/50">
                  {SKILLS.map((sk) => {
                    const currentVal = stScores[sk.id];
                    return (
                      <div key={sk.id} className="space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-800">
                            {sk.name}
                          </span>
                          <span className="text-[11px] text-slate-500">
                            {sk.category}
                          </span>
                        </div>
                        <div className="grid grid-cols-4 gap-2">
                          {([1, 2, 3, 4] as ScoreValue[]).map((val) => {
                            const active = currentVal === val;
                            const code = scoreToScaleCode(val);
                            return (
                              <button
                                key={val}
                                type="button"
                                onClick={() => handleScoreSet(student.id, sk.id, val)}
                                className={`min-h-[44px] rounded-lg border text-xs font-mono font-semibold transition-colors flex items-center justify-center gap-1 ${
                                  active
                                    ? 'bg-[#133A7C] text-white border-[#133A7C]'
                                    : 'bg-white text-slate-700 border-slate-300 hover:border-slate-400'
                                }`}
                              >
                                <span>{val}</span>
                                <span className={active ? 'text-white/80' : 'text-slate-400'}>
                                  {code}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </section>

      {/* Bottom Save & Sync Bar for quick access after grading */}
      {courseStudents.length > 0 && (
        <section className="no-print bg-white border border-slate-200 rounded-xl p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="text-xs text-slate-600">
            {hasUnsavedChanges ? (
              <span className="font-semibold text-[#B45309]">
                Tienes calificaciones sin guardar en {selectedSubject}.
              </span>
            ) : saveFeedback ? (
              <span className="font-semibold text-[#4D7C0F] inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4" />
                <span>{saveFeedback}</span>
              </span>
            ) : (
              <span>
                Recuerda guardar o sincronizar al terminar de calificar {selectedSubject}.
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5"
            >
              <Save className="w-4 h-4" />
              <span>Guardar Hoja</span>
            </button>
            <button
              type="button"
              disabled={isSyncing}
              onClick={handleSyncFromCalificacion}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-[#3F6212] bg-[#5B8C15]/10 border border-[#5B8C15]/30 hover:bg-[#5B8C15]/15 rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Sincronizando...' : 'Sincronizar datos'}</span>
            </button>
          </div>
        </section>
      )}

      {/* Bottom Summary: Distribution by Sex & Skill Bar Chart (matching PDF) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Indicators Table */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Resumen de Indicadores por Sexo
            </h2>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-600 bg-slate-50/50">
                <th className="py-2.5 px-4">Indicador</th>
                <th className="py-2.5 px-3 text-center w-16">H</th>
                <th className="py-2.5 px-3 text-center w-16">M</th>
                <th className="py-2.5 px-3 text-center w-20">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 font-mono tabular-nums">
              {[
                { code: 'N' as const, name: 'NUNCA' },
                { code: 'O' as const, name: 'OCASIONALMENTE' },
                { code: 'F' as const, name: 'FRECUENTEMENTE' },
                { code: 'S' as const, name: 'SIEMPRE' },
              ].map((row) => (
                <tr key={row.code}>
                  <td className="py-2.5 px-4 font-sans font-medium text-slate-800">
                    <span className={`font-mono mr-2 ${indicatorTextColor(row.code)}`}>
                      {row.code}
                    </span>
                    {row.name}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-700">
                    {distribution[row.code].H}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-700">
                    {distribution[row.code].M}
                  </td>
                  <td className="py-2.5 px-3 text-center font-bold text-slate-900">
                    {distribution[row.code].total}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bar Chart of Skill Averages */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-sm font-bold text-slate-900">
              Promedio General por Habilidad (Escala 1–4)
            </h2>
            <span className="text-xs font-mono text-slate-500 tabular-nums">
              Promedio curso: {overallCourseAverage.exact !== null ? overallCourseAverage.exact.toFixed(2) : '—'}
            </span>
          </div>

          <div className="grid grid-cols-9 gap-2 sm:gap-3 items-end h-44 pt-4 border-b border-slate-200 pb-2">
            {SKILLS.map((sk, idx) => {
              const colAvg = columnAverages[sk.id];
              const val = colAvg.exact ?? 0;
              const heightPct = Math.round((val / 4) * 100);
              const barColor =
                sk.category === 'Cognitivas'
                  ? 'bg-[#5B8C15]'
                  : sk.category === 'Sociales'
                  ? 'bg-[#C9820B]'
                  : 'bg-[#133A7C]';

              return (
                <div key={sk.id} className="flex flex-col items-center justify-end h-full gap-1.5">
                  <span className="font-mono text-[11px] font-semibold text-slate-700 tabular-nums">
                    {colAvg.exact !== null ? colAvg.exact.toFixed(1) : '0'}
                  </span>
                  <div className="w-full max-w-[32px] bg-slate-100 rounded-t h-28 flex items-end overflow-hidden">
                    <div
                      className={`w-full rounded-t transition-all duration-200 ${barColor}`}
                      style={{ height: `${heightPct}%` }}
                      title={`${sk.name}: ${colAvg.exact?.toFixed(2) ?? 0}`}
                    />
                  </div>
                  <span className="font-mono text-[10px] text-slate-500 tabular-nums">
                    {idx + 1}
                  </span>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
            <span>1–4: Cognitivas (Autoconoc., Pens. Crítico, Problemas, Decisiones)</span>
            <span>5–8: Sociales (Equipo, Empatía, Conflictos, Comunicación)</span>
            <span>9: Emocionales</span>
          </div>
        </div>
      </section>
    </div>
  );
};
