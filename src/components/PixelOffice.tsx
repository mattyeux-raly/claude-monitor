import { useRef, useEffect, useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSessionStore, useHiddenStore } from '../hooks/useStore';
import { usePermissionStore } from '../hooks/usePermissions';
import type { LightSession } from '../lib/types';

const T = 16;

// ── Color palette ────────────────────────────────────────
const FLOOR = { a: '#d4d4d8', b: '#cbcbd0' };
const BREAK_FLOOR = { a: '#c4a882', b: '#bca078' };
const WALL = '#e8e8ec';
const WALL_BASE = '#aaa';
const DESK_TOP = '#c4a470';
const DESK_EDGE = '#9c7c50';
const DESK_HL = '#d4b888';
const DESK_LEG = '#8a6840';
const MONITOR_FRAME = '#28282e';
const MONITOR_SCREEN = '#10101e';
const CHAIR_BODY = '#2c2c32';
const CHAIR_HL = '#3c3c44';
const HAIRS = ['#2a1a0a', '#111', '#503820', '#8a6030', '#c08040', '#d8c090'];
const SHIRTS = ['#4488cc', '#cc4444', '#44aa66', '#9955cc', '#dd8844', '#4488aa', '#77aacc', '#446644'];

interface Hit { x: number; y: number; w: number; h: number; id: string; }

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, c: string) {
  ctx.fillStyle = c; ctx.fillRect(x | 0, y | 0, w, h);
}

// ── Floor ────────────────────────────────────────────────
function drawFloor(ctx: CanvasRenderingContext2D, rw: number, rh: number, breakX: number) {
  // Office floor - checkered tiles
  for (let ty = 2; ty < rh - 1; ty++) {
    for (let tx = 1; tx < breakX; tx++) {
      px(ctx, tx * T, ty * T, T, T, (tx + ty) % 2 === 0 ? FLOOR.a : FLOOR.b);
      // Subtle tile edge
      px(ctx, tx * T, ty * T, T, 1, 'rgba(255,255,255,0.04)');
      px(ctx, tx * T, ty * T, 1, T, 'rgba(255,255,255,0.03)');
    }
    // Break room floor
    for (let tx = breakX + 1; tx < rw - 1; tx++) {
      px(ctx, tx * T, ty * T, T, T, (tx + ty) % 2 === 0 ? BREAK_FLOOR.a : BREAK_FLOOR.b);
      px(ctx, tx * T, ty * T, T, 1, 'rgba(255,255,255,0.05)');
    }
  }
}

