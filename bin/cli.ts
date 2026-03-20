#!/usr/bin/env node
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { execSync, spawn } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CLAUDE_DIR = path.join(os.homedir(), '.claude');
const SETTINGS_FILE = path.join(CLAUDE_DIR, 'settings.json');
const HOOK_SRC = path.join(ROOT, 'hook', 'permission-hook.js');

// ── Colors ──────────────────────────────────────────
const c = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
};

function logo() {
  console.log('');
  console.log(`${c.cyan}${c.bold}  ╔══════════════════════════════════════╗${c.reset}`);
  console.log(`${c.cyan}${c.bold}  ║  🏢  Claude Monitor                 ║${c.reset}`);
  console.log(`${c.cyan}${c.bold}  ║  Pixel art dashboard for Claude Code ║${c.reset}`);
  console.log(`${c.cyan}${c.bold}  ╚══════════════════════════════════════╝${c.reset}`);
  console.log('');
}

function help() {
  logo();
  console.log(`${c.bold}Usage:${c.reset}  claude-monitor ${c.dim}[command]${c.reset}`);
  console.log('');
  console.log(`${c.bold}Commands:${c.reset}`);
  console.log(`  ${c.green}start${c.reset}        Lancer le dashboard ${c.dim}(defaut)${c.reset}`);
  console.log(`  ${c.green}setup${c.reset}        Installer le hook de permissions dans Claude Code`);
  console.log(`  ${c.green}share${c.reset}        Ouvrir un tunnel public pour acces distant`);
  console.log(`  ${c.green}status${c.reset}       Verifier la configuration`);
  console.log(`  ${c.green}help${c.reset}         Afficher cette aide`);
  console.log('');
  console.log(`${c.bold}Options:${c.reset}`);
  console.log(`  ${c.yellow}--port${c.reset} ${c.dim}<n>${c.reset}       Port du serveur ${c.dim}(defaut: 3456)${c.reset}`);
  console.log(`  ${c.yellow}--password${c.reset} ${c.dim}<s>${c.reset}   Proteger par mot de passe`);
  console.log(`  ${c.yellow}--open${c.reset}           Ouvrir le navigateur automatiquement`);
  console.log('');
  console.log(`${c.bold}Exemples:${c.reset}`);
  console.log(`  ${c.dim}$${c.reset} npx claude-monitor`);
  console.log(`  ${c.dim}$${c.reset} npx claude-monitor setup`);
  console.log(`  ${c.dim}$${c.reset} npx claude-monitor share --password secret123`);
  console.log('');
}

// ── Setup: install the permission hook ──────────────
function setup() {
  logo();
  console.log(`${c.bold}📋 Configuration du hook de permissions...${c.reset}\n`);

  // Check Claude dir exists
  if (!fs.existsSync(CLAUDE_DIR)) {
    console.log(`${c.red}✗${c.reset} Dossier ${CLAUDE_DIR} introuvable.`);
    console.log(`  Lancez d'abord Claude Code au moins une fois.\n`);
    process.exit(1);
  }

  // Check hook file exists
  if (!fs.existsSync(HOOK_SRC)) {
    console.log(`${c.red}✗${c.reset} Fichier hook introuvable: ${HOOK_SRC}`);
    process.exit(1);
  }

  // Read or create settings.json
  let settings: any = {};
  if (fs.existsSync(SETTINGS_FILE)) {
    try {
      settings = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'));
      console.log(`${c.green}✓${c.reset} Fichier settings.json trouve`);
    } catch {
      console.log(`${c.yellow}⚠${c.reset} settings.json corrompu, creation d'un nouveau`);
      settings = {};
    }
  } else {
    console.log(`${c.yellow}⚠${c.reset} Pas de settings.json, creation...`);
  }

  // Build the hook command — use node with absolute path
  const hookPath = HOOK_SRC.replace(/\\/g, '/');
  const hookCommand = `node "${hookPath}"`;

  // Add hook config
  if (!settings.hooks) settings.hooks = {};
  settings.hooks.PermissionRequest = [{
    matcher: '',
    hooks: [{
      type: 'command',
      command: hookCommand,
    }],
  }];

  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2), 'utf-8');
  console.log(`${c.green}✓${c.reset} Hook PermissionRequest installe`);
  console.log(`  ${c.dim}→ ${hookCommand}${c.reset}`);

  console.log(`\n${c.green}${c.bold}✅ Configuration terminee !${c.reset}`);
  console.log(`\n${c.dim}Quand Claude Code demandera une permission,`);
  console.log(`elle apparaitra dans le dashboard pour approbation a distance.${c.reset}\n`);
}

