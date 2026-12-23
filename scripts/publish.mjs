// One-click publish: sync vault -> commit (only if changed) -> push main.
// GitHub Actions then builds and deploys; progress lives in the Actions tab.

import { execSync, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const sync = spawnSync(process.execPath, ['scripts/sync-writing.mjs'], { stdio: 'inherit' });
if (sync.status !== 0) process.exit(sync.status ?? 1);

const dash = spawnSync(process.execPath, ['scripts/build-dashboard.mjs'], { stdio: 'inherit' });
if (dash.status !== 0) process.exit(dash.status ?? 1);

const changed = execSync('git status --porcelain', { encoding: 'utf8' }).trim();
if (!changed) {
  console.log('没有需要发布的新变化。');
  process.exit(0);
}

execSync('git add -A');
execSync(`git commit -m "content: obsidian sync ${new Date().toISOString().slice(0, 16)}"`, {
  stdio: 'inherit',
});
execSync('git push github main', { stdio: 'inherit' });

console.log('已推送。部署进度: https://github.com/MacroRay19/macroray19.github.io/actions');
console.log('线上地址: https://macroray19.github.io/');
