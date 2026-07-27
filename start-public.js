/**
 * start-public.js
 * Starts backend + frontend + localtunnel to expose StockManager Pro
 * to the internet (accessible from any PC, any network).
 *
 * Usage: npm run public
 */

import { spawn } from 'child_process';
import os from 'os';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

// ─── Colour helpers ───────────────────────────────────────────────────────────
const c = (t, n) => `\x1b[${n}m${t}\x1b[0m`;
const green  = (t) => c(t, '32');
const cyan   = (t) => c(t, '36');
const yellow = (t) => c(t, '33');
const bold   = (t) => c(t, '1');
const dim    = (t) => c(t, '2');
const red    = (t) => c(t, '31');

function banner(title) {
  const line = '═'.repeat(56);
  console.log(cyan(`\n╔${line}╗`));
  console.log(cyan('║') + bold(` ${title.padEnd(55)}`) + cyan('║'));
  console.log(cyan(`╚${line}╝`));
}

// ─── Get local IP ─────────────────────────────────────────────────────────────
function getLocalIP() {
  const ifaces = os.networkInterfaces();
  for (const name of Object.keys(ifaces)) {
    for (const iface of ifaces[name]) {
      if (iface.family === 'IPv4' && !iface.internal) return iface.address;
    }
  }
  return 'localhost';
}

// ─── Spawn a sub-process with coloured prefix ─────────────────────────────────
function spawnProcess(label, command, args, cwd, colorCode) {
  const prefix = c(`[${label}]`, colorCode);
  const proc = spawn(command, args, { cwd, shell: true, stdio: ['ignore', 'pipe', 'pipe'] });

  proc.stdout.on('data', (d) =>
    d.toString().trim().split('\n').forEach((line) => {
      if (line.trim()) console.log(`${prefix} ${dim(line)}`);
    })
  );
  proc.stderr.on('data', (d) =>
    d.toString().trim().split('\n').forEach((line) => {
      if (line.trim()) console.error(`${prefix} ${dim(line)}`);
    })
  );

  return proc;
}

// ─── Tunnel URL file (read by backend /api/tunnel-url) ────────────────────────
const TUNNEL_FILE = path.join(__dirname, '.tunnel-url');