// ── Walls & Decorations ──────────────────────────────────
function drawWalls(ctx: CanvasRenderingContext2D, rw: number, rh: number, breakX: number, f: number) {
  // Top wall (2 tiles tall)
  for (let tx = 0; tx < rw; tx++) {
    px(ctx, tx * T, 0, T, T * 2, WALL);
    // Baseboard
    px(ctx, tx * T, T * 2 - 2, T, 2, WALL_BASE);
    px(ctx, tx * T, T * 2 - 3, T, 1, '#c0c0c4');
  }
  // Bottom wall
  for (let tx = 0; tx < rw; tx++) {
    px(ctx, tx * T, (rh - 1) * T, T, T, '#c8c8cc');
    px(ctx, tx * T, (rh - 1) * T, T, 1, WALL_BASE);
  }
  // Side walls
  for (let ty = 0; ty < rh; ty++) {
    px(ctx, 0, ty * T, T, T, WALL);
    px(ctx, T - 1, ty * T, 1, T, '#ccc');
    px(ctx, (rw - 1) * T, ty * T, T, T, WALL);
    px(ctx, (rw - 1) * T, ty * T, 1, T, '#ccc');
  }

  // Divider between office and break room
  const dxPx = breakX * T;
  px(ctx, dxPx, T * 2, T, (rh - 3) * T, '#d0d0d4');
  px(ctx, dxPx + T - 1, T * 2, 1, (rh - 3) * T, '#bbb');
  px(ctx, dxPx, T * 2, 1, (rh - 3) * T, '#ddd');

  // ── Wall decorations (office side) ──
  // Painting 1 - landscape
  const p1x = 2 * T + 4, p1y = 4;
  px(ctx, p1x, p1y, 24, 20, '#555');
  px(ctx, p1x + 1, p1y + 1, 22, 18, '#87ceeb'); // sky
  px(ctx, p1x + 1, p1y + 12, 22, 7, '#4a8a3a'); // hills
  px(ctx, p1x + 8, p1y + 8, 6, 11, '#6a4a2a'); // tree
  px(ctx, p1x + 6, p1y + 4, 10, 6, '#3a9a3a'); // foliage

  // Painting 2 - abstract
  const p2x = 5 * T + 4, p2y = 4;
  px(ctx, p2x, p2y, 20, 24, '#555');
  px(ctx, p2x + 1, p2y + 1, 18, 22, '#f4e8d0');
  px(ctx, p2x + 4, p2y + 4, 8, 8, '#e06040');
  px(ctx, p2x + 8, p2y + 10, 8, 8, '#4080c0');
  px(ctx, p2x + 3, p2y + 14, 6, 6, '#f0c040');

  // Whiteboard - shows chart
  const wbx = 8 * T, wby = 3;
  px(ctx, wbx, wby, 48, 26, '#eee');
  px(ctx, wbx + 1, wby + 1, 46, 24, '#fff');
  px(ctx, wbx, wby, 48, 1, '#ccc');
  px(ctx, wbx, wby + 25, 48, 1, '#ccc');
  // Bar chart on whiteboard
  const bars = [12, 18, 8, 20, 14, 16];
  bars.forEach((h, i) => {
    const bc = ['#4ade80', '#60a5fa', '#f97316', '#a78bfa', '#ef4444', '#fbbf24'][i];
    px(ctx, wbx + 4 + i * 7, wby + 22 - h, 5, h, bc);
  });
  // "STATS" label
  ctx.fillStyle = '#888'; ctx.font = 'bold 5px monospace'; ctx.textAlign = 'center';
  ctx.fillText('STATS', wbx + 24, wby + 8);

  // Company sign
  const sx = (breakX + 1) * T + 8, sy = 5;
  const signW = (rw - breakX - 3) * T;
  px(ctx, sx, sy, signW, 22, '#fff');
  px(ctx, sx + 1, sy + 1, signW - 2, 20, '#f8f8fc');
  px(ctx, sx, sy, signW, 1, '#ddd');
  px(ctx, sx, sy + 21, signW, 1, '#ddd');
  ctx.fillStyle = '#333'; ctx.font = 'bold 9px monospace'; ctx.textAlign = 'center';
  ctx.fillText('CLAUDE HQ', sx + signW / 2, sy + 14);

  // Clock on wall
  const cx = (breakX - 1) * T + 4, cy = 5;
  px(ctx, cx, cy, 12, 12, '#fff');
  px(ctx, cx + 1, cy + 1, 10, 10, '#f8f8f8');
  // Clock border
  ctx.strokeStyle = '#888'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(cx + 6, cy + 6, 5, 0, Math.PI * 2); ctx.stroke();
  // Clock hands
  const sec = (f % 120) / 120 * Math.PI * 2 - Math.PI / 2;
  const min = (f % 1440) / 1440 * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#333'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(cx + 6, cy + 6); ctx.lineTo(cx + 6 + Math.cos(min) * 3, cy + 6 + Math.sin(min) * 3); ctx.stroke();
  ctx.strokeStyle = '#c00';
  ctx.beginPath(); ctx.moveTo(cx + 6, cy + 6); ctx.lineTo(cx + 6 + Math.cos(sec) * 4, cy + 6 + Math.sin(sec) * 4); ctx.stroke();
}

