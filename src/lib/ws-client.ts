import type { WsMessageServer, WsMessageClient } from './types';

type Listener = (msg: WsMessageServer) => void;

let ws: WebSocket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
let reconnectDelay = 1000;
const listeners = new Set<Listener>();

function getWsUrl(): string {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${proto}//${window.location.host}/api/ws`;
}

function connect(): void {
  if (ws?.readyState === WebSocket.OPEN || ws?.readyState === WebSocket.CONNECTING) return;

  ws = new WebSocket(getWsUrl());

  ws.onopen = () => {
    console.log('[ws] Connected');
    reconnectDelay = 1000;
  };

  ws.onmessage = (event) => {
    try {
      const msg: WsMessageServer = JSON.parse(event.data);
      for (const l of listeners) l(msg);
    } catch {}
  };

  ws.onclose = () => {
    console.log('[ws] Disconnected, reconnecting...');
    scheduleReconnect();
  };

  ws.onerror = () => {
    ws?.close();
  };
}

function scheduleReconnect(): void {
  if (reconnectTimer) clearTimeout(reconnectTimer);
  reconnectTimer = setTimeout(() => {
    reconnectDelay = Math.min(reconnectDelay * 1.5, 10000);
    connect();
  }, reconnectDelay);
}

export function send(msg: WsMessageClient): void {
  if (ws?.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

export function subscribe(listener: Listener): () => void {
  listeners.add(listener);
  if (!ws || ws.readyState === WebSocket.CLOSED) connect();
  return () => listeners.delete(listener);
}

export function initWs(): void {
  connect();
}
