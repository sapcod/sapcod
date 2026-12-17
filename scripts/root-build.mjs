import { execSync } from 'node:child_process';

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
execSync('node scripts/raia-build.mjs', { stdio: 'inherit', env: buildEnv });