// ── Office Desk ──────────────────────────────────────────
function drawDesk(ctx: CanvasRenderingContext2D, x: number, y: number, active: boolean, agentCount: number, f: number, h: number) {
  // Desk is ~58px wide, ~22px deep (top surface)
  // Shadow
  px(ctx, x + 3, y + 24, 54, 3, 'rgba(0,0,0,0.08)');

  // Desk surface
  px(ctx, x, y + 4, 58, 20, DESK_TOP);
  px(ctx, x + 1, y + 5, 56, 1, DESK_HL);
  px(ctx, x + 1, y + 6, 56, 1, 'rgba(255,255,255,0.08)');
  // Front edge (3D)
  px(ctx, x, y + 24, 58, 4, DESK_EDGE);
  px(ctx, x + 1, y + 24, 56, 1, '#b09060');
  // Legs
  px(ctx, x + 2, y + 28, 3, 4, DESK_LEG);
  px(ctx, x + 53, y + 28, 3, 4, DESK_LEG);

  // Monitors (1 base + sub-agents, max 3)
  const monCount = Math.min(1 + agentCount, 3);
  const MW = 16, MH = 13;
  const totalMW = monCount * (MW + 3) - 3;
  const monX0 = x + (58 - totalMW) / 2;

  for (let m = 0; m < monCount; m++) {
    const mx = monX0 + m * (MW + 3);
    const my = y + 2;
    // Monitor body
    px(ctx, mx, my, MW, MH - 2, MONITOR_FRAME);
    px(ctx, mx + 1, my + 1, MW - 2, MH - 4, MONITOR_SCREEN);
    // Screen content
    if (active) {
      // Animated code lines
      for (let l = 0; l < 4; l++) {
        const lw = 3 + ((f + l * 3 + m * 5) % 8);
        const lc = ['#4ade80', '#60a5fa', '#fbbf24', '#a78bfa'][(l + m) % 4];
        px(ctx, mx + 2, my + 2 + l * 2, Math.min(lw, MW - 4), 1, lc);
      }
      // Screen glow
      px(ctx, mx + 1, my + 1, MW - 2, 1, 'rgba(100,200,140,0.15)');
    } else {
      // Dark/off screen
      px(ctx, mx + MW / 2 - 2, my + MH / 2 - 2, 4, 2, '#1a1a28');
    }
    // Stand
    px(ctx, mx + MW / 2 - 2, my + MH - 2, 4, 2, '#444');
    px(ctx, mx + MW / 2 - 3, my + MH, 6, 1, '#555');
  }

  // Keyboard
  px(ctx, x + 18, y + 17, 18, 5, '#383838');
  px(ctx, x + 19, y + 18, 16, 3, '#484848');
  for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) {
    px(ctx, x + 20 + c * 2, y + 18 + r, 1, 1, '#5a5a5a');
  }

  // Mouse
  px(ctx, x + 40, y + 18, 5, 6, '#444');
  px(ctx, x + 41, y + 19, 3, 4, '#555');
  px(ctx, x + 42, y + 19, 1, 2, '#666');

  // Random desk items based on hash
  const item = h % 4;
  if (item === 0) {
    // Coffee cup
    px(ctx, x + 6, y + 16, 5, 6, '#eee');
    px(ctx, x + 7, y + 17, 3, 4, '#a06030');
    px(ctx, x + 11, y + 18, 2, 2, '#eee'); // handle
  } else if (item === 1) {
    // Papers
    px(ctx, x + 5, y + 14, 10, 8, '#f4f4f4');
    px(ctx, x + 6, y + 15, 8, 1, '#ccc');
    px(ctx, x + 6, y + 17, 6, 1, '#ccc');
    px(ctx, x + 6, y + 19, 4, 1, '#ddd');
  } else if (item === 2) {
    // Post-it notes
    px(ctx, x + 6, y + 15, 6, 6, '#fff06a');
    px(ctx, x + 7, y + 16, 4, 1, '#c8a020');
    px(ctx, x + 48, y + 16, 5, 5, '#ff9090');
    px(ctx, x + 49, y + 17, 3, 1, '#c06060');
  } else {
    // Small plant
    px(ctx, x + 7, y + 18, 4, 4, '#8a6040'); // pot
    px(ctx, x + 6, y + 14, 6, 5, '#3a9a40');
    px(ctx, x + 8, y + 13, 2, 2, '#4aba50');
  }
}

// ── Office Chair (from above/behind) ─────────────────────
function drawChair(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Wheels
  px(ctx, x + 1, y + 16, 2, 2, '#555');
  px(ctx, x + 15, y + 16, 2, 2, '#555');
  px(ctx, x + 8, y + 17, 2, 2, '#555');
  // Base star
  px(ctx, x + 3, y + 15, 12, 2, '#444');
  // Seat
  px(ctx, x + 2, y + 6, 14, 10, CHAIR_BODY);
  px(ctx, x + 3, y + 7, 12, 8, CHAIR_HL);
  // Armrests
  px(ctx, x, y + 4, 3, 10, CHAIR_BODY);
  px(ctx, x + 15, y + 4, 3, 10, CHAIR_BODY);
  // Back rest
  px(ctx, x + 2, y, 14, 6, CHAIR_BODY);
  px(ctx, x + 3, y + 1, 12, 4, '#3a3a42');
  px(ctx, x + 4, y + 2, 10, 1, '#484850');
}

