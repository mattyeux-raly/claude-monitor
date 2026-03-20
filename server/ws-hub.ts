import { WebSocketServer, WebSocket } from 'ws';
import type { Server } from 'http';
import type { WsMessageServer, WsMessageClient } from '../src/lib/types.js';

// Lazy imports to avoid circular deps - set from index.ts
let getInitData: (() => { sessions: any[]; stats: any; pendingPermissions: any[] }) | null = null;

export function setInitDataProvider(fn: typeof getInitData): void {
  getInitData = fn;
}

interface ClientState {
  ws: WebSocket;
  subscribedSession: string | null;
}

const clients = new Set<ClientState>();

let wss: WebSocketServer;

export function initWsHub(server: Server): void {
  wss = new WebSocketServer({ server, path: '/api/ws' });

  wss.on('connection', (ws) => {
    const state: ClientState = { ws, subscribedSession: null };
    clients.add(state);
    console.log(`[ws] Client connected (${clients.size} total)`);

    // Send init message with current state immediately
    if (getInitData) {
      try {
        const data = getInitData();
        ws.send(JSON.stringify({ type: 'init', ...data }));
      } catch (e) {
        console.error('[ws] Failed to send init:', e);
      }
    }

    ws.on('message', (data) => {
      try {
        const msg: WsMessageClient = JSON.parse(data.toString());
        if (msg.type === 'subscribe:session') {
          state.subscribedSession = msg.sessionId;
        } else if (msg.type === 'unsubscribe:session') {
          state.subscribedSession = null;
        }
      } catch {}
    });

    ws.on('close', () => {
      clients.delete(state);
      console.log(`[ws] Client disconnected (${clients.size} total)`);
    });

    ws.on('error', () => {
      clients.delete(state);
    });
  });

  // Keepalive ping every 30s
  setInterval(() => {
    for (const c of clients) {
      if (c.ws.readyState === WebSocket.OPEN) {
        c.ws.ping();
      }
    }
  }, 30000);
}

export function broadcast(msg: WsMessageServer): void {
  const data = JSON.stringify(msg);
  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN) {
      c.ws.send(data);
    }
  }
}

export function broadcastToSessionSubscribers(sessionId: string, msg: WsMessageServer): void {
  const data = JSON.stringify(msg);
  for (const c of clients) {
    if (c.ws.readyState === WebSocket.OPEN && c.subscribedSession === sessionId) {
      c.ws.send(data);
    }
  }
}

export function getClientCount(): number {
  return clients.size;
}
