import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

const read = (file) => fs.readFileSync(file, 'utf8');
const fail = (message) => { console.error('FAIL:', message); process.exitCode = 1; };
const pass = (message) => console.log('PASS:', message);

const html = read('index.html');
const ids = [...html.matchAll(/\bid=["']([^"']+)["']/g)].map((m) => m[1]);
const idSet = new Set(ids);
const duplicates = ids.filter((id, i) => ids.indexOf(id) !== i);
if (duplicates.length) fail('Duplicate HTML id(s): ' + [...new Set(duplicates)].join(', '));
else pass('HTML element IDs are unique');

for (const file of ['app.js', 'auth.js']) {
  const result = spawnSync(process.execPath, ['--check', file], { encoding: 'utf8' });
  if (result.status !== 0) fail(file + ' syntax check failed: ' + (result.stderr || result.stdout).trim());
  else pass(file + ' syntax is valid');

  const source = read(file);
  const refs = [...source.matchAll(/\$\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]);
  const missing = [...new Set(refs.filter((id) => !idSet.has(id)))];
  if (missing.length) fail(file + ' references missing HTML id(s): ' + missing.join(', '));
  else pass(file + ' DOM ID references exist in index.html');
}

const tabs = [...html.matchAll(/data-tab=["']([^"']+)["']/g)].map((m) => m[1]);
for (const tab of tabs) if (!idSet.has(tab)) fail('Navigation tab has no matching panel: ' + tab);
if (tabs.length && tabs.every((tab) => idSet.has(tab))) pass('Every navigation tile has a matching panel');

if (/option\s+value=["']ur["'][^>]*>/.test(html) && /option\s+value=["']en["'][^>]*>/.test(html)) pass('Urdu and English language options exist');
else fail('Urdu/English language options are missing');

for (const [label, token, file] of [
  ['backup download', 'backupDataBtn', 'app.js'],
  ['backup restore', 'restoreDataFile', 'app.js'],
  ['language persistence', 'apexLanguage', 'app.js'],
  ['role-based admin guard', 'requireAdmin', 'app.js'],
  ['logout control', 'logoutBtn', 'auth.js']
]) {
  if (read(file).includes(token)) pass(label + ' hook exists');
  else fail(label + ' hook is missing');
}


for (const [label, token, file] of [
  ['member deletion choices', 'data-delete-mode', 'index.html'],
  ['payment name snapshots', 'memberNameSnapshot', 'app.js'],
  ['daily collection analytics', 'dailyCollectionChart', 'index.html'],
  ['payment overview analytics', 'paymentOverviewChart', 'index.html'],
  ['monthly collection trend', 'monthlyGrowthChart', 'index.html'],
  ['analytics renderer', 'renderAnalytics', 'app.js']
]) {
  if (read(file).includes(token)) pass(label + ' hook exists');
  else fail(label + ' hook is missing');
}


for (const [label, token, file] of [
  ['startup welcome animation', 'startup-splash-content', 'index.html'],
  ['startup bilingual welcome text', 'data-startup-en', 'index.html'],
  ['post-login dashboard animation', 'dashboard-entering', 'auth.js'],
  ['reduced-motion accessibility', 'prefers-reduced-motion:reduce', 'styles.css']
]) {
  if (read(file).includes(token)) pass(label + ' hook exists');
  else fail(label + ' hook is missing');
}

for (const [label, token, file] of [
  ['startup content hidden before animation', '<body class="startup-pending">', 'index.html'],
  ['critical first-paint splash overlay', '#startupSplash{position:fixed', 'index.html'],
  ['extended startup animation duration', 'setTimeout(hide,4150)', 'index.html'],
  ['startup state cleared after animation', 'document.body.classList.remove("startup-pending")', 'index.html']
]) {
  if (read(file).includes(token)) pass(label + ' hook exists');
  else fail(label + ' hook is missing');
}

for (const [label, token, file] of [
  ['startup-pending body gate', '<body class="startup-pending">', 'index.html'],
  ['continuous folder light sweep', 'apexFolderLightSweep', 'styles.css'],
  ['folder light reduced-motion support', '.tab:after{animation:none!important', 'styles.css']
]) {
  if (read(file).includes(token)) pass(label + ' hook exists');
  else fail(label + ' hook is missing');
}

const appSource = read('app.js');
const authSource = read('auth.js');
const cssSource = read('styles.css');
for (const [label, token, source] of [
  ['advance wallet engine', 'function processAdvancePayments()', appSource],
  ['advance deposit mode', "if(mode==='advance')", appSource],
  ['advance balance controls', 'data-advance-input', appSource],
  ['advance wallet migration guard', 'advanceWalletV1', appSource],
  ['record update deletion control', 'deleteSelectedPaymentsBtn', appSource],
  ['advance balance restored after deleting an advance-funded payment', 'wallet.skippedDates.includes(payment.date)', appSource],
  ['advance payment option', 'value="advance"', html],
  ['record update interface', 'id="deleteSelectedPaymentsBtn"', html],
  ['15-second background logout', 'BACKGROUND_LOGOUT_MS=15_000', authSource],
  ['background/minimize detection', 'visibilitychange', authSource],
  ['close/reload detection', 'pagehide', authSource],
  ['background logout state reset on login', 'backgroundLogoutStarted=false', authSource],
  ['blue and silver login border orbit', 'apexLoginClockwiseOrbit', cssSource],
  ['continuous dashboard title shimmer', 'apexDashboardTitleShimmer', cssSource]
]) {
  if (source.includes(token)) pass(label + ' hook exists');
  else fail(label + ' hook is missing');
}
if (!/count\s*<\s*1\)/.test(appSource) || /count\s*>\s*10/.test(appSource)) fail('Daily installment count still has an old 10-day limit');
else pass('Daily installment count no longer has the old 10-day limit');
if (html.includes('id="installmentCount" type="number" min="1" max="10"')) fail('HTML still caps installment count at 10 days');
else pass('HTML installment count has no 10-day cap');

if (process.exitCode) process.exit(process.exitCode);
console.log('All APEX regression checks passed.');
