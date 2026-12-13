#!/usr/bin/env node
// Validates artifacts/exploration/manifest.json against the app-exploration schema and
// rejects manifests that were not produced by a real browser session (fabrication guard).
// Usage: npm run manifest:validate [-- path/to/manifest.json]   exit 0 = valid, 1 = invalid
const fs = require('node:fs');
const path = require('node:path');

const paths = require('./paths');
const file = process.argv[2] || paths.manifest;
const errors = [];
const warn = [];
const e = (m) => errors.push(m);
const arr = (v) => (Array.isArray(v) ? v : []);

if (!fs.existsSync(file)) { console.error(`✖ ${file} not found — run /explore first`); process.exit(1); }
let m;
try { m = JSON.parse(fs.readFileSync(file, 'utf8')); } catch (x) { console.error(`✖ invalid JSON: ${x.message}`); process.exit(1); }

// --- top level -------------------------------------------------------------
if (!['complete', 'partial', 'blocked'].includes(m.status)) e('status must be complete | partial | blocked');
if (!m.baseUrl) e('baseUrl missing');
const at = Date.parse(m.capturedAt);
if (Number.isNaN(at)) e('capturedAt must be an ISO-8601 timestamp');
else {
  if (at > Date.now() + 60_000) e('capturedAt is in the future');
  if (/T00:00:00(\.000)?Z$/.test(m.capturedAt)) e('capturedAt is exactly midnight — looks hand-written, not captured (use the real time)');
}
if (!m.session || !m.session.tool || !/playwright/i.test(m.session.tool)) e('session.tool missing — must record the Playwright MCP session that captured the data');
for (const k of ['pages', 'stepBindings', 'unresolved']) if (!Array.isArray(m[k])) e(`${k} must be an array`);

// --- pages -----------------------------------------------------------------
const dir = path.dirname(file);
const keys = new Set();
for (const [i, p] of arr(m.pages).entries()) {
  const at = `pages[${i}] ${p.name ?? '?'}`;
  for (const k of ['name', 'className', 'path', 'readyIndicator', 'states', 'elements']) if (p[k] === undefined) e(`${at}: missing ${k}`);
  if (p.className && !/^[A-Z]\w*(Page|Component)$/.test(p.className)) e(`${at}: className must be PascalCase ending in Page`);
  const shots = arr(p.screenshots);
  if (!shots.length) e(`${at}: no screenshots — every captured state needs one (proves a real visit)`);
  for (const s of shots) if (!fs.existsSync(path.resolve(s)) && !fs.existsSync(path.join(dir, path.basename(s)))) e(`${at}: screenshot not on disk: ${s}`);
  for (const [j, el] of arr(p.elements).entries()) {
    const ea = `${at}.elements[${j}] ${el.key ?? '?'}`;
    for (const k of ['key', 'kind', 'locator', 'unique']) if (el[k] === undefined) e(`${ea}: missing ${k}`);
    if (typeof el.locator === 'string') {
      if (/ref=e\d+|\[ref=/.test(el.locator)) e(`${ea}: snapshot ref in locator (refs are session-only)`);
      if (/^\s*(\/\/|xpath=)/.test(el.locator)) e(`${ea}: XPath locator`);
      if (!/^(getBy(Role|Label|Placeholder|Text|TestId|AltText|Title)\(|locator\(|frameLocator\()/.test(el.locator.trim())) warn.push(`${ea}: locator is not a Playwright expression: ${el.locator}`);
    }
    if (el.unique === false && !el.reason) e(`${ea}: unique:false needs a reason`);
    keys.add(`${p.name}.${el.key}`);
  }
}

// --- bindings / status consistency -------------------------------------------
for (const [i, b] of arr(m.stepBindings).entries()) {
  if (!b.step || !b.page) e(`stepBindings[${i}]: needs step and page`);
  if (!b.action && !b.element && !b.getter && !b.assertion) e(`stepBindings[${i}] "${b.step}": needs action, element, getter or assertion`);
}
if (m.status === 'complete' && arr(m.unresolved).length) warn.push('status complete but unresolved items exist — ensure each has a reason');
for (const [i, u] of arr(m.unresolved).entries()) if (!u.item || !u.reason) e(`unresolved[${i}]: needs item and reason`);

// --- plan coverage ------------------------------------------------------------
const planFile = paths.plan;
if (fs.existsSync(planFile)) {
  const plan = JSON.parse(fs.readFileSync(planFile, 'utf8'));
  const bound = new Set(arr(m.stepBindings).map((b) => b.step));
  const unresolved = JSON.stringify(arr(m.unresolved));
  // Top-level (legacy) steps plus every per-scenario plan under scenarioPlans (title runs).
  // Plans not yet explored (status planned / awaiting-exploration / missing) only warn; explored plans must be fully bound.
  const PENDING = ['planned', 'awaiting-exploration', undefined];
  for (const [name, sp] of Object.entries(plan.scenarioPlans ?? {})) {
    if (!PENDING.includes(sp.status)) continue;
    const open = arr(sp.steps).filter((s) => s.expression && !s.covered && !bound.has(s.expression) && !unresolved.includes(s.expression));
    if (open.length) warn.push(`"${name}" (${sp.status ?? 'no status'}): ${open.length} step(s) awaiting exploration`);
  }
  const explored = Object.values(plan.scenarioPlans ?? {}).filter((sp) => !PENDING.includes(sp.status));
  const planSteps = arr(plan.steps).concat(arr(plan.stepCatalogue), ...explored.map((sp) => arr(sp.steps)));
  for (const s of planSteps) if (s.expression && !s.covered && !bound.has(s.expression) && !unresolved.includes(s.expression)) e(`plan step not bound or unresolved: "${s.expression}"`);
}

warn.forEach((w) => console.warn(`  ! ${w}`));
if (errors.length) { errors.forEach((x) => console.error(`  ✖ ${x}`)); console.error(`\nmanifest INVALID (${errors.length} error(s)): ${file}`); process.exit(1); }
console.log(`✔ manifest valid: ${file} — ${arr(m.pages).length} page(s), ${keys.size} element(s), ${arr(m.stepBindings).length} binding(s)`);