// ── Sitting Person (seen from behind/above) ──────────────
function drawSittingPerson(ctx: CanvasRenderingContext2D, x: number, y: number, hairIdx: number, shirtIdx: number, bob: number) {
  const hair = HAIRS[hairIdx % HAIRS.length];
  const shirt = SHIRTS[shirtIdx % SHIRTS.length];
  const skin = '#f0c8a0';

  const by = y + bob;

  // Body / shoulders (shirt)
  px(ctx, x + 1, by + 10, 12, 7, shirt);
  px(ctx, x + 2, by + 11, 10, 1, 'rgba(255,255,255,0.15)'); // collar highlight
  // Collar
  px(ctx, x + 4, by + 10, 6, 2, '#fff');

  // Arms on desk
  px(ctx, x - 2, by + 11, 4, 4, shirt);
  px(ctx, x - 1, by + 13, 3, 2, skin); // hand
  px(ctx, x + 12, by + 11, 4, 4, shirt);
  px(ctx, x + 12, by + 13, 3, 2, skin); // hand

  // Neck
  px(ctx, x + 5, by + 8, 4, 3, skin);

  // Head
  px(ctx, x + 3, by + 2, 8, 7, skin);
  // Ears
  px(ctx, x + 2, by + 5, 2, 3, skin);
  px(ctx, x + 10, by + 5, 2, 3, skin);

  // Hair (covers top of head, seen from behind)
  px(ctx, x + 2, by, 10, 5, hair);
  px(ctx, x + 3, by - 1, 8, 2, hair);
  // Hair sides
  px(ctx, x + 2, by + 4, 2, 3, hair);
  px(ctx, x + 10, by + 4, 2, 3, hair);
  // Hair highlight
  px(ctx, x + 5, by, 4, 1, 'rgba(255,255,255,0.1)');
}

// ── Standing Person (break room) ─────────────────────────
function drawStandingPerson(ctx: CanvasRenderingContext2D, x: number, y: number, hairIdx: number, shirtIdx: number, f: number) {
  const hair = HAIRS[hairIdx % HAIRS.length];
  const shirt = SHIRTS[shirtIdx % SHIRTS.length];
  const skin = '#f0c8a0';
  const sway = Math.round(Math.sin(f / 20) * 0.5);

  // Shadow
  px(ctx, x + 1, y + 24, 12, 2, 'rgba(0,0,0,0.1)');

  // Shoes
  px(ctx, x + 1 + sway, y + 22, 4, 3, '#333');
  px(ctx, x + 8 + sway, y + 22, 4, 3, '#333');
  // Legs (pants)
  px(ctx, x + 2 + sway, y + 16, 3, 7, '#3a3a44');
  px(ctx, x + 8 + sway, y + 16, 3, 7, '#3a3a44');
  // Body
  px(ctx, x + 1, y + 8, 12, 9, shirt);
  px(ctx, x + 2, y + 9, 10, 1, 'rgba(255,255,255,0.15)');
  // Collar
  px(ctx, x + 4, y + 8, 6, 2, '#fff');
  // Arms
  px(ctx, x - 1, y + 9, 3, 7, shirt);
  px(ctx, x - 1, y + 15, 3, 2, skin);
  px(ctx, x + 12, y + 9, 3, 7, shirt);
  px(ctx, x + 12, y + 15, 3, 2, skin);
  // Neck
  px(ctx, x + 5, y + 6, 4, 3, skin);
  // Head
  px(ctx, x + 3, y + 0, 8, 7, skin);
  px(ctx, x + 2, y + 3, 2, 3, skin); // ears
  px(ctx, x + 10, y + 3, 2, 3, skin);
  // Hair
  px(ctx, x + 2, y - 2, 10, 5, hair);
  px(ctx, x + 3, y - 3, 8, 2, hair);
  px(ctx, x + 2, y + 2, 2, 3, hair);
  px(ctx, x + 10, y + 2, 2, 3, hair);
  // Sunglasses (some characters)
  if (hairIdx % 3 === 0) {
    px(ctx, x + 4, y + 3, 3, 2, '#222');
    px(ctx, x + 8, y + 3, 3, 2, '#222');
    px(ctx, x + 7, y + 3, 1, 1, '#222');
  }
}