// ── Status: check everything is configured ──────────
function status() {
  logo();
  console.log(`${c.bold}🔍 Verification de la configuration...${c.reset}\n`);

  // Check Claude dir
  const claudeOk = fs.existsSync(CLAUDE_DIR);
  console.log(`${claudeOk ? c.green + '✓' : c.red + '✗'}${c.reset} Dossier ~/.claude ${claudeOk ? 'trouve' : 'INTROUVABLE'}`);

  // Check projects dir
  const projDir = path.join(CLAUDE_DIR, 'projects');
  const projOk = fs.existsSync(projDir);
  console.log(`${projOk ? c.green + '✓' : c.yellow + '⚠'}${c.reset} Dossier projects ${projOk ? 'trouve' : 'pas encore cree'}`);

  // Count sessions
  if (projOk) {
    let count = 0;
    const walk = (dir: string) => {
      for (const f of fs.readdirSync(dir)) {
        const fp = path.join(dir, f);
        if (fs.statSync(fp).isDirectory()) walk(fp);
        else if (f.endsWith('.jsonl')) count++;
      }
    };
    try { walk(projDir); } catch {}
    console.log(`  ${c.dim}→ ${count} session(s) JSONL trouvee(s)${c.reset}`);
  }

  // Check hook
  let hookOk = false;
  if (fs.existsSync(SETTINGS_FILE)) {
    try {
      const s = JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'));
      hookOk = !!s?.hooks?.PermissionRequest;
    } catch {}
  }
  console.log(`${hookOk ? c.green + '✓' : c.yellow + '⚠'}${c.reset} Hook PermissionRequest ${hookOk ? 'configure' : 'NON configure → lancez "claude-monitor setup"'}`);

  // Check port
  console.log(`${c.green}✓${c.reset} Port serveur: 3456`);

  console.log('');
}

// ── Start: launch the server ────────────────────────
function start(port: number, password: string, shouldOpen: boolean) {
  logo();

  // Check if dist exists, build if not
  const distPath = path.join(ROOT, 'dist');
  if (!fs.existsSync(distPath)) {
    console.log(`${c.yellow}⚠${c.reset} Frontend non compile, build en cours...`);
    try {
      execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
      console.log(`${c.green}✓${c.reset} Build termine\n`);
    } catch {
      console.log(`${c.red}✗${c.reset} Erreur lors du build\n`);
      process.exit(1);
    }
  }

  const env: Record<string, string> = { ...process.env as any };
  if (password) env.AUTH_PASSWORD = password;
  if (port !== 3456) env.PORT = String(port);

  console.log(`${c.green}▶${c.reset} Lancement du serveur sur ${c.cyan}http://localhost:${port}${c.reset}`);
  if (password) console.log(`${c.green}🔒${c.reset} Protege par mot de passe`);
  console.log(`${c.dim}   Ctrl+C pour arreter${c.reset}\n`);

  // Open browser
  if (shouldOpen) {
    const url = `http://localhost:${port}/office`;
    try {
      if (process.platform === 'win32') execSync(`start ${url}`, { stdio: 'ignore' });
      else if (process.platform === 'darwin') execSync(`open ${url}`, { stdio: 'ignore' });
      else execSync(`xdg-open ${url}`, { stdio: 'ignore' });
    } catch {}
  }

  const server = spawn('node', ['--import', 'tsx', path.join(ROOT, 'server', 'index.ts')], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });

  server.on('exit', (code) => process.exit(code ?? 0));
  process.on('SIGINT', () => { server.kill(); process.exit(0); });
}

// ── Share: start + tunnel ───────────────────────────
function share(port: number, password: string) {
  logo();

  // Build if needed
  const distPath = path.join(ROOT, 'dist');
  if (!fs.existsSync(distPath)) {
    console.log(`${c.yellow}⚠${c.reset} Build en cours...`);
    try {
      execSync('npm run build', { cwd: ROOT, stdio: 'inherit' });
    } catch {
      console.log(`${c.red}✗${c.reset} Erreur build`);
      process.exit(1);
    }
  }

  const env: Record<string, string> = { ...process.env as any };
  if (password) env.AUTH_PASSWORD = password;

  // Start server
  const server = spawn('node', ['--import', 'tsx', path.join(ROOT, 'server', 'index.ts')], {
    cwd: ROOT,
    env,
    stdio: 'inherit',
  });

  // Start tunnel after a short delay
  setTimeout(() => {
    const tunnel = spawn('node', ['--import', 'tsx', path.join(ROOT, 'server', 'tunnel.ts')], {
      cwd: ROOT,
      env,
      stdio: 'inherit',
    });

    tunnel.on('exit', () => { server.kill(); process.exit(0); });
  }, 2000);

  process.on('SIGINT', () => { server.kill(); process.exit(0); });
}

// ── Parse args ──────────────────────────────────────
const args = process.argv.slice(2);
const command = args.find(a => !a.startsWith('--')) || 'start';

function getFlag(name: string): string | undefined {
  const idx = args.indexOf(`--${name}`);
  if (idx >= 0 && idx + 1 < args.length) return args[idx + 1];
  return undefined;
}
const hasFlag = (name: string) => args.includes(`--${name}`);

const port = parseInt(getFlag('port') || '3456', 10);
const password = getFlag('password') || '';
const shouldOpen = hasFlag('open');

switch (command) {
  case 'help':
  case '--help':
  case '-h':
    help();
    break;
  case 'setup':
    setup();
    break;
  case 'status':
    status();
    break;
  case 'start':
    start(port, password, shouldOpen);
    break;
  case 'share':
    share(port, password);
    break;
  default:
    console.log(`${c.red}Commande inconnue: ${command}${c.reset}\n`);
    help();
    process.exit(1);
}
