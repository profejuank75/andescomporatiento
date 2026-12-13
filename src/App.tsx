import React, { useCallback, useEffect, useState } from 'react';
import { User } from 'firebase/auth';
import { CheckCircle2 } from 'lucide-react';
import {
  INITIAL_SHEETS,
  INITIAL_STUDENTS,
  INITIAL_TEACHERS,
} from './data/seedData';
import {
  ActiveSession,
  AppTab,
  CourseId,
  EvaluationSheet,
  LinkedSpreadsheet,
  Student,
  Trimester,
} from './types';
import {
  getAppsScriptUrl,
  loadStateFromAppsScript,
  mergeEvaluationSheets,
  syncStateToAppsScript,
} from './services/appsScriptSync';
import { getWorkspaceAccessToken, initGoogleAuth } from './services/googleAuth';
import { autoSyncToInstitutionalSheet } from './services/googleSheets';
import { TopBar } from './components/TopBar';
import { DatosView } from './components/DatosView';
import { NominaView } from './components/NominaView';
import { CalificacionView } from './components/CalificacionView';
import { ConsolidadoView } from './components/ConsolidadoView';
import { RoleModal } from './components/RoleModal';
import { SyncDataModal } from './components/SyncDataModal';

const STORAGE_KEYS = {
  students: 'andes_comportamiento_students_v3',
  sheets: 'andes_comportamiento_sheets_v4',
  session: 'andes_comportamiento_session_v2',
  linkedSheet: 'andes_comportamiento_linked_sheet_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('datos');

  const [students, setStudents] = useState<Student[]>(() =>
    loadFromStorage<Student[]>(STORAGE_KEYS.students, INITIAL_STUDENTS)
  );
  const [sheets, setSheets] = useState<EvaluationSheet[]>(() =>
    loadFromStorage<EvaluationSheet[]>(STORAGE_KEYS.sheets, INITIAL_SHEETS)
  );
  const [session, setSession] = useState<ActiveSession>(() =>
    loadFromStorage<ActiveSession>(STORAGE_KEYS.session, {
      role: 'docente',
      userName: 'Docente Andes College',
      cedula: '',
    })
  );
  const [linkedSheet, setLinkedSheet] = useState<LinkedSpreadsheet | null>(() =>
    loadFromStorage<LinkedSpreadsheet | null>(STORAGE_KEYS.linkedSheet, null)
  );

  // Auth state kept silently in memory for institutional sync
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [hasGoogleToken, setHasGoogleToken] = useState(false);

  // Shared context across Calificación & Consolidado
  const [selectedSchoolYear, setSelectedSchoolYear] = useState<string>('2026 - 2027');
  const [selectedTrimester, setSelectedTrimester] =
    useState<Trimester>('Primer Trimestre');
  const [selectedDate, setSelectedDate] = useState<string>('2026-12-13');
  const [selectedCourseId, setSelectedCourseId] = useState<CourseId>('10mo-egb');

  const [isRoleModalOpen, setIsRoleModalOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [syncNotice, setSyncNotice] = useState<string | null>(null);

  // Load central state from Google Apps Script (static hosting) or Express server on mount
  useEffect(() => {
    const scriptUrl = getAppsScriptUrl();
    if (scriptUrl) {
      loadStateFromAppsScript(scriptUrl)
        .then((data) => {
          if (Array.isArray(data.students) && data.students.length > 0) {
            setStudents(data.students);
          }
          if (Array.isArray(data.sheets) && data.sheets.length > 0) {
            setSheets((prev) => mergeEvaluationSheets(prev, data.sheets));
          }
          if (data.spreadsheetUrl) {
            setLinkedSheet({
              id: 'apps-script',
              name: data.spreadsheetName || 'Andes College - Google Sheets',
              url: data.spreadsheetUrl,
              lastSyncedAt: data.updatedAt,
            });
          }
        })
        .catch(() => {
          // keep local/seed state silently
        });
      return;
    }

    fetch('/api/state')
      .then((res) => {
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.includes('application/json')) return null;
        return res.json();
      })
      .then((data) => {
        if (!data) return;
        if (Array.isArray(data.students) && data.students.length > 0) {
          setStudents(data.students as Student[]);
        }
        if (Array.isArray(data.sheets) && data.sheets.length > 0) {
          setSheets(data.sheets as EvaluationSheet[]);
        }
        if (data.linkedSpreadsheet) {
          setLinkedSheet(data.linkedSpreadsheet as LinkedSpreadsheet);
        }
      })
      .catch(() => {
        // fallback silently to local storage
      });
  }, []);

  useEffect(() => {
    const unsubscribe = initGoogleAuth(
      (user, token) => {
        setGoogleUser(user);
        setHasGoogleToken(Boolean(token));
      },
      () => {
        setGoogleUser(null);
        setHasGoogleToken(false);
      }
    );
    return () => unsubscribe();
  }, []);

  const pushStateToServer = useCallback(
    async (
      nextStudents: Student[],
      nextSheets: EvaluationSheet[],
      nextLinkedSheet: LinkedSpreadsheet | null
    ) => {
      try {
        await fetch('/api/state', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            students: nextStudents,
            sheets: nextSheets,
            linkedSpreadsheet: nextLinkedSheet,
          }),
        });
      } catch {
        // silent fallback
      }
    },
    []
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.students, JSON.stringify(students));
    } catch {
      // ignore storage quota errors
    }
  }, [students]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.sheets, JSON.stringify(sheets));
    } catch {
      // ignore storage quota errors
    }
  }, [sheets]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(session));
    } catch {
      // ignore storage quota errors
    }
  }, [session]);

  useEffect(() => {
    try {
      if (linkedSheet) {
        window.localStorage.setItem(STORAGE_KEYS.linkedSheet, JSON.stringify(linkedSheet));
      } else {
        window.localStorage.removeItem(STORAGE_KEYS.linkedSheet);
      }
    } catch {
      // ignore
    }
  }, [linkedSheet]);

  const showNotice = (msg: string) => {
    setSyncNotice(msg);
    window.setTimeout(() => {
      setSyncNotice((curr) => (curr === msg ? null : curr));
    }, 4000);
  };

  const trySilentRemoteSync = useCallback(
    async (nextStudents: Student[], nextSheets: EvaluationSheet[]) => {
      const scriptUrl = getAppsScriptUrl();
      if (scriptUrl) {
        try {
          const result = await syncStateToAppsScript(
            scriptUrl,
            nextStudents,
            INITIAL_TEACHERS,
            nextSheets
          );
          setSheets(result.mergedSheets);
          if (result.spreadsheetUrl) {
            const nextLinked: LinkedSpreadsheet = {
              id: 'apps-script',
              name: result.spreadsheetName || 'Andes College - Google Sheets',
              url: result.spreadsheetUrl,
              lastSyncedAt: result.updatedAt,
            };
            setLinkedSheet(nextLinked);
            await pushStateToServer(nextStudents, result.mergedSheets, nextLinked);
          }
          return;
        } catch {
          // fallback to OAuth or central store if configured
        }
      }

      const token = getWorkspaceAccessToken();
      if (!token) return;
      try {
        const result = await autoSyncToInstitutionalSheet(
          token,
          linkedSheet && linkedSheet.id !== 'apps-script' ? linkedSheet : null,
          nextStudents,
          INITIAL_TEACHERS,
          nextSheets
        );
        setLinkedSheet(result.linkedSheet);
        await pushStateToServer(nextStudents, nextSheets, result.linkedSheet);
      } catch {
        // silent fallback: data is already safely saved
      }
    },
    [linkedSheet, pushStateToServer]
  );

  const handleAddStudent = (newStudent: Omit<Student, 'id'>) => {
    const id = `est-${Date.now()}`;
    const next = [...students, { ...newStudent, id }];
    setStudents(next);
    pushStateToServer(next, sheets, linkedSheet);
    void trySilentRemoteSync(next, sheets);
  };

  const handleUpdateStudent = (updated: Student) => {
    const next = students.map((s) => (s.id === updated.id ? updated : s));
    setStudents(next);
    pushStateToServer(next, sheets, linkedSheet);
    void trySilentRemoteSync(next, sheets);
  };

  const handleDeleteStudent = (id: string) => {
    const next = students.filter((s) => s.id !== id);
    setStudents(next);
    pushStateToServer(next, sheets, linkedSheet);
    void trySilentRemoteSync(next, sheets);
  };

  const handleSaveSheet = (sheet: EvaluationSheet) => {
    const exists = sheets.some((s) => s.id === sheet.id);
    const next = exists
      ? sheets.map((s) => (s.id === sheet.id ? sheet : s))
      : [...sheets, sheet];
    setSheets(next);
    pushStateToServer(students, next, linkedSheet);
    void trySilentRemoteSync(students, next);
  };

  const handleSwitchSession = (next: ActiveSession) => {
    setSession(next);
    if (next.role === 'tutor' && next.tutorCourseId) {
      setSelectedCourseId(next.tutorCourseId);
    }
  };

  // Calificación sync never shows Google Sign-In popup; always saves silently to central store
  // / Google Apps Script (and pushes via OAuth if Juan's session is active).
  const handleCalificacionSyncClick = async (pendingSheet?: EvaluationSheet) => {
    let nextSheets = sheets;
    if (pendingSheet) {
      const exists = sheets.some((s) => s.id === pendingSheet.id);
      nextSheets = exists
        ? sheets.map((s) => (s.id === pendingSheet.id ? pendingSheet : s))
        : [...sheets, pendingSheet];
      setSheets(nextSheets);
    }
    await pushStateToServer(students, nextSheets, linkedSheet);
    await trySilentRemoteSync(students, nextSheets);
    showNotice('Datos sincronizados');
  };

  // Consolidado sync (Tutor/Rectorado/Secretaría/Coordinador) opens institutional Google Sheets sync.
  const handleConsolidadoSyncClick = async () => {
    await pushStateToServer(students, sheets, linkedSheet);
    if (session.role === 'docente') {
      showNotice('Datos sincronizados');
      return;
    }
    setIsSyncModalOpen(true);
  };

  const handleImportFromSheets = (
    importedStudents: Student[] | null,
    importedSheets: EvaluationSheet[] | null
  ) => {
    const nextStudents =
      importedStudents && importedStudents.length > 0 ? importedStudents : students;
    const nextSheets =
      importedSheets && importedSheets.length > 0 ? importedSheets : sheets;
    setStudents(nextStudents);
    setSheets(nextSheets);
    pushStateToServer(nextStudents, nextSheets, linkedSheet);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#0F172A]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        session={session}
        onOpenRoleModal={() => setIsRoleModalOpen(true)}
      />

      {syncNotice && (
        <div className="no-print fixed bottom-20 md:bottom-6 right-4 sm:right-6 z-40 bg-white border border-[#5B8C15]/40 text-[#3F6212] px-4 py-2.5 rounded-lg shadow-sm text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{syncNotice}</span>
        </div>
      )}

      <main className="flex-1 max-w-[1360px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'datos' && <DatosView />}

        {activeTab === 'nomina' && (
          <NominaView
            students={students}
            teachers={INITIAL_TEACHERS}
            onAddStudent={handleAddStudent}
            onUpdateStudent={handleUpdateStudent}
            onDeleteStudent={handleDeleteStudent}
          />
        )}

        {activeTab === 'calificacion' && (
          <CalificacionView
            students={students}
            teachers={INITIAL_TEACHERS}
            sheets={sheets}
            session={session}
            selectedSchoolYear={selectedSchoolYear}
            selectedTrimester={selectedTrimester}
            selectedDate={selectedDate}
            selectedCourseId={selectedCourseId}
            onChangeSchoolYear={setSelectedSchoolYear}
            onChangeTrimester={setSelectedTrimester}
            onChangeDate={setSelectedDate}
            onChangeCourseId={setSelectedCourseId}
            onSaveSheet={handleSaveSheet}
            onSyncData={handleCalificacionSyncClick}
          />
        )}

        {activeTab === 'consolidado' && (
          <ConsolidadoView
            students={students}
            teachers={INITIAL_TEACHERS}
            sheets={sheets}
            session={session}
            selectedSchoolYear={selectedSchoolYear}
            selectedTrimester={selectedTrimester}
            selectedDate={selectedDate}
            selectedCourseId={selectedCourseId}
            onChangeSchoolYear={setSelectedSchoolYear}
            onChangeTrimester={setSelectedTrimester}
            onChangeDate={setSelectedDate}
            onChangeCourseId={setSelectedCourseId}
            onOpenRoleModal={() => setIsRoleModalOpen(true)}
            onSyncData={handleConsolidadoSyncClick}
          />
        )}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white mb-14 md:mb-0">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>
            Unidad Educativa Andes College · Evaluación del Comportamiento (Acuerdo MINEDEC-00082-A-2026)
          </span>
          <span>Sincronización institucional automática</span>
        </div>
      </footer>

      <RoleModal
        isOpen={isRoleModalOpen}
        onClose={() => setIsRoleModalOpen(false)}
        session={session}
        teachers={INITIAL_TEACHERS}
        onSwitchSession={handleSwitchSession}
      />

      <SyncDataModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        googleUser={googleUser}
        hasToken={hasGoogleToken}
        linkedSheet={linkedSheet}
        students={students}
        teachers={INITIAL_TEACHERS}
        sheets={sheets}
        onSetLinkedSheet={(next) => {
          setLinkedSheet(next);
          pushStateToServer(students, sheets, next);
        }}
        onImportFromSheets={handleImportFromSheets}
        onAuthChange={(user, token) => {
          setGoogleUser(user);
          setHasGoogleToken(Boolean(token));
        }}
        onSyncComplete={showNotice}
      />
    </div>
  );
}