// ── Plant ────────────────────────────────────────────────
function drawPlant(ctx: CanvasRenderingContext2D, x: number, y: number, type: number) {
  // Pot
  px(ctx, x + 2, y + 12, 10, 8, '#c07040');
  px(ctx, x + 1, y + 12, 12, 2, '#d08050'); // rim
  px(ctx, x + 3, y + 18, 8, 2, '#a05830'); // base
  // Soil
  px(ctx, x + 3, y + 13, 8, 2, '#5a3a20');

  if (type % 2 === 0) {
    // Leafy plant
    px(ctx, x + 5, y + 6, 4, 7, '#2a7a30'); // stem
    px(ctx, x + 1, y + 2, 5, 5, '#3aaa48');
    px(ctx, x + 7, y + 0, 5, 5, '#3a9a40');
    px(ctx, x + 3, y + 5, 8, 5, '#2a8a38');
    px(ctx, x + 0, y + 6, 4, 3, '#4aba50');
    px(ctx, x + 10, y + 4, 3, 4, '#4aba50');
    // Highlights
    px(ctx, x + 2, y + 3, 2, 1, '#5ada60');
    px(ctx, x + 8, y + 1, 2, 1, '#5ada60');
  } else {
    // Tall cactus-like
    px(ctx, x + 5, y + 2, 4, 11, '#3a8a40');
    px(ctx, x + 6, y + 3, 2, 9, '#4aaa50');
    px(ctx, x + 2, y + 5, 4, 3, '#3a8a40');
    px(ctx, x + 9, y + 7, 3, 3, '#3a8a40');
    px(ctx, x + 5, y + 0, 4, 3, '#4aaa50');
  }
}

// ── Coffee Machine ───────────────────────────────────────
function drawCoffeeMachine(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Body
  px(ctx, x, y, 18, 24, '#3a3a3e');
  px(ctx, x + 1, y + 1, 16, 22, '#484850');
  // Top panel
  px(ctx, x + 2, y + 2, 14, 4, '#555');
  px(ctx, x + 3, y + 3, 12, 2, '#666');
  // Buttons
  px(ctx, x + 3, y + 8, 3, 3, '#e04040'); // red
  px(ctx, x + 8, y + 8, 3, 3, '#40c040'); // green
  px(ctx, x + 13, y + 8, 3, 3, '#4080e0'); // blue
  // Display
  px(ctx, x + 3, y + 13, 12, 4, '#0a1a0a');
  px(ctx, x + 4, y + 14, 10, 2, '#3a8a3a');
  // Cup area
  px(ctx, x + 4, y + 18, 10, 4, '#333');
  px(ctx, x + 6, y + 17, 4, 4, '#ddd'); // cup
  px(ctx, x + 7, y + 18, 2, 2, '#8a5a2a'); // coffee
  // Base
  px(ctx, x, y + 24, 18, 3, '#333');
}

// ── Water Cooler ─────────────────────────────────────────
function drawWaterCooler(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Water bottle
  px(ctx, x + 3, y, 8, 10, '#88ccff');
  px(ctx, x + 4, y + 1, 6, 8, '#aaddff');
  px(ctx, x + 5, y + 2, 2, 4, '#cceeFF');
  // Bottle neck
  px(ctx, x + 5, y + 9, 4, 2, '#88bbee');
  // Dispenser body
  px(ctx, x + 1, y + 11, 12, 12, '#e0e0e4');
  px(ctx, x + 2, y + 12, 10, 10, '#eee');
  // Taps
  px(ctx, x + 3, y + 15, 3, 3, '#4488cc'); // cold
  px(ctx, x + 8, y + 15, 3, 3, '#cc4444'); // hot
  // Drip tray
  px(ctx, x + 2, y + 20, 10, 2, '#bbb');
  // Base
  px(ctx, x, y + 23, 14, 4, '#ccc');
}

// ── Sofa ─────────────────────────────────────────────────
function drawSofa(ctx: CanvasRenderingContext2D, x: number, y: number) {
  // Back rest
  px(ctx, x, y, 48, 8, '#5a5a64');
  px(ctx, x + 1, y + 1, 46, 6, '#6a6a74');
  px(ctx, x + 2, y + 2, 44, 1, '#7a7a84');
  // Seat cushions
  px(ctx, x + 2, y + 8, 44, 10, '#5a5a64');
  px(ctx, x + 3, y + 9, 20, 8, '#686870');
  px(ctx, x + 25, y + 9, 20, 8, '#686870');
  // Armrests
  px(ctx, x - 3, y + 2, 5, 16, '#4a4a54');
  px(ctx, x + 46, y + 2, 5, 16, '#4a4a54');
  // Legs
  px(ctx, x, y + 18, 3, 3, '#444');
  px(ctx, x + 45, y + 18, 3, 3, '#444');
}

