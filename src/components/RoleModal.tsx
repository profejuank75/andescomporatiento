import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, ShieldCheck, UserCheck, X } from 'lucide-react';
import { COURSES } from '../data/seedData';
import { ActiveSession, CourseId, Teacher, UserRole } from '../types';
import { canAccessConsolidado, getRoleDisplayName } from '../utils/evaluation';

interface RoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: ActiveSession;
  teachers: Teacher[];
  onSwitchSession: (next: ActiveSession) => void;
}

const ROLE_OPTIONS: Array<{
  role: UserRole;
  title: string;
  description: string;
}> = [
  {
    role: 'docente',
    title: 'Docente de Materia',
    description:
      'Ingresa nómina y registra calificaciones de comportamiento por asignatura. No accede al consolidado.',
  },
  {
    role: 'tutor',
    title: 'Docente Tutor',
    description:
      'Accede a las calificaciones y al consolidado general de su curso tutorado.',
  },
  {
    role: 'dece',
    title: 'DECE',
    description:
      'Departamento de Consejería Estudiantil. Acceso completo al consolidado para seguimiento socioemocional.',
  },
  {
    role: 'coordinador',
    title: 'Coordinador Académico',
    description:
      'Acceso completo a todos los cursos, asignaturas y consolidado institucional.',
  },
  {
    role: 'secretaria',
    title: 'Secretaría',
    description:
      'Gestión de nómina estudiantil, cédulas y consulta del consolidado por fecha.',
  },
  {
    role: 'rectorado',
    title: 'Rectorado',
    description:
      'Supervisión institucional completa del consolidado y reportes de comportamiento.',
  },
];

