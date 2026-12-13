import { EvaluationSheet, Student, Teacher } from '../types';
import { sheetHasAnyScores } from '../utils/evaluation';
import { buildSheetsPayload } from './googleSheets';

const LOCAL_URL_KEY = 'andes_apps_script_url_v1';

// Connected institutional Google Apps Script Web App URL (24/7 free Google Sheets sync)
const HARDCODED_APPS_SCRIPT_URL =
  'https://script.google.com/macros/s/AKfycbxt2NdkgUScO3jnrv7_HKuYwZeX-gHF7Y_zVjXlqDPYJp4eBQEcws5GwyymbiO8dk9VkA/exec';

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/[a-zA-Z0-9_-]+\/exec$/.test(trimmed);
}

export function getAppsScriptUrl(): string {
  const envUrl =
    typeof import.meta !== 'undefined' && import.meta.env?.VITE_APPS_SCRIPT_URL
      ? String(import.meta.env.VITE_APPS_SCRIPT_URL).trim()
      : '';
  if (envUrl) return envUrl;
  if (HARDCODED_APPS_SCRIPT_URL.trim()) return HARDCODED_APPS_SCRIPT_URL.trim();
  try {
    return window.localStorage.getItem(LOCAL_URL_KEY)?.trim() || '';
  } catch {
    return '';
  }
}

export function setSavedAppsScriptUrl(url: string): void {
  try {
    const trimmed = url.trim();
    if (trimmed) {
      window.localStorage.setItem(LOCAL_URL_KEY, trimmed);
    } else {
      window.localStorage.removeItem(LOCAL_URL_KEY);
    }
  } catch {
    // ignore storage errors
  }
}

export interface AppsScriptRemoteState {
  ok: boolean;
  students: Student[] | null;
  sheets: EvaluationSheet[] | null;
  spreadsheetUrl?: string;
  spreadsheetName?: string;
  updatedAt?: string;
}

export function mergeEvaluationSheets(
  localSheets: EvaluationSheet[],
  remoteSheets: EvaluationSheet[] | null | undefined
): EvaluationSheet[] {
  if (!remoteSheets || remoteSheets.length === 0) return localSheets;
  const byId = new Map<string, EvaluationSheet>();

  for (const s of remoteSheets) {
    if (!sheetHasAnyScores(s)) continue;
    byId.set(s.id, s);
  }
  for (const s of localSheets) {
    if (!sheetHasAnyScores(s)) continue;
    const existing = byId.get(s.id);
    if (!existing) {
      byId.set(s.id, s);
    } else {
      const localTime = Date.parse(s.updatedAt || '') || 0;
      const remoteTime = Date.parse(existing.updatedAt || '') || 0;
      if (localTime >= remoteTime) {
        byId.set(s.id, s);
      }
    }
  }

  return Array.from(byId.values());
}

