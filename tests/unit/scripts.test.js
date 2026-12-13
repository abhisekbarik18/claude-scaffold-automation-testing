// Unit tests for framework scripts. `npm run test:unit` (node:test, no extra dependencies).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pw-scaffold-'));
const write = (dir, rel, content) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof content === 'string' ? content : JSON.stringify(content, null, 2)); return f; };

// ---------- find-scenario ----------
const { resolve } = require(path.join(ROOT, 'scripts/find-scenario.js'));
const SC = [
  { name: 'EAT_X_TC_01 - Main menu navigation' },
  { name: 'EAT_X_TC_10 - Verify cart total' },
  { name: 'EAT_X_TC_100 - Something else' },
];

test('find-scenario: exact name wins', () => {
  assert.deepEqual(resolve('EAT_X_TC_10 - Verify cart total', SC).map((s) => s.name), ['EAT_X_TC_10 - Verify cart total']);
});
test('find-scenario: ID alone resolves without matching a longer ID', () => {
  assert.deepEqual(resolve('EAT_X_TC_10', SC).map((s) => s.name), ['EAT_X_TC_10 - Verify cart total']);
});
test('find-scenario: substring and no match', () => {
  assert.equal(resolve('main menu', SC).length, 1);
  assert.equal(resolve('does not exist', SC).length, 0);
});

// ---------- jira-preview ----------
const { buildUpdates } = require(path.join(ROOT, 'scripts/jira-preview.js'));

test('jira-preview: test case comments + story roll-up, untagged scenario warned, password masked', () => {
  process.env.USER_PASSWORD = 's3cret-pw';
  const { updates, warnings } = buildUpdates({ scenarios: [
    { scenario: 'TC_12 - cart', file: 'f', line: 3, status: 'failed', tags: ['@story:QA-10', '@test:QA-123'], failedStep: 'Then x', error: 'got s3cret-pw\nstack' },
    { scenario: 'TC_13 - other', file: 'f', line: 9, status: 'passed', tags: ['@story:QA-10', '@test:QA-124', '@smoke'] },
    { scenario: 'TC_14 - untagged', file: 'f', line: 15, status: 'passed', tags: ['@story:QA-10'] },
    { scenario: 'TC_15 - bad', file: 'g', line: 2, status: 'passed', tags: ['@test:qa1', '@JIRA:QA-1'] },
  ] }, { now: new Date('2026-12-14T00:00:00Z'), reportUrl: '' });
  delete process.env.USER_PASSWORD;

  const tests = updates.filter((u) => u.kind === 'test');
  const story = updates.find((u) => u.kind === 'story');
  assert.deepEqual(tests.map((u) => [u.key, u.overall]), [['QA-123', 'FAILED'], ['QA-124', 'PASSED']]);
  assert.match(tests[0].comment, /User story: QA-10/);
  assert.match(tests[0].comment, /Failed step: Then x/);
  assert.doesNotMatch(tests[0].comment, /s3cret-pw/);
  assert.equal(story.key, 'QA-10');
  assert.match(story.comment, /FAILED \(2\/3 test case\(s\) passed\)/);
  assert.match(story.comment, /\(no test case linked\) — TC_14 - untagged/);
  assert.ok(updates.every((u) => u.posted === false));
  assert.ok(warnings.some((w) => /TC_14 - untagged.*no @test/.test(w)));
  assert.ok(warnings.some((w) => /invalid tag @test:qa1/.test(w)));
  assert.ok(warnings.some((w) => /@JIRA:QA-1.*no longer used/.test(w)));
});

// ---------- validate-plan ----------
function runPlan(plan, features = {}) {
  const dir = tmp();
  for (const [rel, body] of Object.entries(features)) write(dir, rel, body);
  write(dir, 'artifacts/plan/scenario-plan.json', plan);
  return spawnSync(process.execPath, [path.join(ROOT, 'scripts/validate-plan.js'), 'artifacts/plan/scenario-plan.json'], { cwd: dir, encoding: 'utf8' });
}
const goodPlan = {
  scenarioPlans: {
    'TC_1 - Login': {
      feature: { file: 'features/a.feature', scenarios: [{ name: 'TC_1 - Login' }] },
      steps: [{ kind: 'Given', expression: 'I open the app', intent: 'navigation', covered: false }],
      pages: [{ name: 'Login', statesNeeded: ['default'], covered: false }],
      walkthrough: [{ n: 1, page: 'Login', do: 'open /' }],
      questions: [],
      status: 'planned',
    },
  },
};

test('validate-plan: a well-formed plan passes', () => {
  const r = runPlan(goodPlan, { 'features/a.feature': 'Feature: a' });
  assert.equal(r.status, 0, r.stderr);
});
test('validate-plan: bad intent, missing feature file and bad status fail', () => {
  const bad = structuredClone(goodPlan);
  bad.scenarioPlans['TC_1 - Login'].steps[0].intent = 'click';
  bad.scenarioPlans['TC_1 - Login'].status = 'done';
  const r = runPlan(bad);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /intent must be/);
  assert.match(r.stderr, /feature file not found/);
  assert.match(r.stderr, /status must be/);
});
