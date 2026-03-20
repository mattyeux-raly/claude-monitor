import localtunnel from 'localtunnel';
import { PORT } from './config.js';

const SUBDOMAIN = process.env.TUNNEL_SUBDOMAIN || '';

async function startTunnel() {
  console.log('[tunnel] Opening tunnel to localhost:' + PORT + '...');

  const opts: { port: number; subdomain?: string } = { port: PORT };
  if (SUBDOMAIN) opts.subdomain = SUBDOMAIN;

  const tunnel = await localtunnel(opts);

  console.log('');
  console.log('╔══════════════════════════════════════════════════════════════╗');
  console.log('║  🏢 Claude Monitor - Acces distant                          ║');
  console.log('╠══════════════════════════════════════════════════════════════╣');
  console.log(`║  URL publique: ${tunnel.url.padEnd(44)} ║`);
  console.log('║                                                              ║');
  console.log('║  Partagez cette URL pour donner acces au dashboard.          ║');
  if (process.env.AUTH_PASSWORD) {
    console.log('║  🔒 Protege par mot de passe                                ║');
  } else {
    console.log('║  ⚠️  Pas de mot de passe ! Ajoutez AUTH_PASSWORD            ║');
  }
  console.log('╚══════════════════════════════════════════════════════════════╝');
  console.log('');

  tunnel.on('close', () => {
    console.log('[tunnel] Tunnel closed');
    process.exit(0);
  });

  tunnel.on('error', (err: Error) => {
    console.error('[tunnel] Error:', err.message);
  });

  // Keep alive
  process.on('SIGINT', () => {
    tunnel.close();
    process.exit(0);
  });
}

startTunnel().catch((err) => {
  console.error('[tunnel] Failed to start:', err.message);
  process.exit(1);
});
