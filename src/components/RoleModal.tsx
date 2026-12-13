import React, { useState } from 'react';
import { ShieldCheck, X } from 'lucide-react';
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
    description: 'Ingresa nómina y registra calificaciones de comportamiento por asignatura. No accede al consolidado.',
  },
  {
    role: 'tutor',
    title: 'Docente Tutor',
    description: 'Accede a las calificaciones y al consolidado general de su curso tutorado.',
  },
  {
    role: 'coordinador',
    title: 'Coordinador Académico',
    description: 'Acceso completo a todos los cursos, asignaturas y consolidado institucional.',
  },
  {
    role: 'secretaria',
    title: 'Secretaría',
    description: 'Gestión de nómina estudiantil, cédulas y consulta del consolidado por fecha.',
  },
  {
    role: 'rectorado',
    title: 'Rectorado',
    description: 'Supervisión institucional completa del consolidado y reportes de comportamiento.',
  },
];

export const RoleModal: React.FC<RoleModalProps> = ({
  isOpen,
  onClose,
  session,
  teachers,
  onSwitchSession,
}) => {
  const [selectedRole, setSelectedRole] = useState<UserRole>(session.role);
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>(() => {
    const match = teachers.find((t) => t.apellidosNombres === session.userName);
    return match?.id ?? teachers[0]?.id ?? '';
  });
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>(
    session.tutorCourseId ?? '10mo-egb'
  );

  if (!isOpen) return null;

  const handleRolePick = (role: UserRole) => {
    setSelectedRole(role);
    const matchingTeacher = teachers.find((t) => t.defaultRole === role);
    if (matchingTeacher) {
      setSelectedTeacherId(matchingTeacher.id);
      if (matchingTeacher.tutorCourseId) {
        setSelectedCourseId(matchingTeacher.tutorCourseId);
      }
    }
  };

  const handleApply = (e: React.FormEvent) => {
    e.preventDefault();
    const teacher = teachers.find((t) => t.id === selectedTeacherId) ?? teachers[0];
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

        <form onSubmit={handleApply} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="text-sm text-slate-600">
            Sesión actual:{' '}
            <span className="font-semibold text-slate-900">
              {getRoleDisplayName(session.role)}
            </span>{' '}
            · <span>{session.userName}</span>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-semibold text-slate-700">
              Seleccionar rol institucional
            </label>
            <div className="grid grid-cols-1 gap-2">
              {ROLE_OPTIONS.map((opt) => {
                const active = selectedRole === opt.role;
                const allowsConsolidado = canAccessConsolidado(opt.role);
                return (
                  <button
                    key={opt.role}
                    type="button"
                    onClick={() => handleRolePick(opt.role)}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors ${
                      active
                        ? 'border-[#133A7C] bg-[#133A7C]/5'
                        : 'border-slate-200 hover:border-slate-300 bg-white'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-sm text-slate-900">
                        {opt.title}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          allowsConsolidado ? 'text-[#4D7C0F]' : 'text-slate-500'
                        }`}
                      >
                        {allowsConsolidado
                          ? 'Acceso a Consolidado'
                          : 'Solo Calificación'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                      {opt.description}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="session-teacher"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Integrante de la institución
              </label>
              <select
                id="session-teacher"
                value={selectedTeacherId}
                onChange={(e) => setSelectedTeacherId(e.target.value)}
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
              >
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.apellidosNombres}
                  </option>
                ))}
              </select>
            </div>

            {selectedRole === 'tutor' && (
              <div>
                <label
                  htmlFor="session-course"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Curso asignado como Tutor
                </label>
                <select
                  id="session-course"
                  value={selectedCourseId}
                  onChange={(e) => setSelectedCourseId(e.target.value as CourseId)}
                  className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#133A7C]/30 focus:border-[#133A7C]"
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
              className="px-4 py-2 text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors"
            >
              Aplicar perfil
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
