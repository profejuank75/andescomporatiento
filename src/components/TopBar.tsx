import React from 'react';
import { Lock, UserCheck } from 'lucide-react';
import { ActiveSession, AppTab } from '../types';
import { canAccessConsolidado, getRoleDisplayName } from '../utils/evaluation';

interface TopBarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  session: ActiveSession;
  onOpenRoleModal: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'datos', label: 'Datos' },
  { id: 'nomina', label: 'Nómina' },
  { id: 'calificacion', label: 'Calificación' },
  { id: 'consolidado', label: 'Consolidado' },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  session,
  onOpenRoleModal,
}) => {
  const hasConsolidadoAccess =
    Boolean(session.cedula.trim() || session.isSuperAdmin) &&
    canAccessConsolidado(session.role);

  return (
    <>
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => onSelectTab('datos')}
            className="flex items-center gap-2 font-display text-lg sm:text-xl font-bold tracking-tight text-[#133A7C] whitespace-nowrap shrink-0 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A7C]/40 rounded"
          >
            <img
              src="/assets/aistudio/image_fa9bf052.png"
              alt="Andes College"
              className="h-8 w-8 object-contain rounded-full shadow-sm"
            />
            <span>Andes College</span>
          </button>

          {/* Zone 2: Clean single-line navigation links */}
          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-7"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.id;
              const isRestricted = item.id === 'consolidado' && !hasConsolidadoAccess;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`relative py-5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A7C]/40 ${
                    isActive
                      ? 'text-[#133A7C] font-semibold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <span>{item.label}</span>
                  {isRestricted && (
                    <Lock className="w-3.5 h-3.5 text-slate-400" aria-label="Acceso por rol" />
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#133A7C]"
                    />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Role/Session Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onOpenRoleModal}
              className="px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#133A7C]/40"
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span className="truncate max-w-[140px] sm:max-w-[200px]">
                {session.isSuperAdmin
                  ? 'Superadministrador'
                  : session.cedula.trim()
                  ? getRoleDisplayName(session.role)
                  : 'Identificarme'}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile / Small Tablet Bottom Dock (< 15% height) */}
      <nav
        aria-label="Navegación móvil"
        className="no-print md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white border-t border-slate-200 px-2 py-1.5 flex items-center justify-around"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          const isRestricted = item.id === 'consolidado' && !hasConsolidadoAccess;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`flex-1 py-2 px-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 flex items-center justify-center gap-1 transition-colors min-h-[44px] ${
                isActive
                  ? 'bg-[#133A7C]/8 text-[#133A7C] font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <span>{item.label}</span>
              {isRestricted && <Lock className="w-3 h-3 text-slate-400" />}
            </button>
          );
        })}
      </nav>
    </>
  );
};
