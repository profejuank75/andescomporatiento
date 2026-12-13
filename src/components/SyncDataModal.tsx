import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2, RefreshCw, X } from 'lucide-react';
import {
  getWorkspaceAccessToken,
  signInWithGoogleWorkspace,
} from '../services/googleAuth';
import {
  autoSyncToInstitutionalSheet,
  buildSheetsPayload,
  loadFromGoogleSheets,
} from '../services/googleSheets';
import { EvaluationSheet, LinkedSpreadsheet, Student, Teacher } from '../types';

interface SyncDataModalProps {
  isOpen: boolean;
  onClose: () => void;
  googleUser: User | null;
  hasToken: boolean;
  linkedSheet: LinkedSpreadsheet | null;
  students: Student[];
  teachers: Teacher[];
  sheets: EvaluationSheet[];
  onSetLinkedSheet: (sheet: LinkedSpreadsheet) => void;
  onImportFromSheets: (students: Student[] | null, sheets: EvaluationSheet[] | null) => void;
  onAuthChange: (user: User | null, token: string | null) => void;
  onSyncComplete: (message: string) => void;
}

export const SyncDataModal: React.FC<SyncDataModalProps> = ({
  isOpen,
  onClose,
  googleUser,
  hasToken,
  linkedSheet,
  students,
  teachers,
  sheets,
  onSetLinkedSheet,
  onImportFromSheets,
  onAuthChange,
  onSyncComplete,
}) => {
  const [isBusy, setIsBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const preview = buildSheetsPayload(students, teachers, sheets);

  const handleSignIn = async () => {
    try {
      setIsBusy(true);
      setErrorMsg(null);
      const res = await signInWithGoogleWorkspace();
      onAuthChange(res.user, res.accessToken);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'No se pudo autorizar el acceso. Intenta nuevamente.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmSync = async () => {
    const token = getWorkspaceAccessToken();
    if (!token) {
      setErrorMsg('Autoriza tu sesión para completar la sincronización.');
      return;
    }

    try {
      setIsBusy(true);
      setErrorMsg(null);
      const result = await autoSyncToInstitutionalSheet(
        token,
        linkedSheet,
        students,
        teachers,
        sheets
      );
      onSetLinkedSheet(result.linkedSheet);
      onSyncComplete('Datos sincronizados');
      onClose();
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('insufficient authentication scopes')) {
        setErrorMsg(
          'Falta marcar la casilla de permiso al iniciar sesión. Haz clic en "Volver a autorizar" y marca la casilla solicitada.'
        );
        onAuthChange(googleUser, null);
      } else {
        setErrorMsg(msg || 'No se pudo completar la sincronización de datos.');
      }
    } finally {
      setIsBusy(false);
    }
  };

  const handleRestoreBackup = async () => {
    const token = getWorkspaceAccessToken();
    if (!token || !linkedSheet) return;
    try {
      setIsBusy(true);
      setErrorMsg(null);
      const loaded = await loadFromGoogleSheets(token, linkedSheet.id);
      onImportFromSheets(loaded.students, loaded.sheets);
      onSyncComplete('Datos consultados y actualizados');
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'No se pudieron consultar los datos.'
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-[2px] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sync-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl w-full max-w-md overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 id="sync-modal-title" className="font-display text-base font-bold text-slate-900">
            Sincronizar datos
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}

          {!hasToken || !googleUser ? (
            <div className="space-y-4 text-center">
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                Autoriza con la cuenta institucional de coordinación/tutoría para sincronizar el respaldo de todos los docentes.
              </p>
              <div className="flex justify-center">
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleSignIn}
                  className="inline-flex items-center gap-3 px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg shadow-xs text-sm font-medium text-slate-800 transition-colors disabled:opacity-60"
                >
                  <svg
                    version="1.1"
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 48 48"
                    className="w-5 h-5 block shrink-0"
                  >
                    <path
                      fill="#EA4335"
                      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                    />
                    <path
                      fill="#4285F4"
                      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                    />
                    <path
                      fill="#34A853"
                      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                    />
                  </svg>
                  <span>{isBusy ? 'Autorizando...' : 'Sign in with Google'}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2 text-xs sm:text-sm text-slate-600">
                <p>
                  Se actualizará automáticamente el archivo institucional con la información actual:
                </p>
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1 font-mono text-xs text-slate-700">
                  <div>· Estudiantes en nómina: {preview.nominaRows.length - 1}</div>
                  <div>· Docentes y carga horaria: {preview.cargaRows.length - 1}</div>
                  <div>· Registros de comportamiento: {preview.califRows.length - 1}</div>
                  <div>· Resúmenes consolidados: {preview.consolidadoRows.length - 1}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200">
                {linkedSheet ? (
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleRestoreBackup}
                    className="text-xs font-medium text-slate-600 hover:text-[#133A7C] underline"
                  >
                    Cargar último respaldo
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={onClose}
                    className="px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleConfirmSync}
                    className="px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#133A7C] hover:bg-[#0C2552] rounded-lg inline-flex items-center gap-1.5 disabled:opacity-60"
                  >
                    {isBusy ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    <span>{isBusy ? 'Sincronizando...' : 'Sincronizar datos'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
