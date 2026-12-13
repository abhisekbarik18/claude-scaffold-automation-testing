#!/usr/bin/env node
// Validates artifacts/plan/scenario-plan.json against the scenario-analysis contract. `npm run plan:validate`
// Each scenarioPlans.<scenario name> entry must have the shape the scenario-analysis skill documents.
// The legacy top-level plan (feature/stepCatalogue) is accepted read-only with a warning.
const fs = require('node:fs');
const paths = require('./paths');

const file = process.argv[2] || paths.plan;
const errors = [];
const warns = [];
const e = (m) => errors.push(m);
const arr = (x) => (Array.isArray(x) ? x : []);

if (!fs.existsSync(file)) { console.error(`plan INVALID: ${file} not found`); process.exit(1); }
let plan;
try { plan = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (err) { console.error(`plan INVALID: not JSON (${err.message})`); process.exit(1); }

if (plan.stepCatalogue || plan.featureFile) warns.push('legacy top-level plan present (feature/stepCatalogue); new work goes under scenarioPlans');
const plans = plan.scenarioPlans ?? {};
if (!Object.keys(plans).length && !plan.stepCatalogue && !plan.steps) e('no scenarioPlans and no legacy plan');

const INTENTS = ['navigation', 'action', 'assertion', 'setup'];
for (const [name, sp] of Object.entries(plans)) {
  const at = `scenarioPlans["${name}"]`;
  const feature = sp.feature ?? arr(sp.features)[0];
  if (sp.features && !sp.feature) warns.push(`${at}: uses "features" array; prefer a single "feature" object`);
  if (!feature?.file) e(`${at}: needs feature.file`);
  else if (!fs.existsSync(feature.file)) e(`${at}: feature file not found: ${feature.file}`);
  const names = arr(feature?.scenarios).map((s) => s.name);
  // Key is the full scenario name, or just its ID (the part before " - ").
  if (!names.some((n) => n === name || n.startsWith(`${name} - `))) e(`${at}: feature.scenarios[] must include the scenario "${name}" (full name or ID)`);
  if (sp.status && !['planned', 'awaiting-exploration', 'explored', 'built', 'passing'].includes(sp.status)) e(`${at}: status must be planned|awaiting-exploration|explored|built|passing`);
  if (!arr(sp.steps).length) e(`${at}: steps[] is empty`);
  for (const [i, s] of arr(sp.steps).entries()) {
    if (!s.expression) e(`${at}.steps[${i}]: needs expression`);
    if (!['Given', 'When', 'Then'].includes(s.kind)) e(`${at}.steps[${i}]: kind must be Given|When|Then`);
    if (!INTENTS.includes(s.intent)) e(`${at}.steps[${i}]: intent must be ${INTENTS.join('|')}`);
    if (typeof s.covered !== 'boolean') e(`${at}.steps[${i}]: covered must be true/false`);
  }
  for (const [i, p] of arr(sp.pages).entries()) {
    if (!p.name) e(`${at}.pages[${i}]: needs name`);
    if (!Array.isArray(p.statesNeeded)) e(`${at}.pages[${i}]: needs statesNeeded[]`);
    if (typeof p.covered !== 'boolean') e(`${at}.pages[${i}]: covered must be true/false`);
  }
  for (const [i, w] of arr(sp.walkthrough).entries()) if (!w.page || !w.do) e(`${at}.walkthrough[${i}]: needs page and do`);
  if (!Array.isArray(sp.questions)) e(`${at}: needs questions[] (may be empty)`);
  for (const [i, g] of arr(sp.buildGaps).entries()) {
    if (!g.step || !g.missing) e(`${at}.buildGaps[${i}]: needs step and missing`);
    if (!['open', 'resolved'].includes(g.status)) e(`${at}.buildGaps[${i}]: status must be open|resolved`);
  }
}

warns.forEach((w) => console.warn(`  ! ${w}`));
if (errors.length) { errors.forEach((x) => console.error(`  ✖ ${x}`)); console.error(`\nplan INVALID (${errors.length} error(s)): ${file}`); process.exit(1); }
console.log(`✔ plan valid: ${file} — ${Object.keys(plans).length} scenario plan(s)`);
