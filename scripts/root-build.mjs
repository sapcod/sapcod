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

const rawDbUrl = process.env.DATABASE_URL || '';
const hasRealMysql = rawDbUrl.startsWith('mysql://');
const buildDbUrl = hasRealMysql ? rawDbUrl : 'mysql://placeholder:placeholder@127.0.0.1:3306/sapcod';

const buildEnv = {
  ...process.env,
  DATABASE_URL: buildDbUrl,
};

console.log(`🗄️ Prisma MySQL build mode (live DB push: ${hasRealMysql ? 'yes' : 'skipped'})`);
execSync('npx prisma generate', { stdio: 'inherit', env: buildEnv });

if (hasRealMysql) {
  try {
    execSync('npx prisma db push --accept-data-loss', { stdio: 'inherit', env: buildEnv });
  } catch {
    console.warn('⚠️ MySQL prisma db push skipped or non-fatal.');
  }
}

execSync('npx next build', { stdio: 'inherit', env: buildEnv });

// Prune build caches & unused temp artifacts to minimize Hostinger inodes & disk usage
rmDirSafe(path.join(process.cwd(), '.next', 'cache'));
rmDirSafe(path.join(process.cwd(), 'node_modules', '.cache'));