// ─── Start localtunnel with SSH fallback ──────────────────────────────────────
function startTunnel(port) {
  return new Promise((resolve, reject) => {
    console.log(yellow('\n⏳ Attempting to create public tunnel via localtunnel...'));

    let proc = spawn('npx', ['-y', 'localtunnel', '--port', String(port)], {
      shell: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let done = false;
    let fallbackTimeout = null;

    const tryMatch = (text) => {
      const m = text.match(/https?:\/\/[^\s]+\.loca\.lt/);
      if (m && !done) {
        done = true;
        clearTimeout(fallbackTimeout);
        resolve({ url: m[0], proc });
      }
    };

    proc.stdout.on('data', (d) => tryMatch(d.toString()));
    proc.stderr.on('data', (d) => tryMatch(d.toString()));
    proc.on('exit', (code) => {
      if (!done) {
        clearTimeout(fallbackTimeout);
        startFallback();
      }
    });

    // If localtunnel doesn't respond in 15 seconds, try SSH fallback
    fallbackTimeout = setTimeout(() => {
      if (!done) {
        console.log(yellow('⚠️  Localtunnel slow/down. Trying fallback tunnel (SSH)...'));
        try { proc.kill('SIGTERM'); } catch (e) {}
        startFallback();
      }
    }, 15000);

    function startFallback() {
      console.log(yellow('⏳ Starting SSH tunnel to localhost.run (no setup/account needed)...'));
      // Using Windows OpenSSH client to create a secure tunnel
      const sshProc = spawn('ssh', [
        '-o', 'StrictHostKeyChecking=no',
        '-o', 'UserKnownHostsFile=NUL',
        '-R', `80:localhost:${port}`,
        'nokey@localhost.run'
      ], {
        shell: true,
        stdio: ['ignore', 'pipe', 'pipe'],
      });

      const tryMatchSsh = (text) => {
        const m = text.match(/https?:\/\/[^\s]+\.lhr\.(life|run)/);
        if (m && !done) {
          done = true;
          resolve({ url: m[0], proc: sshProc });
        }
      };

      sshProc.stdout.on('data', (d) => {
        const text = d.toString();
        // Log ssh output if it contains warnings/info
        if (text.includes('authenticated') || text.includes('tunneled')) {
          console.log(dim(`[SSH] ${text.trim()}`));
        }
        tryMatchSsh(text);
      });
      sshProc.stderr.on('data', (d) => {
        const text = d.toString();
        tryMatchSsh(text);
      });
      
      sshProc.on('exit', (code) => {
        if (!done) {
          reject(new Error(`Public tunnel failed (SSH exited with code ${code}).`));
        }
      });

      // Timeout for ssh fallback
      setTimeout(() => {
        if (!done) {
          try { sshProc.kill('SIGTERM'); } catch (e) {}
          reject(new Error('Tunnel creation timed out (both localtunnel & SSH).'));
        }
      }, 15000);
    }
  });
}

// ─── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  banner('StockManager Pro — Public Internet Mode 🌐');

  const backendDir  = path.join(__dirname, 'backend');
  const frontendDir = path.join(__dirname, 'frontend');
  const FRONTEND_PORT = 5173;
  const BACKEND_PORT  = 5000;
  const localIP = getLocalIP();

  // 1. Start backend
  console.log(green('\n▶  Starting backend...'));
  const backendProc = spawnProcess('Backend ', 'node', ['src/index.js'], backendDir, '35');
  await new Promise((r) => setTimeout(r, 2000));

  // 2. Start frontend dev server
  console.log(green('▶  Starting frontend...'));
  const frontendProc = spawnProcess('Frontend', 'npm', ['run', 'dev'], frontendDir, '34');
  await new Promise((r) => setTimeout(r, 4000));

  // 3. Start localtunnel
  let tunnelUrl = null;
  let tunnelProc = null;
  try {
    const result = await startTunnel(FRONTEND_PORT);
    tunnelUrl  = result.url;
    tunnelProc = result.proc;
    fs.writeFileSync(TUNNEL_FILE, tunnelUrl, 'utf8');

    tunnelProc.on('exit', () => {
      console.log(yellow('\n⚠️  Tunnel disconnected. Run `npm run public` again to reconnect.'));
      if (fs.existsSync(TUNNEL_FILE)) fs.unlinkSync(TUNNEL_FILE);
    });

    // ── Show the share info ──
    banner('✅  App is LIVE — Share These Links');
    console.log('');
    console.log(bold('  🌐  PUBLIC  (works from ANY network, anywhere in the world):'));
    console.log(`      ${cyan(tunnelUrl)}`);
    console.log('');
    console.log(bold('  📡  LOCAL   (same Wi-Fi only):'));
    console.log(`      http://${localIP}:${FRONTEND_PORT}`);
    console.log('');
    console.log(bold('  📱  QR Code for public link:'));
    console.log(`      https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(tunnelUrl)}`);
    console.log('');
    console.log(dim('  ℹ   The public link works from a mobile, another city, or any device.'));
    console.log(dim('  ℹ   If a "Tunnel password" page appears, enter your IP as password:'));
    console.log(dim(`      Password = ${localIP}`));
    console.log(dim('  ℹ   The "Share & Access" tab inside the app shows the QR code too.'));
    console.log(dim('\n  Press Ctrl + C to stop everything.\n'));

  } catch (err) {
    console.error(red(`\n✗  Could not start public tunnel: ${err.message}`));
    console.log(yellow('   Running in local-only mode.'));
    console.log(`\n   Local: http://${localIP}:${FRONTEND_PORT}\n`);
  }

  // ── Graceful shutdown ──
  const shutdown = () => {
    console.log(yellow('\n\n🛑 Stopping all servers...'));
    backendProc.kill('SIGTERM');
    frontendProc.kill('SIGTERM');
    if (tunnelProc) tunnelProc.kill('SIGTERM');
    if (fs.existsSync(TUNNEL_FILE)) fs.unlinkSync(TUNNEL_FILE);
    process.exit(0);
  };

  process.on('SIGINT',  shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((e) => { console.error(e); process.exit(1); });
