import fs from 'fs';
import { computeCost } from './config.js';
import type { ParsedMessage, ParsedSession, LightSession } from '../src/lib/types.js';

interface RawLine {
  type: string;
  uuid?: string;
  parentUuid?: string | null;
  timestamp?: string;
  sessionId?: string;
  cwd?: string;
  gitBranch?: string;
  version?: string;
  permissionMode?: string;
  slug?: string;
  message?: {
    role?: string;
    model?: string;
    content?: string | RawContentBlock[];
    usage?: {
      input_tokens?: number;
      output_tokens?: number;
      cache_read_input_tokens?: number;
      cache_creation_input_tokens?: number;
    };
  };
  toolUseResult?: unknown;
  data?: { type?: string };
  subtype?: string;
  content?: string;
  display?: string;
  project?: string;
}

interface RawContentBlock {
  type: string;
  text?: string;
  thinking?: string;
  name?: string;
  id?: string;
  input?: Record<string, unknown>;
  tool_use_id?: string;
  content?: string;
  is_error?: boolean;
}

function extractTextContent(content: string | RawContentBlock[] | undefined): string {
  if (!content) return '';
  if (typeof content === 'string') return content;
  const parts: string[] = [];
  for (const block of content) {
    if (block.type === 'text' && block.text) parts.push(block.text);
    if (block.type === 'tool_result' && typeof block.content === 'string') {
      parts.push(`[Resultat outil ${block.tool_use_id}]`);
    }
  }
  return parts.join('\n');
}

function extractToolUses(content: string | RawContentBlock[] | undefined): { name: string; id: string; input: Record<string, unknown> }[] {
  if (!content || typeof content === 'string') return [];
  return content
    .filter((b) => b.type === 'tool_use' && b.name && b.id)
    .map((b) => ({ name: b.name!, id: b.id!, input: b.input ?? {} }));
}

function extractToolResults(content: string | RawContentBlock[] | undefined): { toolId: string; isError: boolean; content: string }[] {
  if (!content || typeof content === 'string') return [];
  return content
    .filter((b) => b.type === 'tool_result' && b.tool_use_id)
    .map((b) => ({
      toolId: b.tool_use_id!,
      isError: b.is_error ?? false,
      content: typeof b.content === 'string' ? b.content.slice(0, 200) : '',
    }));
}

