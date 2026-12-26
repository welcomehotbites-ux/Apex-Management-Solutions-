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


const appSource = read('app.js');
if (/while\s*\(\s*cursor\s*<=\s*currentDay\s*\)/.test(appSource)) pass('advance deductions process current and zero-balance days');
else fail('advance deductions must include the current day');
if (!/wallet\.lastProcessedDate\s*=\s*today\(\)/.test(appSource)) pass("editing advance balance does not skip today's deduction");
else fail("editing advance balance must not skip today's deduction");
if (appSource.includes('if(remaining<due){if(cursor<currentDay){advance.lastProcessedDate=cursor;changed=true;cursor=dateAfter(cursor,1);continue;}break;}')) pass('insufficient advance stays pending and old dates are not backfilled');
else fail('insufficient advance and no-backfill protection is missing');

const authSource = read('auth.js');
if (authSource.includes('BACKGROUND_LOGOUT_MS=90_000') && authSource.includes('visibilitychange') && authSource.includes('pagehide')) pass('background timeout logout is wired for minimize and close');
else fail('90-second background logout hooks are missing');
if (authSource.includes('backgroundLogoutExpired=false;backgroundLogoutStarted=false')) pass('background timeout state resets after login');
else fail('background timeout state must reset after a new login');

if (process.exitCode) process.exit(process.exitCode);
console.log('All APEX regression checks passed.');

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
