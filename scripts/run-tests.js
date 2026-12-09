#!/usr/bin/env node
// Runs cucumber-js, then writes reports/summary.md + reports/summary.json from reports/cucumber.json.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');

fs.mkdirSync('reports', { recursive: true });
fs.rmSync('reports/cucumber.json', { force: true });
const run = spawnSync('npx', ['cucumber-js', ...process.argv.slice(2)], { stdio: 'inherit', shell: process.platform === 'win32' });

function summarise() {
  if (!fs.existsSync('reports/cucumber.json')) return;
  const features = JSON.parse(fs.readFileSync('reports/cucumber.json', 'utf8'));
  const scenarios = [];
  for (const f of features) {
    for (const el of f.elements ?? []) {
      if (el.type !== 'scenario') continue;
      const steps = el.steps ?? [];
      const bad = steps.find((s) => ['failed', 'ambiguous', 'undefined', 'pending'].includes(s.result?.status));
      const status = bad ? (bad.result.status === 'failed' ? 'failed' : bad.result.status) : steps.some((s) => s.result?.status === 'skipped') ? 'skipped' : 'passed';
      const ns = steps.reduce((t, s) => t + (s.result?.duration ?? 0), 0);
      scenarios.push({
        feature: f.name, scenario: el.name, file: f.uri, line: el.line, status,
        tags: (el.tags ?? []).map((t) => t.name), durationMs: Math.round(ns / 1e6),
        failedStep: bad ? `${bad.keyword.trim()} ${bad.name}` : undefined,
        error: bad?.result?.error_message?.replace(/\u001b\[[0-9;]*m/g, '').split('\n').slice(0, 6).join('\n'),
      });
    }
  }
  const count = (s) => scenarios.filter((x) => x.status === s).length;
  const summary = { total: scenarios.length, passed: count('passed'), failed: count('failed'), undefined: count('undefined'), pending: count('pending'), ambiguous: count('ambiguous'), skipped: count('skipped'), durationMs: scenarios.reduce((t, s) => t + s.durationMs, 0), scenarios };
  fs.writeFileSync('reports/summary.json', JSON.stringify(summary, null, 2));
  const bad = scenarios.filter((s) => s.status !== 'passed' && s.status !== 'skipped');
  const md = [
    '# Test Run Summary', '',
    '| Scenarios | Passed | Failed | Skipped | Undefined | Ambiguous | Pending | Duration |', '|---|---|---|---|---|---|---|---|',
    `| ${summary.total} | ${summary.passed} | ${summary.failed} | ${summary.skipped} | ${summary.undefined} | ${summary.ambiguous} | ${summary.pending} | ${(summary.durationMs / 1000).toFixed(1)}s |`, '',
    '## Problems',
    ...(bad.length ? bad.map((s) => `### ${s.feature} › ${s.scenario}  _(${s.status})_\n\`${s.file}:${s.line}\` — step: \`${s.failedStep}\`\n\`\`\`\n${s.error ?? ''}\n\`\`\``) : ['None 🎉']),
    '', 'HTML report: `reports/cucumber.html` · Logs: `reports/logs/run.log` · Traces: `reports/traces/`',
  ].join('\n');
  fs.writeFileSync('reports/summary.md', md);
}
summarise();
process.exit(run.status ?? 1);
