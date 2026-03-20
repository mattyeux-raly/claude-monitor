import fs from 'fs';
import path from 'path';
import { PROJECTS_DIR, HISTORY_FILE } from './config.js';
import { parseSessionFile, parseHistoryFile, toLightSession, type HistoryEntry } from './parser.js';
import type { ParsedSession, LightSession, AggregateStats } from '../src/lib/types.js';

const sessions = new Map<string, ParsedSession>();
const byteOffsets = new Map<string, number>();
const fileToSessionId = new Map<string, string>();
const sessionToFile = new Map<string, string>();

const WORKING_THRESHOLD_MS = 2 * 60 * 1000; // 2 minutes

export function initSessionStore(): void {
  console.log('[store] Scanning sessions...');

  if (!fs.existsSync(PROJECTS_DIR)) {
    console.log('[store] No projects directory found');
    return;
  }

  const projectDirs = fs.readdirSync(PROJECTS_DIR);
  for (const dir of projectDirs) {
    const projectPath = path.join(PROJECTS_DIR, dir);
    if (!fs.statSync(projectPath).isDirectory()) continue;

    const files = fs.readdirSync(projectPath).filter((f) => f.endsWith('.jsonl'));
    for (const file of files) {
      const filePath = path.join(projectPath, file);
      try {
        const { session, bytesRead } = parseSessionFile(filePath);
        if (session.sessionId) {
          // Compute isWorking from file mtime
          const stat = fs.statSync(filePath);
          session.isWorking = Date.now() - stat.mtimeMs < WORKING_THRESHOLD_MS;

          sessions.set(session.sessionId, session);
          byteOffsets.set(filePath, bytesRead);
          fileToSessionId.set(filePath, session.sessionId);
          sessionToFile.set(session.sessionId, filePath);
        }
      } catch (err) {
        console.warn(`[store] Failed to parse ${filePath}:`, (err as Error).message);
      }
    }
  }

  console.log(`[store] Loaded ${sessions.size} sessions`);
}

export function getAllSessions(): LightSession[] {
  // Refresh isWorking for all sessions based on file mtime
  const now = Date.now();
  for (const [id, session] of sessions) {
    const filePath = sessionToFile.get(id);
    if (filePath) {
      try {
        const stat = fs.statSync(filePath);
        session.isWorking = now - stat.mtimeMs < WORKING_THRESHOLD_MS;
      } catch {
        session.isWorking = false;
      }
    }
  }

  return [...sessions.values()]
    .map(toLightSession)
    .sort((a, b) => (b.lastActivity > a.lastActivity ? 1 : -1));
}

export function getSession(id: string): ParsedSession | undefined {
  const session = sessions.get(id);
  if (session) {
    const filePath = sessionToFile.get(id);
    if (filePath) {
      try {
        const stat = fs.statSync(filePath);
        session.isWorking = Date.now() - stat.mtimeMs < WORKING_THRESHOLD_MS;
      } catch {
        session.isWorking = false;
      }
    }
  }
  return session;
}

export function refreshSessionFromFile(filePath: string): { sessionId: string; session: ParsedSession; isNew: boolean } | null {
  const existingId = fileToSessionId.get(filePath);
  const lastOffset = byteOffsets.get(filePath) ?? 0;

  try {
    const { session, bytesRead } = parseSessionFile(filePath);
    if (!session.sessionId) return null;

    // File just changed = working
    session.isWorking = true;

    const isNew = !existingId;
    sessions.set(session.sessionId, session);
    byteOffsets.set(filePath, bytesRead);
    fileToSessionId.set(filePath, session.sessionId);
    sessionToFile.set(session.sessionId, filePath);

    return { sessionId: session.sessionId, session, isNew };
  } catch (err) {
    console.warn(`[store] Failed to refresh ${filePath}:`, (err as Error).message);
    return null;
  }
}

export function getStats(): AggregateStats {
  let totalCostUSD = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  const now = Date.now();
  let activeSessions = 0;

  for (const s of sessions.values()) {
    totalCostUSD += s.estimatedCostUSD;
    totalInputTokens += s.totalInputTokens;
    totalOutputTokens += s.totalOutputTokens;

    // Active = last activity within 10 minutes
    const lastMs = new Date(s.lastActivity).getTime();
    if (now - lastMs < 10 * 60 * 1000) activeSessions++;
  }

  return {
    totalSessions: sessions.size,
    activeSessions,
    totalCostUSD,
    totalInputTokens,
    totalOutputTokens,
    pendingPermissions: 0, // filled by permission-queue
  };
}

export function getSessionIdForFile(filePath: string): string | undefined {
  return fileToSessionId.get(filePath);
}