export const RoleModal: React.FC<RoleModalProps> = ({
  isOpen,
  onClose,
  session,
  teachers,
  onSwitchSession,
}) => {
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() => {
    const match = teachers.find((t) => t.apellidosNombres === session.userName);
    return match?.id ?? teachers[0]?.id ?? '';
  });
  const [selectedRole, setSelectedRole] = useState<UserRole>(session.role);
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>(
    session.tutorCourseId ?? '3ro-egb'
  );
  const [showManualOverride, setShowManualOverride] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const match = teachers.find((t) => t.apellidosNombres === session.userName);
    if (match) {
      setSelectedTeacherId(match.id);
      setSelectedRole(session.role);
      setSelectedCourseId(
        session.tutorCourseId ?? match.tutorCourseId ?? '3ro-egb'
      );
    } else {
      const first = teachers[0];
      if (first) {
        setSelectedTeacherId(first.id);
        setSelectedRole(session.role);
        setSelectedCourseId(
          session.tutorCourseId ?? first.tutorCourseId ?? '3ro-egb'
        );
      }
    }
    setShowManualOverride(false);
  }, [isOpen, session, teachers]);

  if (!isOpen) return null;

  const selectedTeacher =
    teachers.find((t) => t.id === selectedTeacherId) ?? teachers[0];
  const assignedCourse = COURSES.find((c) => c.id === selectedCourseId);
  const allowsConsolidado = canAccessConsolidado(selectedRole);

  const handleTeacherPick = (teacherId: string) => {
    setSelectedTeacherId(teacherId);
    const teacher = teachers.find((t) => t.id === teacherId);
    if (teacher) {
      setSelectedRole(teacher.defaultRole);
      if (teacher.tutorCourseId) {
        setSelectedCourseId(teacher.tutorCourseId);
      }
    }
  };

  const handleRolePick = (role: UserRole) => {
    setSelectedRole(role);
    if (role === 'tutor' && selectedTeacher?.tutorCourseId) {
      setSelectedCourseId(selectedTeacher.tutorCourseId);
    }
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = selectedTeacher;
    onSwitchSession({
      role: selectedRole,
      userName: teacher?.apellidosNombres ?? 'Usuario Institucional',
      cedula: teacher?.cedula ?? '',
      tutorCourseId: selectedRole === 'tutor' ? selectedCourseId : undefined,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-5 h-5 text-[#133A7C]" />
            <h2 id="role-modal-title" className="font-display text-lg font-bold text-slate-900">
              Perfil y Control de Acceso
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleApply} className="p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          <div className="text-xs sm:text-sm text-slate-600">
            Sesión actual:{' '}
            <span className="font-semibold text-slate-900">
              {getRoleDisplayName(session.role)}
            </span>{' '}
            · <span>{session.userName}</span>
          </div>

          {/* Step 1 (Single Selection): Pick Institutional Person -> Auto-assign Role & Course */}
          <div className="space-y-2">
            <label
              htmlFor="session-teacher"
              className="block text-xs font-semibold text-slate-700"
            >
              Selecciona tu nombre (tu rol y curso se asignan automáticamente)
            </label>
            <select
              id="session-teacher"
              value={selectedTeacherId}
              onChange={(e) => handleTeacherPick(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm font-medium border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
            >
              {teachers.map((t) => {
                const courseLabel =
                  t.defaultRole === 'tutor' && t.tutorCourseId
                    ? ` · ${COURSES.find((c) => c.id === t.tutorCourseId)?.label ?? t.tutorCourseId}`
                    : '';
                return (
                  <option key={t.id} value={t.id}>
                    {t.apellidosNombres} ({getRoleDisplayName(t.defaultRole)}
                    {courseLabel})
                  </option>
                );
              })}
            </select>
          </div>

          {/* Automatic Role & Permission Summary */}
          <div className="rounded-lg border border-[#133A7C]/25 bg-[#133A7C]/5 p-4 space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-[#133A7C] shrink-0" />
                <span className="text-sm font-bold text-slate-900">
                  {getRoleDisplayName(selectedRole)}
                </span>
              </div>
              <span
                className={`text-xs font-semibold ${
                  allowsConsolidado ? 'text-[#4D7C0F]' : 'text-slate-600'
                }`}
              >
                {allowsConsolidado ? 'Acceso a Consolidado' : 'Solo Calificación'}
              </span>
            </div>

            <div className="text-xs text-slate-600 space-y-1">
              <div>
                Integrante:{' '}
                <strong className="text-slate-900">
                  {selectedTeacher?.apellidosNombres ?? 'Usuario Institucional'}
                </strong>
              </div>
              {selectedRole === 'tutor' && assignedCourse && (
                <div>
                  Curso asignado:{' '}
                  <strong className="text-slate-900">
                    {assignedCourse.fullName} · Paralelo {assignedCourse.paralelo}
                  </strong>
                </div>
              )}
              <p className="text-slate-500 pt-0.5">
                {ROLE_OPTIONS.find((r) => r.role === selectedRole)?.description}
              </p>
            </div>
          </div>

          {/* Optional Manual Override (collapsed by default to avoid extra clicks) */}
          <div className="border border-slate-200 rounded-lg overflow-hidden">
            <button
              type="button"
              onClick={() => setShowManualOverride((prev) => !prev)}
              className="w-full px-4 py-2.5 text-xs font-medium text-slate-600 hover:bg-slate-50 flex items-center justify-between transition-colors"
            >
              <span>Ajustar rol o curso manualmente (opcional)</span>
              {showManualOverride ? (
                <ChevronUp className="w-4 h-4 text-slate-400" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {showManualOverride && (
              <div className="p-4 pt-2 border-t border-slate-200 space-y-3 bg-slate-50/50">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {ROLE_OPTIONS.map((opt) => {
                    const active = selectedRole === opt.role;
                    return (
                      <button
                        key={opt.role}
                        type="button"
                        onClick={() => handleRolePick(opt.role)}
                        className={`text-left p-2.5 rounded-lg border transition-colors ${
                          active
                            ? 'border-[#133A7C] bg-white ring-1 ring-[#133A7C]'
                            : 'border-slate-200 hover:border-slate-300 bg-white'
                        }`}
                      >
                        <div className="font-semibold text-xs text-slate-900">
                          {opt.title}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {canAccessConsolidado(opt.role)
                            ? 'Con Consolidado'
                            : 'Solo Calificación'}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedRole === 'tutor' && (
                  <div>
                    <label
                      htmlFor="session-course"
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Curso asignado como Tutor
                    </label>
                    <select
                      id="session-course"
                      value={selectedCourseId}
                      onChange={(e) => setSelectedCourseId(e.target.value as CourseId)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
                    >
                      {COURSES.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label} · Paralelo {c.paralelo}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="px-5 py-2 text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors"
            >
              Ingresar con este perfil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
