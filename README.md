# 🏢 Claude Monitor

**Dashboard pixel art pour surveiller vos sessions Claude Code en temps reel.**

Chaque session = un bureau avec un agent assis devant ses ecrans. Les sub-agents apparaissent comme des moniteurs supplementaires. Approuvez ou refusez les permissions a distance.

![Claude Monitor](https://img.shields.io/badge/Claude_Code-Monitor-4ade80?style=flat-square)

## Installation rapide

```bash
# Cloner le repo
git clone https://github.com/VOTRE_USER/claude-monitor.git
cd claude-monitor

# Installer les dependances
npm install

# Configurer le hook de permissions (une seule fois)
npx tsx bin/cli.ts setup

# Lancer le dashboard
npx tsx bin/cli.ts start --open
```

## Commandes

| Commande | Description |
|---|---|
| `npx tsx bin/cli.ts start` | Lancer le dashboard en local |
| `npx tsx bin/cli.ts setup` | Installer le hook dans Claude Code |
| `npx tsx bin/cli.ts status` | Verifier la configuration |
| `npx tsx bin/cli.ts share` | Ouvrir un tunnel pour acces distant |
| `npx tsx bin/cli.ts help` | Afficher l'aide |

## Options

```bash
# Changer le port
npx tsx bin/cli.ts start --port 8080

# Proteger par mot de passe
npx tsx bin/cli.ts start --password monsecret

# Ouvrir le navigateur automatiquement
npx tsx bin/cli.ts start --open

# Partager a distance avec mot de passe
npx tsx bin/cli.ts share --password monsecret
```

## Comment ca marche

```
Sessions Claude Code (sur votre machine)
    |
    +-- Fichiers JSONL ~/.claude/ --> Watcher --> Parse en temps reel
    |
    +-- Hook PermissionRequest --> POST /api/permission (long-poll)
    |
    v
  Dashboard (localhost:3456)
    +-- Vue "Bureau" : pixel art interactif
    +-- Vue "Dashboard" : stats, couts, tokens
    +-- Vue "Permissions" : approuver/refuser a distance
    +-- WebSocket : mise a jour instantanee
```

### Le hook de permissions

Quand Claude Code demande une permission (executer une commande, modifier un fichier...), au lieu de vous l'afficher dans le terminal :

1. Le hook envoie la demande au dashboard
2. Vous voyez une bulle rouge d'alerte sur l'agent concerne
3. Vous cliquez "Approuver" ou "Refuser"
4. Claude Code recoit la reponse et continue (ou s'arrete)

## Acces distant

```bash
# Lancer avec tunnel public
npx tsx bin/cli.ts share --password secret123

# Resultat :
# URL publique: https://xxx.loca.lt
# Partagez cette URL !
```

Le serveur reste sur votre machine (il a besoin d'acceder a `~/.claude/`). Le tunnel cree juste un pont HTTPS vers votre localhost.

## Dev mode

```bash
# Hot reload (frontend + backend)
npm run dev

# Frontend: http://localhost:5174
# Backend:  http://localhost:3456
```

## Stack

- **Backend** : Express + WebSocket + chokidar
- **Frontend** : React + Vite + Tailwind + Zustand + Recharts
- **Pixel Art** : Canvas 2D, 16px tiles, 12 FPS
- **Tunnel** : localtunnel

## Pages

- `/office` — Vue pixel art interactive (Claude HQ)
- `/` — Dashboard stats (couts, tokens, sessions)
- `/permissions` — File d'attente des permissions
- `/sessions/:id` — Detail d'une session (logs, outils, fichiers)
