#!/usr/bin/env node
// Claude Code PermissionRequest hook
// Reads JSON from stdin, POSTs to monitor backend, waits for dashboard decision

const http = require('http');
const fs = require('fs');

const MONITOR_URL = 'http://127.0.0.1:3456/api/permission';
const TIMEOUT = 120000;

// Read all stdin
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (chunk) => { input += chunk; });
process.stdin.on('end', () => {
  // Debug log
  try {
    const logLine = `${new Date().toISOString()} Hook.js received: ${input.slice(0, 300)}\n`;
    fs.appendFileSync('C:/Users/duthe/AppData/Local/Temp/claude-hook-js.log', logLine);
  } catch (_) {}

  // POST to monitor backend
  const url = new URL(MONITOR_URL);
  const options = {
    hostname: url.hostname,
    port: url.port,
    path: url.pathname,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(input),
    },
    timeout: TIMEOUT,
  };

  const req = http.request(options, (res) => {
    let body = '';
    res.setEncoding('utf8');
    res.on('data', (chunk) => { body += chunk; });
    res.on('end', () => {
      try {
        fs.appendFileSync('C:/Users/duthe/AppData/Local/Temp/claude-hook-js.log',
          `${new Date().toISOString()} Hook.js response: ${body}\n`);
      } catch (_) {}

      try {
        const json = JSON.parse(body);
        if (json.decision === 'approved') {
          const output = JSON.stringify({
            hookSpecificOutput: {
              hookEventName: 'PermissionRequest',
              decision: { behavior: 'allow' }
            }
          });
          process.stdout.write(output + '\n');
          process.exit(0);
        } else if (json.decision === 'denied') {
          const output = JSON.stringify({
            hookSpecificOutput: {
              hookEventName: 'PermissionRequest',
              decision: { behavior: 'deny', message: 'Refusé depuis le dashboard Claude Monitor' }
            }
          });
          process.stdout.write(output + '\n');
          process.exit(0);
        } else {
          // Unknown decision, let Claude show native prompt
          process.exit(1);
        }
      } catch (e) {
        // Parse error, let Claude show native prompt
        process.exit(1);
      }
    });
  });

  req.on('error', () => {
    // Server not running, let Claude show native prompt
    process.exit(1);
  });

  req.on('timeout', () => {
    req.destroy();
    process.exit(1);
  });

  req.write(input);
  req.end();
});
