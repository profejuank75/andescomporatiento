import React from 'react';
import { Printer, X } from 'lucide-react';

interface PrintPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}

export const PrintPreviewModal: React.FC<PrintPreviewModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-[2px] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-labelledby="print-preview-title"
    >
      {/* Top Preview Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between gap-4 shrink-0">
        <div className="min-w-0">
          <h2
            id="print-preview-title"
            className="font-display text-sm sm:text-base font-bold text-slate-900 truncate"
          >
            Vista previa de impresión · {title}
          </h2>
          <p className="text-xs text-slate-500">
            Formato oficial A4 listo para imprimir o guardar como PDF.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg transition-colors flex items-center gap-1.5"
          >
            <Printer className="w-4 h-4" />
            <span>Imprimir / Guardar PDF</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar vista previa"
            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Scrollable A4 Paper Preview */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-8 flex justify-center items-start">
        <div className="bg-white shadow-xl border border-slate-300 w-full max-w-[840px] p-5 sm:p-7 rounded-sm">
          {children}
        </div>
      </div>
    </div>
  );
};
