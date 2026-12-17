import { execSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const raiaDir = path.join(rootDir, 'apps', 'raia');
const mainPort = process.env.PORT || '3000';
const raiaPort = process.env.RAIA_PORT || '3002';

const children = [];

function shutdown(signal) {
  for (const child of children) {
    try {
      child.kill(signal);
    } catch {
      // ignore
    }
  }
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

const raiaDbUrl =
  process.env.RAIA_DATABASE_URL && process.env.RAIA_DATABASE_URL.startsWith('file:')
    ? process.env.RAIA_DATABASE_URL
    : 'file:./dev.db';

const mainDbUrl =
  process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('file:')
    ? process.env.DATABASE_URL
    : 'file:./dev.db';

if (fs.existsSync(path.join(raiaDir, '.next'))) {
  const raiaEnv = {
    ...process.env,
    DATABASE_URL: raiaDbUrl,
    PORT: raiaPort,
    HOSTNAME: '127.0.0.1',
    SAPCOD_BRIDGE_ORIGIN: `http://127.0.0.1:${mainPort}`,
  };

  try {
    execSync('node scripts/hostinger-bootstrap.mjs --phase=start', {
      cwd: raiaDir,
      env: raiaEnv,
      stdio: 'inherit',
    });
  } catch (err) {
    console.warn('⚠️ apps/raia bootstrap warning:', err instanceof Error ? err.message : err);
  }

  const raiaNextBin = path.join(raiaDir, 'node_modules', 'next', 'dist', 'bin', 'next');
  const raiaProc = fs.existsSync(raiaNextBin)
    ? spawn(process.execPath, [raiaNextBin, 'start', '-p', raiaPort, '-H', '127.0.0.1'], {
        cwd: raiaDir,
        env: raiaEnv,
        stdio: 'inherit',
      })
    : spawn('npx', ['next', 'start', '-p', raiaPort, '-H', '127.0.0.1'], {
        cwd: raiaDir,
        env: raiaEnv,
        stdio: 'inherit',
      });

  raiaProc.on('exit', (code) => {
    console.warn(`⚠️ apps/raia exited with code ${code}`);
  });
  children.push(raiaProc);
} else {
  console.warn('⚠️ apps/raia/.next not found; skipping RAIA child process.');
}

const mainNextBin = path.join(rootDir, 'node_modules', 'next', 'dist', 'bin', 'next');
const mainEnv = {
  ...process.env,
  DATABASE_URL: mainDbUrl,
  RAIA_DEMO_ORIGIN: process.env.RAIA_DEMO_ORIGIN || `http://127.0.0.1:${raiaPort}`,
};

const mainProc = fs.existsSync(mainNextBin)
  ? spawn(process.execPath, [mainNextBin, 'start', '-p', mainPort], {
      cwd: rootDir,
      env: mainEnv,
      stdio: 'inherit',
    })
  : spawn('npx', ['next', 'start', '-p', mainPort], {
      cwd: rootDir,
      env: mainEnv,
      stdio: 'inherit',
    });

mainProc.on('exit', (code) => {
  shutdown('SIGTERM');
  process.exit(code ?? 0);
});

children.push(mainProc);
