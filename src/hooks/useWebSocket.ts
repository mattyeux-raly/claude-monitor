import { useEffect } from 'react';
import { subscribe, initWs } from '../lib/ws-client';
import { useSessionStore } from './useStore';
import { usePermissionStore } from './usePermissions';

// Play a notification sound when a permission arrives
function playNotificationSound() {
  try {
    const ctx = new AudioContext();
    // Two-tone alert: ascending beep
    [440, 660].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.value = 0.15;
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15 + i * 0.15);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.15);
      osc.stop(ctx.currentTime + 0.3 + i * 0.15);
    });
  } catch (_) {}
}

// Flash the page title to attract attention
let titleInterval: ReturnType<typeof setInterval> | null = null;
function flashTitle(message: string) {
  const original = document.title;
  if (titleInterval) clearInterval(titleInterval);
  let on = true;
  titleInterval = setInterval(() => {
    document.title = on ? message : original;
    on = !on;
  }, 800);
  // Stop after 10 seconds
  setTimeout(() => {
    if (titleInterval) clearInterval(titleInterval);
    titleInterval = null;
    document.title = original;
  }, 10000);
}

// Show browser notification if allowed
function showBrowserNotification(toolName: string, sessionName: string) {
  if (Notification.permission === 'granted') {
    new Notification('Permission requise', {
      body: `${sessionName}\n${toolName}`,
      icon: '/favicon.ico',
      tag: 'permission-' + Date.now(),
    });
  } else if (Notification.permission === 'default') {
    Notification.requestPermission();
  }
}

export function useWebSocket(): void {
  const updateSession = useSessionStore((s) => s.updateSession);
  const addSession = useSessionStore((s) => s.addSession);
  const setStats = useSessionStore((s) => s.setStats);
  const addPermission = usePermissionStore((s) => s.addPermission);
  const resolvePermission = usePermissionStore((s) => s.resolvePermission);

  useEffect(() => {
    // Request notification permission on load
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission();
    }

    initWs();
    const unsub = subscribe((msg) => {
      switch (msg.type) {
        case 'init':
          useSessionStore.getState().setSessions(msg.sessions);
          usePermissionStore.getState().setPending(msg.pendingPermissions);
          setStats(msg.stats);
          break;
        case 'session:new':
          addSession(msg.session);
          break;
        case 'session:update':
          updateSession(msg.sessionId, msg.session);
          break;
        case 'permission:new':
          addPermission(msg.request);
          // Alert the user!
          playNotificationSound();
          flashTitle('⚠️ Permission requise !');
          showBrowserNotification(msg.request.toolName, msg.request.sessionName);
          break;
        case 'permission:resolved':
          resolvePermission(msg.id, msg.decision);
          break;
        case 'stats:update':
          setStats(msg.stats);
          break;
      }
    });
    return unsub;
  }, []);
}
