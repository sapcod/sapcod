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

const raiaDir = path.join(process.cwd(), 'apps', 'raia');

if (!fs.existsSync(path.join(raiaDir, 'package.json'))) {
  console.log('ℹ️ apps/raia not found, skipping RAIA build.');
  process.exit(0);
}

const raiaDbUrl =
  process.env.RAIA_DATABASE_URL && process.env.RAIA_DATABASE_URL.startsWith('file:')
    ? process.env.RAIA_DATABASE_URL
    : 'file:./dev.db';

const raiaEnv = {
  ...process.env,
  DATABASE_URL: raiaDbUrl,
};

console.log('📦 Installing apps/raia dependencies...');
execSync('npm install --no-audit --no-fund --legacy-peer-deps', {
  cwd: raiaDir,
  stdio: 'inherit',
  env: raiaEnv,
});

console.log(`🔨 Building apps/raia (DATABASE_URL=${raiaDbUrl})...`);
execSync('npm run build', {
  cwd: raiaDir,
  stdio: 'inherit',
  env: raiaEnv,
});

// Prune devDependencies & webpack cache after build to save thousands of Hostinger inodes & ~1GB+ space
console.log('🧹 Pruning apps/raia devDependencies & build caches for Hostinger inodes...');
try {
  execSync('npm prune --omit=dev --no-audit --no-fund --legacy-peer-deps', {
    cwd: raiaDir,
    stdio: 'inherit',
    env: raiaEnv,
  });
} catch {
  console.warn('⚠️ apps/raia prune warning (non-fatal).');
}

rmDirSafe(path.join(raiaDir, '.next', 'cache'));
rmDirSafe(path.join(raiaDir, 'node_modules', '.cache'));

console.log('✅ apps/raia build & inode cleanup complete.');