// ── Notification Bubble (permission) ─────────────────────
function drawNotifBubble(ctx: CanvasRenderingContext2D, x: number, y: number, f: number) {
  const bob = Math.round(Math.sin(f / 8) * 1.5);
  const by = y + bob;

  // Red bubble
  px(ctx, x + 2, by, 18, 14, '#ef4444');
  px(ctx, x + 4, by - 1, 14, 1, '#ef4444');
  px(ctx, x + 4, by + 14, 14, 1, '#ef4444');
  px(ctx, x, by + 2, 2, 10, '#ef4444');
  px(ctx, x + 20, by + 2, 2, 10, '#ef4444');
  // Highlight
  px(ctx, x + 4, by, 14, 1, '#f87171');
  // Shadow
  px(ctx, x + 4, by + 13, 14, 1, '#dc2626');
  // Pointer
  px(ctx, x + 8, by + 15, 6, 3, '#ef4444');
  px(ctx, x + 10, by + 18, 2, 2, '#ef4444');

  // Exclamation mark
  px(ctx, x + 9, by + 2, 4, 7, '#fff');
  px(ctx, x + 10, by + 3, 2, 5, '#fff');
  px(ctx, x + 9, by + 10, 4, 3, '#fff');
  px(ctx, x + 10, by + 11, 2, 1, '#fff');

  // Pulse ring (animated)
  if (f % 20 < 10) {
    const a = 0.3 + (f % 10) * 0.04;
    ctx.strokeStyle = `rgba(239,68,68,${a})`;
    ctx.lineWidth = 1;
    ctx.strokeRect(x - 2, by - 2, 26, 20);
  }
}

// ── Label ────────────────────────────────────────────────
function drawLabel(ctx: CanvasRenderingContext2D, text: string, cx: number, y: number, state: 'working' | 'idle' | 'permission') {
  const max = 20;
  const lbl = text.length > max ? text.slice(0, max - 1) + '…' : text;
  ctx.font = 'bold 7px monospace';
  const tw = ctx.measureText(lbl).width;
  const w = tw + 14, h = 12, lx = cx - w / 2;
  // Background
  px(ctx, lx + 1, y, w - 2, h, 'rgba(30,30,40,0.88)');
  px(ctx, lx, y + 1, w, h - 2, 'rgba(30,30,40,0.88)');
  // Border accent
  const bc = state === 'working' ? '#4ade80' : state === 'permission' ? '#ef4444' : '#6b7280';
  px(ctx, lx + 1, y, w - 2, 1, bc);
  // Dot
  const dc = state === 'working' ? '#4ade80' : state === 'permission' ? '#ef4444' : '#6b7280';
  px(ctx, lx + 4, y + 4, 4, 4, dc);
  // Text
  ctx.fillStyle = '#eee'; ctx.textAlign = 'left';
  ctx.fillText(lbl, lx + 10, y + 9);
}

