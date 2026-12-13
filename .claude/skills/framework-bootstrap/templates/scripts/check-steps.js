#!/usr/bin/env node
// Gate: every feature step must have exactly one step definition. Exits 1 on undefined/ambiguous steps.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');

fs.mkdirSync('reports', { recursive: true });
fs.rmSync('reports/dry-run.json', { force: true });
// TAGS='' so every feature is checked: the gate is about step definitions, not which scenarios a run selects.
const r = spawnSync('npx', ['cucumber-js', '-p', 'dry', '--format', 'json:reports/dry-run.json', ...process.argv.slice(2)], { encoding: 'utf8', shell: process.platform === 'win32', env: { ...process.env, TAGS: '' } });
if (!fs.existsSync('reports/dry-run.json')) { console.error(r.stderr || r.stdout); console.error('Dry run failed to start (config/syntax error in steps?).'); process.exit(1); }

const missing = new Map();
const ambiguous = [];
for (const f of JSON.parse(fs.readFileSync('reports/dry-run.json', 'utf8')))
  for (const el of f.elements ?? [])
    for (const s of el.steps ?? []) {
      const st = s.result?.status;
      if (st === 'undefined') missing.set(s.name, `${f.uri}:${s.line}`);
      if (st === 'ambiguous') ambiguous.push(`${f.uri}:${s.line}  ${s.name}`);
    }

if (!missing.size && !ambiguous.length) { console.log('✔ All feature steps have exactly one definition.'); process.exit(0); }
if (missing.size) { console.error(`✘ ${missing.size} undefined step(s):`); for (const [n, w] of missing) console.error(`  - ${n}   (${w})`); }
if (ambiguous.length) { console.error(`✘ ${ambiguous.length} ambiguous step(s):`); ambiguous.forEach((a) => console.error('  - ' + a)); }
process.exit(1);
