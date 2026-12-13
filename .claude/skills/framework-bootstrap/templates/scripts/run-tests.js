#!/usr/bin/env node
// Runs cucumber-js, writes reports/summary.md + reports/summary.json, then builds the Allure 3 report.
// Allure step: ALLURE_REPORT=open (default locally) | generate (default when CI=true) | off  — from .env or shell,
// or override per run with --allure=open|generate|off. TAGS etc. are read from .env by cucumber.js.
const { spawn, spawnSync } = require('node:child_process');
const fs = require('node:fs');
require('dotenv').config({ quiet: true });

const isWin = process.platform === 'win32';
const allureFlag = process.argv.find((a) => a.startsWith('--allure='));
let cucumberArgs = process.argv.slice(2).filter((a) => a !== allureFlag);

// --scenario "<title>": run exactly one scenario found by title; ignores TAGS and @wip (naming it selects it).
const sIdx = cucumberArgs.findIndex((a) => a === '--scenario' || a.startsWith('--scenario='));
const isScenarioRun = sIdx >= 0;
if (sIdx >= 0) {
  const inline = cucumberArgs[sIdx].startsWith('--scenario=');
  // Unquoted titles arrive as several argv items: take everything up to the next --flag.
  let end = sIdx + 1;
  while (!inline && end < cucumberArgs.length && !cucumberArgs[end].startsWith('--')) end++;
  const title = inline ? cucumberArgs[sIdx].slice('--scenario='.length) : cucumberArgs.slice(sIdx + 1, end).join(' ');
  cucumberArgs.splice(sIdx, inline ? 1 : end - sIdx);
  const found = spawnSync(process.execPath, [require('node:path').join(__dirname, 'find-scenario.js'), title || ''], { encoding: 'utf8' });
  if (found.status !== 0) { process.stderr.write(found.stderr); process.exit(found.status || 1); }
  const sc = JSON.parse(found.stdout);
  console.log(`[scenario] ${sc.file}:${sc.line}  ${sc.name}`);
  const exact = `^${sc.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`;
  cucumberArgs.push('--name', exact);
  process.env.TAGS = ''; // cucumber.js adds tags only when TAGS is non-empty; dotenv never overrides an existing var
}
const ci = ['1', 'true'].includes(String(process.env.CI).toLowerCase());
let allureMode = (allureFlag?.split('=')[1] || process.env.ALLURE_REPORT || 'open').toLowerCase();
if (!['open', 'generate', 'off'].includes(allureMode)) allureMode = 'open';
if (ci && allureMode === 'open') allureMode = 'generate'; // never start a blocking server in CI

fs.mkdirSync('reports', { recursive: true });
fs.rmSync('reports/cucumber.json', { force: true });
fs.rmSync('reports/allure-results', { recursive: true, force: true }); // results from this run only
const run = spawnSync(process.execPath, [require('node:path').join(__dirname, '..', 'node_modules', '@cucumber', 'cucumber', 'bin', 'cucumber.js'), ...cucumberArgs], { stdio: 'inherit' }); // no shell: titles contain spaces/regex chars