// ── Main Component ───────────────────────────────────────
export default function PixelOffice() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sessions = useSessionStore((s) => s.sessions);
  const pending = usePermissionStore((s) => s.pending);
  const hiddenIds = useHiddenStore((s) => s.hiddenIds);
  const hideSession = useHiddenStore((s) => s.hide);
  const showAll = useHiddenStore((s) => s.showAll);
  const navigate = useNavigate();
  const [scale, setScale] = useState(2);
  const hitRef = useRef<Hit[]>([]);
  const fRef = useRef(0);
  const rafRef = useRef(0);

  const visibleSessions = sessions.filter((s) => !hiddenIds.has(s.sessionId));
  const hiddenCount = sessions.length - visibleSessions.length;

  // Pending session IDs
  const pendingSessionIds = new Set<string>();
  for (const p of pending) {
    const byId = visibleSessions.find((s) => s.sessionId === p.sessionId);
    if (byId) { pendingSessionIds.add(byId.sessionId); continue; }
    if (p.sessionName && p.sessionName !== 'unknown') {
      const byName = visibleSessions.find((s) => s.displayName.startsWith(p.sessionName.slice(0, 20)));
      if (byName) { pendingSessionIds.add(byName.sessionId); continue; }
    }
    if (p.cwd) {
      const byCwd = visibleSessions.find((s) => s.cwd === p.cwd && s.isWorking);
      if (byCwd) { pendingSessionIds.add(byCwd.sessionId); continue; }
      const folder = p.cwd.split(/[\\/]/).filter(Boolean).pop()?.toLowerCase() ?? '';
      if (folder) {
        const byFolder = visibleSessions.find((s) => s.displayName.toLowerCase().includes(folder) || s.cwd?.toLowerCase().includes(folder));
        if (byFolder) { pendingSessionIds.add(byFolder.sessionId); continue; }
      }
    }
  }

  // 1 desk = 1 session
  const activeSessions = visibleSessions.filter((s) => s.isWorking || pendingSessionIds.has(s.sessionId));
  const idleSessions = visibleSessions.filter((s) => !s.isWorking && !pendingSessionIds.has(s.sessionId));

  function getAgentCount(s: LightSession): number {
    return Math.min((s.toolsUsed?.['Agent'] ?? 0) + (s.toolsUsed?.['Task'] ?? 0), 3);
  }

  // Layout: desk area (left) + break room (right)
  const deskCols = 2;
  const deskRows = Math.max(Math.ceil(activeSessions.length / deskCols), 1);
  const deskTileW = 5; // tiles per desk column
  const deskTileH = 5; // tiles per desk row (desk + chair + person + gap)
  const officeW = deskCols * deskTileW + 3; // +3 for margins and aisle
  const breakW = 8;
  const rw = officeW + breakW + 2;
  const rh = Math.max(deskRows * deskTileH + 4, 14);
  const GW = rw * T, GH = rh * T;
  const breakX = officeW;

  // Desk positions
  const deskPositions: { x: number; y: number }[] = [];
  for (let i = 0; i < activeSessions.length; i++) {
    const col = i % deskCols;
    const row = Math.floor(i / deskCols);
    deskPositions.push({
      x: 1.5 + col * (deskTileW + 0.5),
      y: 2.5 + row * deskTileH,
    });
  }

  // Idle positions in break room
  const idlePositions: { x: number; y: number }[] = [];
  const idleCols = 2;
  for (let i = 0; i < idleSessions.length; i++) {
    const col = i % idleCols;
    const row = Math.floor(i / idleCols);
    idlePositions.push({
      x: breakX + 1.5 + col * 3.5,
      y: 5 + row * 3,
    });
  }

  useEffect(() => {
    const cv = canvasRef.current; if (!cv) return;
    const ctx = cv.getContext('2d'); if (!ctx) return;
    cv.width = GW; cv.height = GH;
    ctx.imageSmoothingEnabled = false;

    let lastTime = 0;
    const FPS_INTERVAL = 1000 / 12;

    function render(timestamp?: number) {
      if (!ctx) return;
      if (timestamp && timestamp - lastTime < FPS_INTERVAL) { rafRef.current = requestAnimationFrame(render); return; }
      lastTime = timestamp || 0;
      const f = fRef.current;
      ctx.clearRect(0, 0, GW, GH);

      // Environment
      drawFloor(ctx, rw, rh, breakX);
      drawWalls(ctx, rw, rh, breakX, f);

      // Break room furniture (static)
      const brx = (breakX + 1) * T;
      drawCoffeeMachine(ctx, brx + 8, 2 * T + 8);
      drawWaterCooler(ctx, brx + 36, 2 * T + 6);
      drawPlant(ctx, brx + 60, 2 * T + 4, 0);
      drawSofa(ctx, brx + 8, (rh - 3) * T);
      drawPlant(ctx, brx + 70, (rh - 3) * T, 1);

      // Office plants (between desk rows)
      if (deskRows > 1) {
        drawPlant(ctx, (officeW - 1) * T, 4 * T, 0);
      }
      drawPlant(ctx, 1 * T + 2, (rh - 2) * T - 8, 1);

      const hits: Hit[] = [];

      // ── Active sessions = desks with people ──
      for (let i = 0; i < activeSessions.length; i++) {
        const sess = activeSessions[i];
        const pos = deskPositions[i];
        if (!pos) continue;
        const dx = pos.x * T;
        const dy = pos.y * T;
        const h = hash(sess.sessionId);
        const hasPerm = pendingSessionIds.has(sess.sessionId);
        const agents = getAgentCount(sess);

        // Chair (behind desk, closer to viewer)
        drawChair(ctx, dx + 20, dy + 30);

        // Person sitting at desk
        drawSittingPerson(ctx, dx + 22, dy + 26, h % 6, (h >> 4) % 8, Math.floor(f / 10) % 2);

        // Desk with monitors
        drawDesk(ctx, dx, dy, true, agents, f, h);

        // Notification bubble for permission
        if (hasPerm) {
          drawNotifBubble(ctx, dx + 22, dy - 18, f);
        }

        // Label
        drawLabel(ctx, sess.displayName, dx + 29, dy + 52, hasPerm ? 'permission' : 'working');
        hits.push({ x: dx - 4, y: dy - 4, w: 68, h: 70, id: sess.sessionId });
      }

      // ── Idle sessions = people in break room ──
      for (let i = 0; i < idleSessions.length; i++) {
        const sess = idleSessions[i];
        const pos = idlePositions[i];
        if (!pos) continue;
        const ix = pos.x * T;
        const iy = pos.y * T;
        const h = hash(sess.sessionId);
        const fo = f + h;

        drawStandingPerson(ctx, ix + 4, iy, h % 6, (h >> 4) % 8, fo);
        drawLabel(ctx, sess.displayName, ix + 10, iy + 28, 'idle');
        hits.push({ x: ix - 2, y: iy - 4, w: T * 2, h: T * 2.5, id: sess.sessionId });
      }

      hitRef.current = hits;
      fRef.current = f + 1;
      rafRef.current = requestAnimationFrame(render);
    }
    render();
    return () => cancelAnimationFrame(rafRef.current);
  }, [GW, GH, activeSessions.length, idleSessions.length, rw, rh, breakX]);

  const onClick = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current; if (!cv) return;
    const r = cv.getBoundingClientRect();
    const mx = (e.clientX - r.left) / scale, my = (e.clientY - r.top) / scale;
    for (const z of hitRef.current) { if (mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h) { navigate(`/sessions/${z.id}`); return; } }
  }, [navigate, scale]);

  const onMove = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current; if (!cv) return;
    const r = cv.getBoundingClientRect();
    const mx = (e.clientX - r.left) / scale, my = (e.clientY - r.top) / scale;
    cv.style.cursor = hitRef.current.some(z => mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h) ? 'pointer' : 'default';
  }, [scale]);

  const onContextMenu = useCallback((e: React.MouseEvent<HTMLCanvasElement>) => {
    const cv = canvasRef.current; if (!cv) return;
    const r = cv.getBoundingClientRect();
    const mx = (e.clientX - r.left) / scale, my = (e.clientY - r.top) / scale;
    for (const z of hitRef.current) {
      if (mx >= z.x && mx <= z.x + z.w && my >= z.y && my <= z.y + z.h) {
        e.preventDefault(); hideSession(z.id); return;
      }
    }
  }, [scale, hideSession]);

  return (
    <div className="pixel-office-canvas-wrapper">
      <div className="pixel-office-toolbar">
        <button onClick={() => setScale(s => Math.min(s + 0.5, 5))} className="pixel-zoom-btn">+</button>
        <button onClick={() => setScale(s => Math.max(s - 0.5, 1.5))} className="pixel-zoom-btn">-</button>
        <span className="pixel-zoom-label">{scale}x</span>
        <span className="pixel-legend">
          <span className="pixel-legend-dot" style={{ background: '#4ade80' }} /> Bureau ({activeSessions.length})
          <span className="pixel-legend-dot" style={{ background: '#6b7280' }} /> Pause ({idleSessions.length})
          {pending.length > 0 && <><span className="pixel-legend-dot" style={{ background: '#ef4444' }} /> Alerte ({pending.length})</>}
        </span>
        {hiddenCount > 0 && (
          <button onClick={showAll} className="pixel-restore-btn">
            {hiddenCount} masquee{hiddenCount > 1 ? 's' : ''} — Restaurer
          </button>
        )}
        <span className="pixel-hint">Clic droit = masquer</span>
      </div>
      {visibleSessions.length === 0 ? (
        <div className="text-gray-500 text-center py-16">
          <div className="text-4xl mb-3">🏢</div>
          <div>Aucune session visible</div>
          {hiddenCount > 0 && (
            <button onClick={showAll} className="mt-3 text-sm text-blue-400 hover:text-blue-300 underline">
              Restaurer les {hiddenCount} session{hiddenCount > 1 ? 's' : ''} masquee{hiddenCount > 1 ? 's' : ''}
            </button>
          )}
        </div>
      ) : (
        <div className="pixel-office-scroll">
          <canvas ref={canvasRef} style={{ width: GW * scale, height: GH * scale, imageRendering: 'pixelated' }} onClick={onClick} onMouseMove={onMove} onContextMenu={onContextMenu} />
        </div>
      )}
    </div>
  );
}

function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return Math.abs(h); }
