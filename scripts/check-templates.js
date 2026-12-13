#!/usr/bin/env node
// Detects drift between the bootstrap templates and this project's framework files. `npm run templates:check`
// Framework files (scripts, support, utils, BasePage) must be identical: a fix made in one place must reach the other.
// Project-owned files (cucumber.js, PageManager, steps, examples, data, .env.example) may differ and are listed only.
const fs = require('node:fs');
const path = require('node:path');

const TPL = '.claude/skills/framework-bootstrap/templates';
const MUST_MATCH = [/^scripts\//, /^src\/support\//, /^src\/utils\//, /^src\/pages\/BasePage\.ts$/, /^tsconfig\.json$/];
const norm = (s) => s.replace(/\r\n/g, '\n');

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
}

const drift = [];
const info = [];
for (const abs of walk(TPL)) {
  const rel = path.relative(TPL, abs).replace(/\\/g, '/');
  const strict = MUST_MATCH.some((re) => re.test(rel));
  if (!fs.existsSync(rel)) { if (strict) drift.push(`${rel}: missing in project`); continue; }
  if (norm(fs.readFileSync(abs, 'utf8')) === norm(fs.readFileSync(rel, 'utf8'))) continue;
  (strict ? drift : info).push(rel);
}
// Framework scripts that exist in the project but were never added to the templates.
for (const f of fs.readdirSync('scripts')) {
  if (/\.(js|ts)$/.test(f) && !fs.existsSync(path.join(TPL, 'scripts', f))) drift.push(`scripts/${f}: missing in templates`);
}

info.forEach((f) => console.log(`  ~ ${f} (project-owned, differs: OK)`));
if (drift.length) {
  drift.forEach((f) => console.error(`  ✖ ${f}`));
  console.error(`\ntemplates OUT OF SYNC (${drift.length}). Copy the fixed file to the other side.`);
  process.exit(1);
}
console.log('✔ templates in sync');
