import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

function rmDirSafe(dirPath) {
  try {
    if (fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch {
    // non-fatal
  }
}

const rootDbUrl =
  process.env.DATABASE_URL && process.env.DATABASE_URL.startsWith('file:')
    ? process.env.DATABASE_URL
    : 'file:./dev.db';

const buildEnv = {
  ...process.env,
  DATABASE_URL: rootDbUrl,
};

console.log(`🗄️ Using SQLite DATABASE_URL for root build: ${rootDbUrl}`);
execSync('npx prisma generate', { stdio: 'inherit', env: buildEnv });

try {
  execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit', env: buildEnv });
} catch {
  console.warn('⚠️ Root prisma db push skipped or non-fatal.');
}

execSync('npx next build', { stdio: 'inherit', env: buildEnv });

// Prune build caches to save Hostinger disk space & inodes
rmDirSafe(path.join(process.cwd(), '.next', 'cache'));
rmDirSafe(path.join(process.cwd(), 'node_modules', '.cache'));

execSync('node scripts/raia-build.mjs', { stdio: 'inherit', env: buildEnv });
