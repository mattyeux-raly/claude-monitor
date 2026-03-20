import express from 'express';
import cors from 'cors';
import http from 'http';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { PORT } from './config.js';
import { initSessionStore, getAllSessions, getStats } from './session-store.js';
import { initWsHub, broadcast, setInitDataProvider } from './ws-hub.js';
import { startWatcher } from './watcher.js';
import { getPendingPermissions, getPendingCount } from './permission-queue.js';
import sessionsRouter from './routes/sessions.js';
import permissionRouter from './routes/permission.js';
import statsRouter from './routes/stats.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();

app.use(cors());
app.use(express.json());

// ── Authentication ──────────────────────────────────────
// Set AUTH_PASSWORD env var to enable password protection
// e.g. AUTH_PASSWORD=monmotdepasse npm run start:tunnel
const AUTH_PASSWORD = process.env.AUTH_PASSWORD || '';
const AUTH_ENABLED = AUTH_PASSWORD.length > 0;

// In-memory session tokens (valid for 24h)
const authTokens = new Map<string, number>();

function isAuthenticated(req: express.Request): boolean {
  if (!AUTH_ENABLED) return true;

  // Check bearer token (for API/WebSocket)
  const authHeader = req.headers.authorization;
  if (authHeader?.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    const expires = authTokens.get(token);
    if (expires && expires > Date.now()) return true;
  }

  // Check cookie
  const cookies = req.headers.cookie?.split(';').reduce((acc, c) => {
    const [k, v] = c.trim().split('=');
    acc[k] = v;
    return acc;
  }, {} as Record<string, string>) || {};

  const token = cookies['cm_auth'];
  if (token) {
    const expires = authTokens.get(token);
    if (expires && expires > Date.now()) return true;
  }

  return false;
}

// Login page
const LOGIN_HTML = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Claude Monitor - Login</title>
<style>
  * { margin:0; padding:0; box-sizing:border-box; }
  body { background:#111; color:#eee; font-family:system-ui; display:flex; align-items:center; justify-content:center; min-height:100vh; }
  .card { background:#1a1a24; border:1px solid #333; border-radius:12px; padding:2rem; width:320px; text-align:center; }
  h1 { font-size:1.2rem; margin-bottom:0.5rem; }
  p { font-size:0.8rem; color:#888; margin-bottom:1.5rem; }
  input { width:100%; padding:0.6rem; background:#222; border:1px solid #444; border-radius:6px; color:#eee; font-size:0.9rem; margin-bottom:1rem; }
  input:focus { outline:none; border-color:#4ade80; }
  button { width:100%; padding:0.6rem; background:#4ade80; color:#111; border:none; border-radius:6px; font-weight:bold; cursor:pointer; font-size:0.9rem; }
  button:hover { background:#3bce70; }
  .err { color:#ef4444; font-size:0.75rem; margin-bottom:0.5rem; display:none; }
  .logo { font-size:2rem; margin-bottom:0.5rem; }
</style></head>
<body><div class="card">
  <div class="logo">🏢</div>
  <h1>Claude Monitor</h1>
  <p>Acces protege par mot de passe</p>
  <div class="err" id="err">Mot de passe incorrect</div>
  <form id="f"><input type="password" name="password" placeholder="Mot de passe" autofocus autocomplete="current-password">
  <button type="submit">Se connecter</button></form>
</div>
<script>
document.getElementById('f').onsubmit=async(e)=>{e.preventDefault();
  const r=await fetch('/api/auth/login',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:e.target.password.value})});
  if(r.ok){window.location.reload();}else{document.getElementById('err').style.display='block';}};
</script></body></html>`;

// Auth routes (always accessible)
app.post('/api/auth/login', (req, res) => {
  const { password } = req.body;
  if (password === AUTH_PASSWORD) {
    const token = crypto.randomBytes(32).toString('hex');
    authTokens.set(token, Date.now() + 24 * 60 * 60 * 1000); // 24h
    res.cookie('cm_auth', token, { httpOnly: true, maxAge: 24 * 60 * 60 * 1000, sameSite: 'lax' });
    res.json({ ok: true, token });
  } else {
    res.status(401).json({ error: 'Invalid password' });
  }
});

// Permission endpoint is exempt from auth (hook needs access)
app.use('/api/permission', permissionRouter);

// Auth middleware for everything else
app.use((req, res, next) => {
  if (!AUTH_ENABLED) return next();

  // Always allow the login page and auth endpoint
  if (req.path === '/api/auth/login') return next();

  if (!isAuthenticated(req)) {
    // Return login page for HTML requests
    if (req.accepts('html')) {
      return res.type('html').send(LOGIN_HTML);
    }
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
});

// API routes (protected)
app.use('/api', sessionsRouter);
app.use('/api', statsRouter);

// Serve built frontend in production
const distPath = path.join(__dirname, '..', 'dist');
if (fs.existsSync(distPath)) {
  app.use(express.static(distPath));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'));
  });
}

const server = http.createServer(app);

// Initialize
initSessionStore();
initWsHub(server);
setInitDataProvider(() => ({
  sessions: getAllSessions(),
  stats: getStats(),
  pendingPermissions: getPendingPermissions(),
}));
startWatcher();

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[server] Claude Monitor running on http://localhost:${PORT}`);
  console.log(`[server] WebSocket on ws://localhost:${PORT}/api/ws`);
  if (AUTH_ENABLED) {
    console.log(`[server] Password protection ENABLED`);
  } else {
    console.log(`[server] No password set (local access only). Set AUTH_PASSWORD to protect.`);
  }
});
