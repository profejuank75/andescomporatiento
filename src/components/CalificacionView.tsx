import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  Eye,
  EyeOff,
  FileText,
  KeyRound,
  Lock,
  Printer,
  RotateCcw,
  Save,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import { InstitutionalPrintReport } from './InstitutionalPrintReport';
import { PrintPreviewModal } from './PrintPreviewModal';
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
  canSessionEditSubjectDirectly,
  computeDistributionBySex,
  computeSkillColumnAverages,
  computeStudentRowAverage,
  downloadCsv,
  getAssignedTeachersForCourseSubject,
  getRoleDisplayName,
  isSessionIdentified,
  scoreToScaleCode,
  sheetHasAnyScores,
  SKILL_KEYS,
  verifyGradeEditAuthorization,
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
  onSaveSheet: (sheet: EvaluationSheet) => Promise<void> | void;
  onOpenRoleModal: () => void;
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
  onOpenRoleModal,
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
  const [isSaving, setIsSaving] = useState(false);
  const [isPrintPreviewOpen, setIsPrintPreviewOpen] = useState(false);
  const [authorizedGrant, setAuthorizedGrant] = useState<{
    sheetId: string;
    authorizedBy: string;
    reason: string;
  } | null>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authPin, setAuthPin] = useState('');
  const [showAuthPin, setShowAuthPin] = useState(false);
  const [authReason, setAuthReason] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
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

  const identified = useMemo(
    () => isSessionIdentified(session, teachers),
    [session, teachers]
  );

  const assignedTeachers = useMemo(
    () =>
      getAssignedTeachersForCourseSubject(
        selectedCourseId,
        selectedSubject,
        teachers
      ),
    [selectedCourseId, selectedSubject, teachers]
  );

  const canDirectEdit = useMemo(
    () =>
      canSessionEditSubjectDirectly(
        session,
        selectedCourseId,
        selectedSubject,
        teachers
      ),
    [session, selectedCourseId, selectedSubject, teachers]
  );

  const isAuthorizedOverride = authorizedGrant?.sheetId === currentSheetId;
  const canEditCurrentSheet = canDirectEdit || isAuthorizedOverride;

  useEffect(() => {
    setAuthorizedGrant((prev) =>
      prev && prev.sheetId === currentSheetId ? prev : null
    );
  }, [currentSheetId, session.userName, session.role]);

  const markUnsaved = () => {
    hasUnsavedChangesRef.current = true;
    setHasUnsavedChanges(true);
  };

  const handleScoreChange = (studentId: string, skillKey: SkillKey, rawValue: string) => {
    if (!canEditCurrentSheet) return;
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
    if (!canEditCurrentSheet) return;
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
    if (!canEditCurrentSheet) return;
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
    if (!canEditCurrentSheet) return;
    setDraftScores({});
    markUnsaved();
  };

  const openAuthModal = () => {
    setAuthPin('');
    setShowAuthPin(false);
    setAuthReason('');
    setAuthError(null);
    setIsAuthModalOpen(true);
  };

  const handleGrantAuthorization = (e: React.FormEvent) => {
    e.preventDefault();
    const res = verifyGradeEditAuthorization(
      authPin,
      selectedCourseId,
      selectedSubject,
      teachers
    );
    if (!res.ok) {
      setAuthError(res.error ?? 'Clave de autorización inválida.');
      return;
    }
    setAuthorizedGrant({
      sheetId: currentSheetId,
      authorizedBy: res.authorizedBy ?? 'Docente autorizado',
      reason: authReason.trim(),
    });
    setIsAuthModalOpen(false);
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

  const handleSave = async () => {
    if (isSaving || !canEditCurrentSheet) return;
    const sheet = buildDraftSheet();
    if (!sheetHasAnyScores(sheet) && !sheets.some((s) => s.id === currentSheetId)) {
      setSaveFeedback('Ingresa al menos una nota (1–4)');
      return;
    }
    try {
      setIsSaving(true);
      await onSaveSheet(sheet);
      hasUnsavedChangesRef.current = false;
      setHasUnsavedChanges(false);
      setSaveFeedback(`Guardado y sincronizado (${selectedDate})`);
    } finally {
      setIsSaving(false);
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
              onClick={() => setIsPrintPreviewOpen(true)}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5"
            >
              <FileText className="w-4 h-4" />
              <span>Vista previa</span>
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
              disabled={isSaving || !canEditCurrentSheet}
              onClick={handleSave}
              className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Save className="w-4 h-4" />
              <span>{isSaving ? 'Guardando...' : 'Guardar Hoja'}</span>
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
              disabled={!canEditCurrentSheet}
              onChange={(e) => setSelectedTeacherName(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
            >
              {teachers.map((t) => (
                <option key={t.id} value={t.apellidosNombres}>
                  {t.apellidosNombres}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Access & Authorization Security Notice */}
        {!canEditCurrentSheet ? (
          <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 text-xs text-amber-950">
              <Lock className="w-4 h-4 text-[#B45309] shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <div className="font-semibold">
                  {!identified
                    ? 'Sesión sin identificar · Modo solo lectura'
                    : `Modo solo lectura · ${getRoleDisplayName(session.role)}`}
                </div>
                <p className="text-amber-900/90 leading-relaxed">
                  {!identified
                    ? 'Identifícate con tu nombre y número de cédula en Perfil para habilitar la calificación de tus asignaturas.'
                    : ['rectorado', 'coordinador', 'dece', 'secretaria'].includes(
                        session.role
                      )
                    ? `Por seguridad académica, ${getRoleDisplayName(
                        session.role
                      )} no puede modificar notas sin autorización del docente responsable (${
                        assignedTeachers.map((t) => t.apellidosNombres).join(' / ') ||
                        'Docente asignado'
                      }).`
                    : `Solo el docente responsable asignado (${
                        assignedTeachers.map((t) => t.apellidosNombres).join(' / ') ||
                        'Otro docente'
                      }) puede calificar esta asignatura sin autorización.`}
                </p>
              </div>
            </div>
            <div className="shrink-0 flex items-center gap-2">
              {!identified ? (
                <button
                  type="button"
                  onClick={onOpenRoleModal}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  <span>Identificarme</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="px-3.5 py-2 text-xs font-semibold text-amber-950 bg-white border border-amber-400 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Pedir autorización</span>
                </button>
              )}
            </div>
          </div>
        ) : session.isSuperAdmin ? (
          <div className="rounded-lg border border-[#133A7C]/30 bg-[#133A7C]/5 px-4 py-2.5 flex items-center gap-2 text-xs text-[#133A7C]">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              <strong>Modo Superadministrador activo ({session.userName})</strong> · Tienes permiso directo para modificar y guardar cualquier hoja o dato.
            </span>
          </div>
        ) : (
          isAuthorizedOverride &&
          authorizedGrant && (
            <div className="rounded-lg border border-[#5B8C15]/40 bg-[#5B8C15]/10 px-4 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-[#3F6212]">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>
                  Edición autorizada por <strong>{authorizedGrant.authorizedBy}</strong>
                  {authorizedGrant.reason ? ` · Motivo: ${authorizedGrant.reason}` : ''}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setAuthorizedGrant(null)}
                className="px-2.5 py-1 text-[11px] font-semibold bg-white border border-[#5B8C15]/30 rounded hover:bg-slate-50 transition-colors self-start sm:self-auto"
              >
                Bloquear edición
              </button>
            </div>
          )
        )}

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
              disabled={!canEditCurrentSheet}
              onClick={() => handleQuickFill(4, true)}
              className="px-2.5 py-1.5 text-xs font-medium text-[#4D7C0F] bg-[#5B8C15]/10 hover:bg-[#5B8C15]/15 rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Completar vacíos con 4 (S)
            </button>
            <button
              type="button"
              disabled={!canEditCurrentSheet}
              onClick={() => handleQuickFill(3, true)}
              className="px-2.5 py-1.5 text-xs font-medium text-[#133A7C] bg-[#133A7C]/8 hover:bg-[#133A7C]/15 rounded-md transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Completar vacíos con 3 (F)
            </button>
            <button
              type="button"
              disabled={!canEditCurrentSheet}
              onClick={handleClearAll}
              className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Limpiar</span>
            </button>
          </div>
        </div>
      </section>

      {/* Print-only Formal Institutional Report */}
      <div className="hidden print:block print-only-report">
        <InstitutionalPrintReport
          mode="calificacion"
          students={students}
          teachers={teachers}
          schoolYear={selectedSchoolYear}
          trimester={selectedTrimester}
          date={selectedDate}
          courseId={selectedCourseId}
          subject={selectedSubject}
          teacherName={selectedTeacherName}
          draftScores={draftScores}
        />
      </div>

      {/* DESKTOP GRADING MATRIX (lg and up) */}
      <section className="no-print hidden lg:block bg-white border border-slate-200 rounded-xl overflow-hidden">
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
                              disabled={!canEditCurrentSheet}
                              aria-label={`${student.apellidos} ${sk.name}`}
                              value={val ?? ''}
                              onChange={(e) =>
                                handleScoreChange(student.id, sk.id, e.target.value)
                              }
                              placeholder="–"
                              className="w-8 h-8 text-center font-mono text-sm font-semibold border border-slate-300 rounded bg-white text-slate-900 disabled:bg-slate-100 disabled:text-slate-600 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/40 focus:border-[#133A7C] tabular-nums"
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
      <section className="no-print lg:hidden space-y-3">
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
                                disabled={!canEditCurrentSheet}
                                onClick={() => handleScoreSet(student.id, sk.id, val)}
                                className={`min-h-[44px] rounded-lg border text-xs font-mono font-semibold transition-colors flex items-center justify-center gap-1 disabled:opacity-60 disabled:cursor-not-allowed ${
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
                Al presionar Guardar Hoja, tus notas de {selectedSubject} se guardan y sincronizan automáticamente.
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {!canEditCurrentSheet ? (
              <button
                type="button"
                onClick={identified ? openAuthModal : onOpenRoleModal}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-amber-950 bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-lg transition-colors flex items-center gap-1.5"
              >
                <KeyRound className="w-4 h-4" />
                <span>{identified ? 'Solicitar autorización' : 'Identificarme'}</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5 disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                <span>{isSaving ? 'Guardando...' : 'Guardar Hoja'}</span>
              </button>
            )}
          </div>
        </section>
      )}

      {/* Bottom Summary: Distribution by Sex & Skill Bar Chart (matching PDF) */}
      <section className="no-print grid grid-cols-1 lg:grid-cols-12 gap-6">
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

      <PrintPreviewModal
        isOpen={isPrintPreviewOpen}
        onClose={() => setIsPrintPreviewOpen(false)}
        title={`${currentCourseInfo.label} · ${selectedSubject}`}
      >
        <InstitutionalPrintReport
          mode="calificacion"
          students={students}
          teachers={teachers}
          schoolYear={selectedSchoolYear}
          trimester={selectedTrimester}
          date={selectedDate}
          courseId={selectedCourseId}
          subject={selectedSubject}
          teacherName={selectedTeacherName}
          draftScores={draftScores}
        />
      </PrintPreviewModal>

      {/* Teacher Authorization Modal */}
      {isAuthModalOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="auth-modal-title"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <KeyRound className="w-5 h-5 text-[#133A7C]" />
                <h2 id="auth-modal-title" className="font-display text-base font-bold text-slate-900">
                  Autorización para Modificar Notas
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsAuthModalOpen(false)}
                aria-label="Cerrar"
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleGrantAuthorization} className="p-6 space-y-4">
              <div className="rounded-lg bg-slate-50 border border-slate-200 p-3 text-xs text-slate-700 space-y-1">
                <div>
                  Curso: <strong className="text-slate-900">{currentCourseInfo.label}</strong> ·{' '}
                  Asignatura: <strong className="text-slate-900">{selectedSubject}</strong>
                </div>
                <div>
                  Docente responsable:{' '}
                  <strong className="text-[#133A7C]">
                    {assignedTeachers.map((t) => t.apellidosNombres).join(' / ') ||
                      'Por asignar'}
                  </strong>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Motivo de la modificación (opcional)
                </label>
                <input
                  type="text"
                  value={authReason}
                  onChange={(e) => setAuthReason(e.target.value)}
                  placeholder="Ej. Corrección solicitada por junta de curso"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Clave de autorización (Cédula del docente o Superadministrador)
                </label>
                <div className="relative">
                  <input
                    type={showAuthPin ? 'text' : 'password'}
                    inputMode="text"
                    autoComplete="off"
                    value={authPin}
                    onChange={(e) => {
                      setAuthPin(e.target.value);
                      setAuthError(null);
                    }}
                    placeholder="Cédula del docente o clave de autorización"
                    className="w-full pl-3 pr-10 py-2.5 text-sm font-mono border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30"
                  />
                  <button
                    type="button"
                    onClick={() => setShowAuthPin((v) => !v)}
                    className="p-1.5 text-slate-400 hover:text-slate-700 absolute right-2 top-1/2 -translate-y-1/2 rounded"
                  >
                    {showAuthPin ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              {authError && (
                <div className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                  {authError}
                </div>
              )}

              <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAuthModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg"
                >
                  Autorizar edición
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
