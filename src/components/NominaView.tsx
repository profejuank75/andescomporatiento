import React, { useMemo, useState } from 'react';
import {
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { COURSES } from '../data/seedData';
import { CourseId, Sexo, Student, Teacher } from '../types';
import {
  downloadCsv,
  getRoleDisplayName,
  maskCedula,
  validateEcuadorianCedula,
} from '../utils/evaluation';

interface NominaViewProps {
  students: Student[];
  teachers: Teacher[];
  onAddStudent: (student: Omit<Student, 'id'>) => void;
  onUpdateStudent: (student: Student) => void;
  onDeleteStudent: (id: string) => void;
}

export const NominaView: React.FC<NominaViewProps> = ({
  students,
  teachers,
  onAddStudent,
  onUpdateStudent,
  onDeleteStudent,
}) => {
  const [subTab, setSubTab] = useState<'estudiantes' | 'docentes'>('estudiantes');
  const [selectedCourse, setSelectedCourse] = useState<'todos' | CourseId>('todos');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state for Add / Edit Student
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [formApellidos, setFormApellidos] = useState('');
  const [formNombres, setFormNombres] = useState('');
  const [formCedula, setFormCedula] = useState('');
  const [formCourseId, setFormCourseId] = useState<CourseId>('10mo-egb');
  const [formParalelo, setFormParalelo] = useState('A');
  const [formSexo, setFormSexo] = useState<Sexo>('H');
  const [formError, setFormError] = useState('');

  // Delete confirmation modal
  const [studentToDelete, setStudentToDelete] = useState<Student | null>(null);

  const courseMap = useMemo(() => {
    const map = new Map<CourseId, string>();
    COURSES.forEach((c) => map.set(c.id, c.label));
    return map;
  }, []);

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students
      .filter((s) => (selectedCourse === 'todos' ? true : s.courseId === selectedCourse))
      .filter((s) => {
        if (!q) return true;
        const full = `${s.apellidos} ${s.nombres}`.toLowerCase();
        return full.includes(q) || s.cedula.includes(q);
      })
      .sort((a, b) => {
        if (a.courseId !== b.courseId) {
          return (
            COURSES.findIndex((c) => c.id === a.courseId) -
            COURSES.findIndex((c) => c.id === b.courseId)
          );
        }
        return `${a.apellidos} ${a.nombres}`.localeCompare(`${b.apellidos} ${b.nombres}`);
      });
  }, [students, selectedCourse, searchQuery]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return teachers.filter((t) => {
      if (!q) return true;
      return (
        t.apellidosNombres.toLowerCase().includes(q) ||
        t.cedula.includes(q) ||
        t.correo.toLowerCase().includes(q) ||
        t.assignments.some((a) => a.subject.toLowerCase().includes(q))
      );
    });
  }, [teachers, searchQuery]);

  const missingCedulaCount = useMemo(
    () => filteredStudents.filter((s) => !s.cedula.trim()).length,
    [filteredStudents]
  );

  const openAddModal = () => {
    setEditingStudent(null);
    setFormApellidos('');
    setFormNombres('');
    setFormCedula('');
    setFormCourseId(selectedCourse === 'todos' ? '10mo-egb' : selectedCourse);
    setFormParalelo('A');
    setFormSexo('H');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setFormApellidos(student.apellidos);
    setFormNombres(student.nombres);
    setFormCedula(student.cedula);
    setFormCourseId(student.courseId);
    setFormParalelo(student.paralelo);
    setFormSexo(student.sexo);
    setFormError('');
    setIsModalOpen(true);
  };

  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const ap = formApellidos.trim().toUpperCase();
    const nom = formNombres.trim().toUpperCase();
    const ced = formCedula.trim();

    if (!ap || !nom) {
      setFormError('Ingresa los apellidos y nombres completos del estudiante.');
      return;
    }
    if (ced && !validateEcuadorianCedula(ced)) {
      setFormError('La cédula debe tener 10 dígitos numéricos (o quedar vacía si está pendiente).');
      return;
    }

    if (editingStudent) {
      onUpdateStudent({
        ...editingStudent,
        apellidos: ap,
        nombres: nom,
        cedula: ced,
        courseId: formCourseId,
        paralelo: formParalelo.trim().toUpperCase() || 'A',
        sexo: formSexo,
      });
    } else {
      onAddStudent({
        apellidos: ap,
        nombres: nom,
        cedula: ced,
        courseId: formCourseId,
        paralelo: formParalelo.trim().toUpperCase() || 'A',
        sexo: formSexo,
      });
    }
    setIsModalOpen(false);
  };

  const handleExportNominaCsv = () => {
    if (subTab === 'estudiantes') {
      const rows: string[][] = [
        ['ORD', 'APELLIDOS', 'NOMBRES', 'CÉDULA', 'CURSO', 'PARALELO', 'SEXO'],
        ...filteredStudents.map((s, idx) => [
          String(idx + 1),
          s.apellidos,
          s.nombres,
          s.cedula || 'Pendiente',
          courseMap.get(s.courseId) ?? s.courseId,
          s.paralelo,
          s.sexo,
        ]),
      ];
      downloadCsv(`nomina_estudiantes_${selectedCourse}.csv`, rows);
    } else {
      const rows: string[][] = [
        ['ORD', 'APELLIDOS Y NOMBRES', 'CÉDULA', 'TELÉFONO', 'CORREO', 'ROL', 'CURSO TUTOR', 'CARGA HORARIA (CURSO - ASIGNATURA - HORAS)'],
        ...filteredTeachers.map((t, idx) => [
          String(idx + 1),
          t.apellidosNombres,
          maskCedula(t.cedula),
          t.telefono,
          t.correo,
          getRoleDisplayName(t.defaultRole),
          t.tutorCourseId ? courseMap.get(t.tutorCourseId) ?? t.tutorCourseId : '—',
          t.assignments.length > 0
            ? t.assignments
                .map((a) => `${courseMap.get(a.courseId) ?? a.courseId}: ${a.subject} (${a.weeklyHours}h)`)
                .join(' | ')
            : 'Sin asignación',
        ]),
      ];
      downloadCsv('nomina_docentes_carga_horaria.csv', rows);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold text-slate-900">
              Gestión de Nómina Institucional
            </h1>
            <div className="text-xs sm:text-sm text-slate-600 flex flex-wrap items-center gap-2">
              <span className="tabular-nums font-medium text-slate-900">
                {students.length} estudiantes registrados
              </span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{teachers.length} docentes</span>
              {subTab === 'estudiantes' && missingCedulaCount > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#B45309] font-medium tabular-nums">
                    {missingCedulaCount} cédulas por completar en esta vista
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg">
              <button
                type="button"
                onClick={() => setSubTab('estudiantes')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subTab === 'estudiantes'
                    ? 'bg-white text-[#133A7C] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Estudiantes ({students.length})
              </button>
              <button
                type="button"
                onClick={() => setSubTab('docentes')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  subTab === 'docentes'
                    ? 'bg-white text-[#133A7C] font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Docentes ({teachers.length})
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportNominaCsv}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Exportar CSV</span>
            </button>

            {subTab === 'estudiantes' && (
              <button
                type="button"
                onClick={openAddModal}
                className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4" />
                <span>Nuevo Estudiante</span>
              </button>
            )}
          </div>
        </div>

        {/* Search & Course filter */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-2 border-t border-slate-200">
          <div className={subTab === 'estudiantes' ? 'md:col-span-7' : 'md:col-span-12'}>
            <label htmlFor="nomina-search" className="sr-only">
              Buscar por apellidos, nombres o cédula
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                id="nomina-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  subTab === 'estudiantes'
                    ? 'Buscar estudiante por apellidos, nombres o número de cédula...'
                    : 'Buscar docente por nombre, cédula o asignatura...'
                }
                className="w-full pl-10 pr-4 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
              />
            </div>
          </div>

          {subTab === 'estudiantes' && (
            <div className="md:col-span-5">
              <label htmlFor="nomina-course-filter" className="sr-only">
                Filtrar por curso
              </label>
              <select
                id="nomina-course-filter"
                value={selectedCourse}
                onChange={(e) => setSelectedCourse(e.target.value as 'todos' | CourseId)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
              >
                <option value="todos">Todos los cursos ({students.length} estudiantes)</option>
                {COURSES.map((c) => {
                  const count = students.filter((s) => s.courseId === c.id).length;
                  return (
                    <option key={c.id} value={c.id}>
                      {c.label} · {c.nivel} ({count})
                    </option>
                  );
                })}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Students Table & Responsive Cards */}
      {subTab === 'estudiantes' ? (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {filteredStudents.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <Users className="w-8 h-8 text-slate-400 mx-auto" />
              <div className="text-sm font-semibold text-slate-900">
                No se encontraron estudiantes
              </div>
              <p className="text-xs text-slate-500">
                Prueba con otro término de búsqueda o agrega un nuevo estudiante al curso.
              </p>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#133A7C] rounded-lg"
              >
                <Plus className="w-4 h-4" />
                <span>Agregar Estudiante</span>
              </button>
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                      <th className="py-3 px-4 w-14 text-center">Ord</th>
                      <th className="py-3 px-4">Apellidos y Nombres</th>
                      <th className="py-3 px-4 w-36">Cédula</th>
                      <th className="py-3 px-4 w-32">Curso</th>
                      <th className="py-3 px-4 w-20 text-center">Par.</th>
                      <th className="py-3 px-4 w-20 text-center">Sexo</th>
                      <th className="py-3 px-4 w-28 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {filteredStudents.map((student, idx) => (
                      <tr
                        key={student.id}
                        className="hover:bg-slate-50/80 transition-colors"
                      >
                        <td className="py-3 px-4 text-center font-mono text-xs text-slate-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900">
                          {student.apellidos} {student.nombres}
                        </td>
                        <td className="py-3 px-4 font-mono text-xs tabular-nums">
                          {student.cedula ? (
                            <span className="text-slate-800">{student.cedula}</span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              className="text-[#B45309] hover:underline font-sans font-medium"
                            >
                              Registrar cédula
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-slate-700">
                          {courseMap.get(student.courseId) ?? student.courseId}
                        </td>
                        <td className="py-3 px-4 text-center text-xs font-mono text-slate-600">
                          {student.paralelo}
                        </td>
                        <td className="py-3 px-4 text-center text-xs font-mono text-slate-700">
                          {student.sexo}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => openEditModal(student)}
                              aria-label={`Editar a ${student.apellidos} ${student.nombres}`}
                              className="p-2 text-slate-500 hover:text-[#133A7C] hover:bg-slate-100 rounded-md transition-colors"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setStudentToDelete(student)}
                              aria-label={`Eliminar a ${student.apellidos} ${student.nombres}`}
                              className="p-2 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet Card List */}
              <div className="md:hidden divide-y divide-slate-200">
                {filteredStudents.map((student, idx) => (
                  <div key={student.id} className="p-4 flex items-start justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="text-xs text-slate-500 font-mono tabular-nums">
                        #{idx + 1} · {courseMap.get(student.courseId)} ({student.paralelo}) · Sexo {student.sexo}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 break-words">
                        {student.apellidos} {student.nombres}
                      </div>
                      <div className="text-xs font-mono tabular-nums">
                        {student.cedula ? (
                          <span className="text-slate-700">CI: {student.cedula}</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openEditModal(student)}
                            className="text-[#B45309] font-sans font-medium underline"
                          >
                            Completar cédula
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(student)}
                        aria-label={`Editar a ${student.apellidos}`}
                        className="p-2.5 text-slate-600 hover:text-[#133A7C] bg-slate-50 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setStudentToDelete(student)}
                        aria-label={`Eliminar a ${student.apellidos}`}
                        className="p-2.5 text-slate-600 hover:text-rose-700 bg-slate-50 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      ) : (
        /* Teachers Directory */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4 w-12 text-center">Ord</th>
                  <th className="py-3 px-4 min-w-[230px]">Docente y Contacto</th>
                  <th className="py-3 px-4 w-32">Cédula</th>
                  <th className="py-3 px-4 w-44">Rol / Tutoría</th>
                  <th className="py-3 px-4">Carga Horaria Asignada (Curso · Asignatura · Horas)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filteredTeachers.map((t, idx) => {
                  const totalHours = t.assignments.reduce((sum, a) => sum + a.weeklyHours, 0);
                  return (
                    <tr key={t.id} className="hover:bg-slate-50/70 transition-colors align-top">
                      <td className="py-3.5 px-4 text-center font-mono text-xs text-slate-500 tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-3.5 px-4 space-y-0.5">
                        <div className="font-semibold text-slate-900 text-xs sm:text-sm">
                          {t.apellidosNombres}
                        </div>
                        <div className="text-[11px] text-slate-500 font-mono">
                          {t.telefono} · {t.correo}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-700 tabular-nums">
                        {maskCedula(t.cedula)}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-[#133A7C]">
                        <div>{getRoleDisplayName(t.defaultRole)}</div>
                        {t.tutorCourseId && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Tutor: {courseMap.get(t.tutorCourseId) ?? t.tutorCourseId}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-700">
                        {t.assignments.length === 0 ? (
                          <span className="text-slate-400">Sin carga asignada ({totalHours}h)</span>
                        ) : (
                          <div className="space-y-1">
                            <div className="flex flex-wrap gap-1.5">
                              {t.assignments.map((a, i) => (
                                <span
                                  key={`${t.id}-${a.courseId}-${a.subject}-${i}`}
                                  className="inline-block px-2 py-0.5 bg-slate-100 border border-slate-200 rounded text-[11px] text-slate-800"
                                >
                                  <strong className="text-[#133A7C]">
                                    {courseMap.get(a.courseId) ?? a.courseId}
                                  </strong>{' '}
                                  · {a.subject}
                                  {a.weeklyHours > 0 ? ` (${a.weeklyHours}h)` : ''}
                                </span>
                              ))}
                            </div>
                            <div className="text-[11px] font-mono text-slate-500 tabular-nums">
                              Total carga: {totalHours} horas semanales
                            </div>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-200">
            {filteredTeachers.map((t, idx) => {
              const totalHours = t.assignments.reduce((sum, a) => sum + a.weeklyHours, 0);
              return (
                <div key={t.id} className="p-4 space-y-2">
                  <div className="text-xs text-slate-500 font-mono tabular-nums">
                    #{idx + 1} · CI: {maskCedula(t.cedula)} · {t.telefono}
                  </div>
                  <div className="text-sm font-semibold text-slate-900">
                    {t.apellidosNombres}
                  </div>
                  <div className="text-xs text-slate-500">{t.correo}</div>
                  <div className="text-xs font-medium text-[#133A7C]">
                    {getRoleDisplayName(t.defaultRole)}
                    {t.tutorCourseId ? ` · Tutor ${courseMap.get(t.tutorCourseId)}` : ''}
                  </div>
                  <div className="text-xs text-slate-600 leading-relaxed">
                    {t.assignments.length === 0
                      ? 'Sin carga asignada'
                      : `${t.assignments
                          .map((a) => `${courseMap.get(a.courseId)}: ${a.subject}`)
                          .join(' · ')} (Total: ${totalHours}h)`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Add / Edit Student Modal */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {editingStudent ? 'Editar Estudiante' : 'Registrar Nuevo Estudiante'}
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveStudent} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 text-xs font-medium text-rose-800 bg-rose-50 border border-rose-200 rounded-lg">
                  {formError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Apellidos
                  </label>
                  <input
                    type="text"
                    required
                    value={formApellidos}
                    onChange={(e) => setFormApellidos(e.target.value)}
                    placeholder="Ej. ALDAZ PACHACAMA"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Nombres
                  </label>
                  <input
                    type="text"
                    required
                    value={formNombres}
                    onChange={(e) => setFormNombres(e.target.value)}
                    placeholder="Ej. DENNIS RAFAEL"
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Cédula de Identidad
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={10}
                    value={formCedula}
                    onChange={(e) => setFormCedula(e.target.value.replace(/\D/g, ''))}
                    placeholder="10 dígitos (ej. 0604954420)"
                    className="w-full px-3 py-2.5 text-sm font-mono border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Curso / Grado
                  </label>
                  <select
                    value={formCourseId}
                    onChange={(e) => setFormCourseId(e.target.value as CourseId)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                  >
                    {COURSES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.label} · {c.nivel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Paralelo
                  </label>
                  <input
                    type="text"
                    maxLength={2}
                    value={formParalelo}
                    onChange={(e) => setFormParalelo(e.target.value)}
                    className="w-full px-3 py-2.5 text-sm font-mono uppercase border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Sexo
                  </label>
                  <select
                    value={formSexo}
                    onChange={(e) => setFormSexo(e.target.value as Sexo)}
                    className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                  >
                    <option value="H">H (Hombre)</option>
                    <option value="M">M (Mujer)</option>
                  </select>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg"
                >
                  {editingStudent ? 'Guardar cambios' : 'Registrar estudiante'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {studentToDelete && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Eliminar estudiante de la nómina
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              ¿Confirmas eliminar a{' '}
              <strong className="text-slate-900">
                {studentToDelete.apellidos} {studentToDelete.nombres}
              </strong>{' '}
              de {courseMap.get(studentToDelete.courseId)}? Esta acción no se puede deshacer.
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setStudentToDelete(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteStudent(studentToDelete.id);
                  setStudentToDelete(null);
                }}
                className="px-4 py-2 text-sm font-medium text-white bg-rose-700 hover:bg-rose-800 rounded-lg"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
