import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const raiaDir = path.join(process.cwd(), 'apps', 'raia');

if (!fs.existsSync(path.join(raiaDir, 'package.json'))) {
  console.log('ℹ️ apps/raia not found, skipping RAIA build.');
  process.exit(0);
}

console.log('📦 Installing apps/raia dependencies...');
execSync('npm install --no-audit --no-fund --legacy-peer-deps', {
  cwd: raiaDir,
  stdio: 'inherit',
});

console.log('🔨 Building apps/raia...');
execSync('npm run build', {
  cwd: raiaDir,
  stdio: 'inherit',
});

console.log('✅ apps/raia build complete.');