export async function pingAppsScript(url: string): Promise<{
  ok: boolean;
  spreadsheetName?: string;
  spreadsheetUrl?: string;
}> {
  const cleanUrl = url.trim();
  const sep = cleanUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${cleanUrl}${sep}action=ping`, { method: 'GET' });
  const text = await res.text();
  try {
    const data = JSON.parse(text) as {
      ok?: boolean;
      error?: string;
      spreadsheetName?: string;
      spreadsheetUrl?: string;
    };
    if (!res.ok || data.ok === false) {
      throw new Error(data.error || 'El enlace de Apps Script respondió con un error.');
    }
    return {
      ok: true,
      spreadsheetName: data.spreadsheetName,
      spreadsheetUrl: data.spreadsheetUrl,
    };
  } catch (err) {
    if (err instanceof Error && !err.message.includes('JSON')) throw err;
    throw new Error(
      'No se recibió una respuesta válida. Verifica que el acceso en Apps Script esté en "Cualquier usuario".'
    );
  }
}

export async function loadStateFromAppsScript(
  url: string
): Promise<AppsScriptRemoteState> {
  const cleanUrl = url.trim();
  const sep = cleanUrl.includes('?') ? '&' : '?';
  const res = await fetch(`${cleanUrl}${sep}action=load`, { method: 'GET' });
  if (!res.ok) {
    throw new Error('No se pudo leer la información desde Google Sheets.');
  }
  const data = (await res.json()) as AppsScriptRemoteState & { error?: string };
  if (data.ok === false) {
    throw new Error(data.error || 'Error al cargar datos desde Apps Script.');
  }
  return data;
}

export async function syncStateToAppsScript(
  url: string,
  students: Student[],
  teachers: Teacher[],
  localSheets: EvaluationSheet[]
): Promise<{
  ok: boolean;
  mergedSheets: EvaluationSheet[];
  spreadsheetUrl?: string;
  spreadsheetName?: string;
  updatedAt: string;
}> {
  const cleanUrl = url.trim();

  // Fetch remote sheets first so concurrent teachers never overwrite another subject
  let mergedSheets = localSheets;
  try {
    const remote = await loadStateFromAppsScript(cleanUrl);
    if (Array.isArray(remote.sheets) && remote.sheets.length > 0) {
      mergedSheets = mergeEvaluationSheets(localSheets, remote.sheets);
    }
  } catch {
    // Proceed with local sheets if remote is empty or first sync
  }

  const { nominaRows, cargaRows, califRows, consolidadoRows } = buildSheetsPayload(
    students,
    teachers,
    mergedSheets
  );

  const updatedAt = new Date().toISOString();

  // Send as text/plain to avoid CORS preflight failures against Google Apps Script
  const res = await fetch(cleanUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({
      action: 'sync',
      students,
      sheets: mergedSheets,
      nominaRows,
      cargaRows,
      califRows,
      consolidadoRows,
      updatedAt,
    }),
  });

  const text = await res.text();
  let parsed: {
    ok?: boolean;
    error?: string;
    spreadsheetUrl?: string;
    spreadsheetName?: string;
    updatedAt?: string;
  } = {};

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      'Respuesta inesperada de Apps Script. Verifica que esté implementado como Aplicación web con acceso "Cualquier usuario".'
    );
  }

  if (!res.ok || parsed.ok === false) {
    throw new Error(parsed.error || 'No se pudo guardar en Google Sheets.');
  }

  return {
    ok: true,
    mergedSheets,
    spreadsheetUrl: parsed.spreadsheetUrl,
    spreadsheetName: parsed.spreadsheetName,
    updatedAt: parsed.updatedAt || updatedAt,
  };
}

export const GOOGLE_APPS_SCRIPT_CODE = `// ============================================================================
// ANDES COLLEGE · CONEXIÓN GRATUITA 24/7 CON GOOGLE SHEETS (SIN LOGIN DOCENTE)
// Pegar este código en: Tu Hoja de Google -> Extensiones -> Apps Script
// Implementar -> Nueva implementación -> Aplicación web:
//   - Ejecutar como: Yo (juanmontenegrolayedra@gmail.com)
//   - Quién tiene acceso: Cualquier usuario
// ============================================================================

var STATE_SHEET_NAME = '_Sistema_Estado';
var CHUNK_SIZE = 40000;

function getTargetSpreadsheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (ss) return ss;

  var props = PropertiesService.getScriptProperties();
  var savedId = props.getProperty('ANDES_SPREADSHEET_ID');
  if (savedId) {
    try {
      return SpreadsheetApp.openById(savedId);
    } catch (err) {}
  }

  ss = SpreadsheetApp.create('Andes College - Comportamiento 2026-2027');
  props.setProperty('ANDES_SPREADSHEET_ID', ss.getId());
  return ss;
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function readState_(ss) {
  var sheet = ss.getSheetByName(STATE_SHEET_NAME);
  if (!sheet) return { students: null, sheets: null, updatedAt: null };
  var lastRow = sheet.getLastRow();
  if (lastRow < 1) return { students: null, sheets: null, updatedAt: null };
  var values = sheet.getRange(1, 1, lastRow, 1).getValues();
  var raw = values.map(function (r) { return r[0] || ''; }).join('');
  if (!raw) return { students: null, sheets: null, updatedAt: null };
  try {
    return JSON.parse(raw);
  } catch (e) {
    return { students: null, sheets: null, updatedAt: null };
  }
}

function writeState_(ss, stateObj) {
  var sheet = ss.getSheetByName(STATE_SHEET_NAME);
  if (!sheet) {
    sheet = ss.insertSheet(STATE_SHEET_NAME);
    sheet.hideSheet();
  }
  sheet.clearContents();
  var raw = JSON.stringify(stateObj);
  var rows = [];
  for (var i = 0; i < raw.length; i += CHUNK_SIZE) {
    rows.push([raw.substring(i, i + CHUNK_SIZE)]);
  }
  if (rows.length > 0) {
    sheet.getRange(1, 1, rows.length, 1).setValues(rows);
  }
}

function writeTableSheet_(ss, name, rows) {
  if (!rows || !rows.length) return;
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
  }
  sheet.clearContents();
  var colCount = rows[0].length;
  sheet.getRange(1, 1, rows.length, colCount).setValues(rows);
  sheet.getRange(1, 1, 1, colCount)
    .setFontWeight('bold')
    .setBackground('#133A7C')
    .setFontColor('#FFFFFF');
  sheet.setFrozenRows(1);
}

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) ? e.parameter.action : 'load';
    var ss = getTargetSpreadsheet_();
    if (action === 'ping') {
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        spreadsheetUrl: ss.getUrl()
      });
    }
    var state = readState_(ss);
    return jsonResponse_({
      ok: true,
      students: state.students || null,
      sheets: state.sheets || null,
      updatedAt: state.updatedAt || null,
      spreadsheetName: ss.getName(),
      spreadsheetUrl: ss.getUrl()
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    var payload = JSON.parse(e.postData.contents);
    var ss = getTargetSpreadsheet_();

    var prevState = readState_(ss);
    var mergedSheetsMap = {};
    if (prevState.sheets && prevState.sheets.length) {
      prevState.sheets.forEach(function (s) {
        mergedSheetsMap[s.id] = s;
      });
    }
    if (payload.sheets && payload.sheets.length) {
      payload.sheets.forEach(function (s) {
        var existing = mergedSheetsMap[s.id];
        if (!existing || String(s.updatedAt || '') >= String(existing.updatedAt || '')) {
          mergedSheetsMap[s.id] = s;
        }
      });
    }
    var mergedSheets = Object.keys(mergedSheetsMap).map(function (k) {
      return mergedSheetsMap[k];
    });

    var updatedAt = payload.updatedAt || new Date().toISOString();
    writeState_(ss, {
      students: payload.students || prevState.students || [],
      sheets: mergedSheets,
      updatedAt: updatedAt
    });

    writeTableSheet_(ss, 'Nomina_Estudiantes', payload.nominaRows);
    writeTableSheet_(ss, 'Carga_Horaria_Docentes', payload.cargaRows);
    writeTableSheet_(ss, 'Calificaciones', payload.califRows);
    writeTableSheet_(ss, 'Consolidado_Resumen', payload.consolidadoRows);

    // Elimina Hoja1 vacía por defecto si ya existen las pestañas del sistema
    var defaultSheet = ss.getSheetByName('Hoja 1') || ss.getSheetByName('Sheet1');
    if (defaultSheet && ss.getSheets().length > 4) {
      try { ss.deleteSheet(defaultSheet); } catch (ignore) {}
    }

    return jsonResponse_({
      ok: true,
      spreadsheetName: ss.getName(),
      spreadsheetUrl: ss.getUrl(),
      updatedAt: updatedAt
    });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}
`;
