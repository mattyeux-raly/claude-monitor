// Shared types between server and client

export interface LightSession {
  sessionId: string;
  displayName: string;
  project: string;
  startTime: string;
  lastActivity: string;
  model: string;
  estimatedCostUSD: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  promptCount: number;
  messageCount: number;
  toolsUsed: Record<string, number>;
  cwd: string;
  gitBranch: string;
  permissionMode: string;
  isWorking: boolean; // true = fichier JSONL modifie dans les 2 dernieres minutes
}

export interface ParsedMessage {
  uuid: string;
  parentUuid: string | null;
  type: 'user' | 'assistant' | 'system' | 'tool_use' | 'tool_result' | 'progress';
  timestamp: string;
  content: string;
  toolName?: string;
  toolInput?: Record<string, unknown>;
  toolId?: string;
  model?: string;
  inputTokens?: number;
  outputTokens?: number;
  costUSD?: number;
  isError?: boolean;
}

export interface ParsedSession extends LightSession {
  messages: ParsedMessage[];
  filesModified: string[];
}

export interface PermissionRequest {
  id: string;
  receivedAt: string;
  sessionId: string;
  sessionName: string;
  toolName: string;
  toolInput: Record<string, unknown>;
  cwd: string;
  status: 'pending' | 'approved' | 'denied' | 'timeout';
  resolvedAt?: string;
}

export interface AggregateStats {
  totalSessions: number;
  activeSessions: number;
  totalCostUSD: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  pendingPermissions: number;
}

// WebSocket messages
export type WsMessageServer =
  | { type: 'init'; sessions: LightSession[]; pendingPermissions: PermissionRequest[]; stats: AggregateStats }
  | { type: 'session:new'; session: LightSession }
  | { type: 'session:update'; sessionId: string; session: LightSession; newMessages?: ParsedMessage[] }
  | { type: 'permission:new'; request: PermissionRequest }
  | { type: 'permission:resolved'; id: string; decision: 'approved' | 'denied' | 'timeout' }
  | { type: 'stats:update'; stats: AggregateStats };

export type WsMessageClient =
  | { type: 'subscribe:session'; sessionId: string }
  | { type: 'unsubscribe:session'; sessionId: string };