function summarise() {
  if (!fs.existsSync('reports/cucumber.json')) return;
  let features;
  try { features = JSON.parse(fs.readFileSync('reports/cucumber.json', 'utf8')); } catch { return; } // empty after --dry-run
  const scenarios = [];
  for (const f of features) {
    for (const el of f.elements ?? []) {
      if (el.type !== 'scenario') continue;
      const steps = el.steps ?? [];
      const bad = steps.find((s) => ['failed', 'ambiguous', 'undefined', 'pending'].includes(s.result?.status));
      const status = bad ? (bad.result.status === 'failed' ? 'failed' : bad.result.status) : steps.some((s) => s.result?.status === 'skipped') ? 'skipped' : 'passed';
      const ns = steps.reduce((t, s) => t + (s.result?.duration ?? 0), 0);
      // Evidence: screenshots embedded in steps/hooks, plus a trace zip. Undefined/ambiguous steps never execute.
      const shots = [...(el.before ?? []), ...steps, ...(el.after ?? [])].reduce((t, x) => t + (x.embeddings ?? []).filter((m) => m.mime_type === 'image/png' || m.media?.type === 'image/png').length, 0);
      const safe = el.name.replace(/[^\w-]+/g, '_').slice(0, 80);
      const trace = fs.existsSync('reports/traces') && fs.readdirSync('reports/traces').some((t) => t.startsWith(safe));
      const evidence = [shots ? `${shots} screenshot${shots > 1 ? 's' : ''}` : '', trace ? 'trace' : ''].filter(Boolean).join(' + ')
        || (['undefined', 'ambiguous'].includes(status) ? 'none (not executed)' : 'none');
      scenarios.push({
        feature: f.name, scenario: el.name, file: f.uri, line: el.line, status, evidence,
        tags: (el.tags ?? []).map((t) => t.name), durationMs: Math.round(ns / 1e6),
        failedStep: bad ? `${bad.keyword.trim()} ${bad.name}` : undefined,
        error: bad?.result?.error_message?.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join('\n'),
      });
    }
  }
  // Ignored scenarios (@wip / TAGS filter) never run, so they have no evidence: list them. Skipped for --scenario runs.
  let notRun = [];
  if (!isScenarioRun) {
    try {
      const ran = new Set(scenarios.map((s) => s.scenario));
      notRun = require('./find-scenario').allScenarios().filter((s) => !ran.has(s.name))
        .map((s) => ({ scenario: s.name, file: s.file, line: s.line, reason: s.tags.includes('@wip') ? '@wip' : 'filtered (TAGS)' }));
    } catch { /* find-scenario unavailable: leave the list empty */ }
  }
  const count = (s) => scenarios.filter((x) => x.status === s).length;
  const summary = { total: scenarios.length, passed: count('passed'), failed: count('failed'), undefined: count('undefined'), pending: count('pending'), ambiguous: count('ambiguous'), skipped: count('skipped'), notRun: notRun.length, durationMs: scenarios.reduce((t, s) => t + s.durationMs, 0), scenarios };
  fs.writeFileSync('reports/summary.json', JSON.stringify({ ...summary, notRunScenarios: notRun }, null, 2));
  const bad = scenarios.filter((s) => s.status !== 'passed' && s.status !== 'skipped');
  const md = [
    '# Test Run Summary', '',
    '| Scenarios | Passed | Failed | Skipped | Undefined | Ambiguous | Pending | Duration |', '|---|---|---|---|---|---|---|---|',
    `| ${summary.total} | ${summary.passed} | ${summary.failed} | ${summary.skipped} | ${summary.undefined} | ${summary.ambiguous} | ${summary.pending} | ${(summary.durationMs / 1000).toFixed(1)}s |`, '',
    '## Problems',
    ...(bad.length ? bad.map((s) => `### ${s.feature} › ${s.scenario}  _(${s.status})_\n\`${s.file}:${s.line}\` — step: \`${s.failedStep}\`\n\`\`\`\n${s.error ?? ''}\n\`\`\``) : ['None 🎉']),
    '', '## Evidence', '| Scenario | Status | Evidence |', '|---|---|---|',
    ...scenarios.map((s) => `| ${s.scenario} | ${s.status} | ${s.evidence} |`),
    ...(notRun.length ? ['', '## Not run (no browser opened, no evidence)', '| Scenario | Reason |', '|---|---|', ...notRun.map((s) => `| ${s.scenario} (\`${s.file}:${s.line}\`) | ${s.reason} |`)] : []),
    '', 'HTML report: `reports/cucumber.html` · Logs: `reports/logs/run.log` · Traces: `reports/traces/`',
  ].join('\n');
  fs.writeFileSync('reports/summary.md', md);
}
function allureReport() {
  if (allureMode === 'off') return;
  if (!fs.existsSync('reports/allure-results') || !fs.readdirSync('reports/allure-results').length) {
    console.warn('[allure] no results in reports/allure-results — skipping report');
    return;
  }
  const gen = spawnSync('npx', ['allure', 'generate', 'reports/allure-results', '-o', 'reports/allure-report', '--clean'], { stdio: 'inherit', shell: isWin });
  if (gen.status !== 0) { console.warn('[allure] generate failed — see output above'); return; }
  console.log('[allure] report: reports/allure-report/index.html');
  if (allureMode !== 'open') return;
  // Detached so npm test returns; the report server keeps running until its window/process is closed.
  const srv = spawn('npx', ['allure', 'open', 'reports/allure-report', '--host', '127.0.0.1'], { detached: true, stdio: 'ignore', shell: isWin, windowsHide: true });
  srv.unref();
  console.log('[allure] opening report in the default browser (npm run allure:open to reopen)');
}

summarise();
allureReport();
process.exit(run.status ?? 1);