export function parseSessionFile(filePath: string, afterByte = 0): { session: ParsedSession; bytesRead: number } {
  const raw = fs.readFileSync(filePath, 'utf-8');
  const slice = afterByte > 0 ? raw.slice(afterByte) : raw;
  const lines = slice.split('\n').filter(Boolean);

  const messages: ParsedMessage[] = [];
  let sessionId = '';
  let model = '';
  let cwd = '';
  let gitBranch = '';
  let permissionMode = '';
  let startTime = '';
  let lastActivity = '';
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let estimatedCostUSD = 0;
  let promptCount = 0;
  const toolsUsed: Record<string, number> = {};
  const filesModified = new Set<string>();
  let slug = '';
  let firstPrompt = '';

  for (const line of lines) {
    let parsed: RawLine;
    try {
      parsed = JSON.parse(line);
    } catch {
      continue;
    }

    if (!sessionId && parsed.sessionId) sessionId = parsed.sessionId;
    if (!cwd && parsed.cwd) cwd = parsed.cwd;
    if (!gitBranch && parsed.gitBranch) gitBranch = parsed.gitBranch;
    if (!permissionMode && parsed.permissionMode) permissionMode = parsed.permissionMode;
    if (!slug && parsed.slug) slug = parsed.slug;

    const ts = parsed.timestamp ?? '';
    if (ts && (!startTime || ts < startTime)) startTime = ts;
    if (ts && ts > lastActivity) lastActivity = ts;

    if (parsed.type === 'user' && parsed.message?.role === 'user') {
      const textContent = extractTextContent(parsed.message.content);
      const toolResults = extractToolResults(parsed.message.content as RawContentBlock[]);

      // Only count as a prompt if it has text content (not just tool results)
      if (textContent && !textContent.startsWith('[Resultat outil')) {
        promptCount++;
        // Capture first meaningful user prompt for display name
        if (!firstPrompt && textContent.length > 3 && !textContent.startsWith('/')) {
          firstPrompt = textContent
            .replace(/\s+/g, ' ')
            .trim()
            .slice(0, 60);
        }
      }

      if (toolResults.length > 0) {
        for (const tr of toolResults) {
          messages.push({
            uuid: parsed.uuid ?? '',
            parentUuid: parsed.parentUuid ?? null,
            type: 'tool_result',
            timestamp: ts,
            content: tr.content,
            toolId: tr.toolId,
            isError: tr.isError,
          });
        }
      } else {
        messages.push({
          uuid: parsed.uuid ?? '',
          parentUuid: parsed.parentUuid ?? null,
          type: 'user',
          timestamp: ts,
          content: textContent.slice(0, 500),
        });
      }
    } else if (parsed.type === 'assistant' && parsed.message?.role === 'assistant') {
      if (parsed.message.model) model = parsed.message.model;
      const usage = parsed.message.usage;
      if (usage) {
        const input = (usage.input_tokens ?? 0) + (usage.cache_read_input_tokens ?? 0) + (usage.cache_creation_input_tokens ?? 0);
        const output = usage.output_tokens ?? 0;
        totalInputTokens += input;
        totalOutputTokens += output;
        estimatedCostUSD += computeCost(usage, model);
      }

      const textContent = extractTextContent(parsed.message.content);
      const toolUses = extractToolUses(parsed.message.content as RawContentBlock[]);

      if (toolUses.length > 0) {
        for (const tu of toolUses) {
          toolsUsed[tu.name] = (toolsUsed[tu.name] ?? 0) + 1;

          // Track modified files
          const fp = tu.input?.file_path as string | undefined;
          if (fp && ['Edit', 'Write', 'NotebookEdit'].includes(tu.name)) {
            filesModified.add(fp);
          }

          messages.push({
            uuid: parsed.uuid ?? '',
            parentUuid: parsed.parentUuid ?? null,
            type: 'tool_use',
            timestamp: ts,
            content: summarizeToolUse(tu.name, tu.input),
            toolName: tu.name,
            toolInput: tu.input,
            toolId: tu.id,
            model,
            inputTokens: usage?.input_tokens,
            outputTokens: usage?.output_tokens,
            costUSD: usage ? computeCost(usage, model) : undefined,
          });
        }
      }

      if (textContent) {
        messages.push({
          uuid: parsed.uuid ?? '',
          parentUuid: parsed.parentUuid ?? null,
          type: 'assistant',
          timestamp: ts,
          content: textContent.slice(0, 1000),
          model,
          inputTokens: usage?.input_tokens,
          outputTokens: usage?.output_tokens,
          costUSD: usage ? computeCost(usage, model) : undefined,
        });
      }
    } else if (parsed.type === 'system') {
      messages.push({
        uuid: parsed.uuid ?? '',
        parentUuid: parsed.parentUuid ?? null,
        type: 'system',
        timestamp: ts,
        content: (parsed.content ?? parsed.subtype ?? '').slice(0, 200),
      });
    }
    // Skip progress, file-history-snapshot, queue-operation, last-prompt
  }

  const displayName = firstPrompt || slug || sessionId.slice(0, 8);
  const project = extractProjectName(cwd);

  return {
    session: {
      sessionId,
      displayName,
      project,
      startTime,
      lastActivity,
      model,
      estimatedCostUSD,
      totalInputTokens,
      totalOutputTokens,
      promptCount,
      messageCount: messages.length,
      toolsUsed,
      cwd,
      gitBranch,
      permissionMode,
      isWorking: false, // computed from file mtime in session-store
      messages,
      filesModified: [...filesModified],
    },
    bytesRead: raw.length,
  };
}

function extractProjectName(cwd: string): string {
  if (!cwd) return 'inconnu';
  const parts = cwd.replace(/\\/g, '/').split('/');
  return parts[parts.length - 1] || parts[parts.length - 2] || cwd;
}

function summarizeToolUse(name: string, input: Record<string, unknown>): string {
  switch (name) {
    case 'Bash':
      return `$ ${(input.command as string ?? '').slice(0, 120)}`;
    case 'Read':
      return `Lire ${input.file_path}`;
    case 'Edit':
      return `Editer ${input.file_path}`;
    case 'Write':
      return `Ecrire ${input.file_path}`;
    case 'Grep':
      return `Chercher "${input.pattern}" ${input.path ? `dans ${input.path}` : ''}`;
    case 'Glob':
      return `Glob ${input.pattern}`;
    case 'Agent':
      return `Agent: ${(input.description as string ?? '').slice(0, 80)}`;
    case 'TodoWrite':
      return 'Mise a jour des taches';
    default:
      return name;
  }
}

export function toLightSession(session: ParsedSession): LightSession {
  const { messages, filesModified, ...light } = session;
  return light;
}

export interface HistoryEntry {
  display: string;
  timestamp: number;
  project: string;
  sessionId: string;
}

export function parseHistoryFile(filePath: string): HistoryEntry[] {
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        try {
          return JSON.parse(line) as HistoryEntry;
        } catch {
          return null;
        }
      })
      .filter(Boolean) as HistoryEntry[];
  } catch {
    return [];
  }
}
