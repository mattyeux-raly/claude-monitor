import chokidar from 'chokidar';
import { PROJECTS_DIR, HISTORY_FILE } from './config.js';
import { refreshSessionFromFile } from './session-store.js';
import { broadcast } from './ws-hub.js';
import { toLightSession } from './parser.js';
import type { LightSession } from '../src/lib/types.js';

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
const DEBOUNCE_MS = 800;

export function startWatcher(): void {
  const watcher = chokidar.watch(`${PROJECTS_DIR}/**/*.jsonl`, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 200 },
  });

  watcher.on('change', (filePath) => handleFileChange(filePath));
  watcher.on('add', (filePath) => handleFileChange(filePath));

  console.log(`[watcher] Watching ${PROJECTS_DIR}/**/*.jsonl`);

  // Also watch history file
  const histWatcher = chokidar.watch(HISTORY_FILE, {
    ignoreInitial: true,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 200 },
  });

  histWatcher.on('change', () => {
    console.log('[watcher] History file changed');
  });
}

function handleFileChange(filePath: string): void {
  // Normalize path
  const normalized = filePath.replace(/\\/g, '/');

  // Debounce rapid writes
  const existing = debounceTimers.get(normalized);
  if (existing) clearTimeout(existing);

  debounceTimers.set(
    normalized,
    setTimeout(() => {
      debounceTimers.delete(normalized);
      processFileChange(filePath);
    }, DEBOUNCE_MS)
  );
}

function processFileChange(filePath: string): void {
  const result = refreshSessionFromFile(filePath);
  if (!result) return;

  const { sessionId, session, isNew } = result;
  const light = toLightSession(session);

  if (isNew) {
    console.log(`[watcher] New session: ${sessionId}`);
    broadcast({ type: 'session:new', session: light });
  } else {
    broadcast({ type: 'session:update', sessionId, session: light });
  }
}
