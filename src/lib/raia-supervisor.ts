import fs from 'node:fs';
import net from 'node:net';
import path from 'node:path';
import { execSync, spawn, type ChildProcess } from 'node:child_process';

interface RaiaSupervisorState {
  started: boolean;
  child?: ChildProcess;
  logs: string[];
}

const g = globalThis as unknown as { __raiaSupervisor?: RaiaSupervisorState };

function getState(): RaiaSupervisorState {
  if (!g.__raiaSupervisor) {
    g.__raiaSupervisor = { started: false, logs: [] };
  }
  return g.__raiaSupervisor;
}

function appendLog(line: string) {
  const state = getState();
  state.logs.push(`[${new Date().toISOString()}] ${line}`);
  if (state.logs.length > 50) {
    state.logs.splice(0, state.logs.length - 50);
  }
}

function isPortOpen(port: number, host = '127.0.0.1'): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(800);
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
    socket.once('error', () => {
      socket.destroy();
      resolve(false);
    });
    socket.connect(port, host);
  });
}

export async function ensureRaiaServerStarted(): Promise<void> {
  const state = getState();
  if (state.started) return;

  const raiaPort = parseInt(process.env.RAIA_PORT || '3002', 10);
  const alreadyOpen = await isPortOpen(raiaPort, '127.0.0.1');
  if (alreadyOpen) {
    state.started = true;
    appendLog(`Port ${raiaPort} already active.`);
    return;
  }

  const rootDir = process.cwd();
  const raiaDir = path.join(rootDir, 'apps', 'raia');
  if (!fs.existsSync(path.join(raiaDir, '.next'))) {
    appendLog('apps/raia/.next missing; cannot start RAIA server.');
    return;
  }

  state.started = true;
  const mainPort = process.env.PORT || '3000';
  const raiaDbUrl =
    process.env.RAIA_DATABASE_URL && process.env.RAIA_DATABASE_URL.startsWith('file:')
      ? process.env.RAIA_DATABASE_URL
      : 'file:./dev.db';

  const raiaEnv = {
    ...process.env,
    DATABASE_URL: raiaDbUrl,
    PORT: String(raiaPort),
    HOSTNAME: '127.0.0.1',
    SAPCOD_BRIDGE_ORIGIN: process.env.SAPCOD_BRIDGE_ORIGIN || `http://127.0.0.1:${mainPort}`,
  };

  try {
    appendLog('Running apps/raia hostinger-bootstrap...');
    execSync('node scripts/hostinger-bootstrap.mjs --phase=start', {
      cwd: raiaDir,
      env: raiaEnv,
      stdio: 'pipe',
    });
    appendLog('apps/raia bootstrap completed.');
  } catch (err) {
    appendLog(`Bootstrap warning: ${err instanceof Error ? err.message : String(err)}`);
  }

  const raiaNextBin = path.join(raiaDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const cmd = fs.existsSync(raiaNextBin) ? process.execPath : 'npx';
  const args = fs.existsSync(raiaNextBin)
    ? [raiaNextBin, 'start', '-p', String(raiaPort), '-H', '127.0.0.1']
    : ['next', 'start', '-p', String(raiaPort), '-H', '127.0.0.1'];

  appendLog(`Spawning apps/raia on 127.0.0.1:${raiaPort}...`);
  const child = spawn(cmd, args, {
    cwd: raiaDir,
    env: raiaEnv,
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  child.stdout?.on('data', (chunk) => appendLog(`STDOUT: ${String(chunk).trim()}`));
  child.stderr?.on('data', (chunk) => appendLog(`STDERR: ${String(chunk).trim()}`));
  child.on('exit', (code) => {
    appendLog(`apps/raia exited with code ${code}`);
    state.started = false;
  });

  state.child = child;
}

export async function getRaiaSupervisorStatus() {
  const raiaPort = parseInt(process.env.RAIA_PORT || '3002', 10);
  const open = await isPortOpen(raiaPort, '127.0.0.1');
  let httpStatus: number | null = null;
  if (open) {
    try {
      const res = await fetch(`http://127.0.0.1:${raiaPort}/raia`, {
        signal: AbortSignal.timeout(2500),
      });
      httpStatus = res.status;
    } catch {
      httpStatus = null;
    }
  }
  return {
    port: raiaPort,
    portOpen: open,
    httpStatus,
    logs: getState().logs,
  };
}
