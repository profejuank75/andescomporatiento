import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, '.data');
const DATA_FILE = path.join(DATA_DIR, 'andes_state.json');

interface PersistedState {
  students: unknown[] | null;
  sheets: unknown[] | null;
  linkedSpreadsheet: {
    id: string;
    name: string;
    url: string;
    lastSyncedAt?: string;
  } | null;
  updatedAt: string;
}

function readState(): PersistedState {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      return JSON.parse(raw) as PersistedState;
    }
  } catch {
    // ignore corrupted file
  }
  return {
    students: null,
    sheets: null,
    linkedSpreadsheet: null,
    updatedAt: new Date().toISOString(),
  };
}

function writeState(next: PersistedState): void {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE, JSON.stringify(next, null, 2), 'utf-8');
  } catch {
    // ignore disk errors in read-only environments
  }
}

let memoryState: PersistedState = readState();

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/state', (_req, res) => {
    res.json(memoryState);
  });

  app.post('/api/state', (req, res) => {
    const body = req.body as Partial<PersistedState>;
    memoryState = {
      students: Array.isArray(body.students) ? body.students : memoryState.students,
      sheets: Array.isArray(body.sheets) ? body.sheets : memoryState.sheets,
      linkedSpreadsheet:
        body.linkedSpreadsheet !== undefined
          ? body.linkedSpreadsheet
          : memoryState.linkedSpreadsheet,
      updatedAt: new Date().toISOString(),
    };
    writeState(memoryState);
    res.json({ ok: true, updatedAt: memoryState.updatedAt });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = Number(process.env.PORT) || 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
