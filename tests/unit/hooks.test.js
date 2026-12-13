// Unit tests for the Claude Code hooks in .claude/hooks. Hooks read a tool call as JSON on stdin; exit 2 = block/feedback.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..', '..');
const HOOKS = path.join(ROOT, '.claude', 'hooks');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'pw-hooks-'));
const write = (dir, rel, content) => { const f = path.join(dir, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof content === 'string' ? content : JSON.stringify(content, null, 2)); return f; };
const hook = (name, input, dir) => spawnSync(process.execPath, [path.join(HOOKS, name)], {
  input: JSON.stringify(input), cwd: dir, encoding: 'utf8', env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
});

// ---------- guard-artifacts ----------
const MANIFEST = 'artifacts/exploration/manifest.json';
const PLAN = 'artifacts/plan/scenario-plan.json';

test('guard: writing a manifest that drops a page is blocked', () => {
  const dir = tmp();
  write(dir, MANIFEST, { pages: [{ name: 'Login' }, { name: 'Inventory' }] });
  const r = hook('guard-artifacts.mjs', { tool_name: 'Write', tool_input: { file_path: path.join(dir, MANIFEST), content: JSON.stringify({ pages: [{ name: 'Cart' }] }) } }, dir);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /drop 2 existing entries/);
});
test('guard: adding a page is allowed', () => {
  const dir = tmp();
  write(dir, MANIFEST, { pages: [{ name: 'Login' }] });
  const r = hook('guard-artifacts.mjs', { tool_name: 'Write', tool_input: { file_path: path.join(dir, MANIFEST), content: JSON.stringify({ pages: [{ name: 'Login' }, { name: 'Cart' }] }) } }, dir);
  assert.equal(r.status, 0, r.stderr);
});
test('guard: an Edit that removes a scenario plan or breaks JSON is blocked', () => {
  const dir = tmp();
  const body = JSON.stringify({ scenarioPlans: { A: { x: 1 }, B: { y: 2 } } }, null, 2);
  write(dir, PLAN, body);
  const drop = hook('guard-artifacts.mjs', { tool_name: 'Edit', tool_input: { file_path: path.join(dir, PLAN), old_string: '"B": {\n      "y": 2\n    }', new_string: '"C": {}' } }, dir);
  assert.equal(drop.status, 2);
  assert.match(drop.stderr, /scenarioPlans\["B"\]/);
  const broken = hook('guard-artifacts.mjs', { tool_name: 'Edit', tool_input: { file_path: path.join(dir, PLAN), old_string: '"A"', new_string: '"A' } }, dir);
  assert.equal(broken.status, 2);
  assert.match(broken.stderr, /invalid JSON/);
});
test('guard: recreating a file that git still tracks is blocked', () => {
  const dir = tmp();
  write(dir, PLAN, { scenarioPlans: { A: {} } });
  const git = (...a) => spawnSync('git', a, { cwd: dir, encoding: 'utf8' });
  git('init', '-q'); git('add', '.');
  fs.rmSync(path.join(dir, PLAN));
  const r = hook('guard-artifacts.mjs', { tool_name: 'Write', tool_input: { file_path: path.join(dir, PLAN), content: '{"scenarioPlans":{}}' } }, dir);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /missing on disk but git still has it/);
});
test('guard: nothing but harness config may be written under .claude/', () => {
  const dir = tmp();
  const w = (rel) => hook('guard-artifacts.mjs', { tool_name: 'Write', tool_input: { file_path: path.join(dir, rel), content: '{}' } }, dir).status;
  assert.equal(w('.claude/artifacts/plan/scenario-plan.json'), 2);
  assert.equal(w('.claude/reports/x.png'), 2);
  assert.equal(w('.claude/skills/app-exploration/shot.png'), 2);
  assert.equal(w('.claude/skills/app-exploration/SKILL.md'), 0);
  assert.equal(w('.claude/agents/x.md'), 0);
  assert.equal(w('.claude/settings.json'), 0);
});
test('guard: other files are ignored', () => {
  const dir = tmp();
  const r = hook('guard-artifacts.mjs', { tool_name: 'Write', tool_input: { file_path: path.join(dir, 'src/x.ts'), content: '' } }, dir);
  assert.equal(r.status, 0);
});

// ---------- lint-locators ----------
test('lint: raw data-test CSS, .first() and short lint-ignore reasons are rejected', async () => {
  const { lintFile } = await import(path.join(HOOKS, 'lint-locators.mjs').replace(/\\/g, '/').replace(/^([A-Za-z]:)/, 'file:///$1'));
  const dir = tmp();
  const f = write(dir, 'src/pages/P.ts', [
    "this.a = page.locator('[data-test=\"x\"]');",
    'this.b = page.getByRole("button").first();',
    'this.c = page.getByRole("row").first(); // lint-ignore: rows are identical by design here',
    'this.d = page.getByRole("row").first(); // lint-ignore: ok',
    "this.e = page.getByTestId('x');",
  ].join('\n'));
  const lines = lintFile(f).map((p) => Number(/:(\d+)\s/.exec(p)[1]));
  assert.deepEqual([...new Set(lines)], [1, 2, 4]);
});
test('lint: steps may not build locators or use arrow functions', async () => {
  const { lintFile } = await import(path.join(HOOKS, 'lint-locators.mjs').replace(/\\/g, '/').replace(/^([A-Za-z]:)/, 'file:///$1'));
  const dir = tmp();
  const f = write(dir, 'src/steps/s.steps.ts', "When('x', async () => { await this.page.getByRole('button').click(); });");
  assert.equal(lintFile(f).length, 2);
});

// ---------- auto-heal-trigger ----------
function healRun(command) {
  const dir = tmp();
  write(dir, 'reports/summary.json', { scenarios: [{ file: 'a.feature', scenario: 'S', status: 'failed', feature: 'F' }] });
  return hook('auto-heal-trigger.mjs', { tool_input: { command } }, dir);
}
test('auto-heal: fires on real runs, including env-prefixed and test:scenario', () => {
  for (const cmd of ['npm test', 'npm run test:smoke', 'RETRIES=0 npm run test:scenario -- "x"', 'TAGS= ALLURE_REPORT=off npm test -- --name x', 'cd /p && npx cucumber-js']) {
    assert.equal(healRun(cmd).status, 2, cmd);
  }
});
test('auto-heal: ignores non-runs', () => {
  for (const cmd of ['npm run test:unit', 'npm run test:dry', 'cp scripts/run-tests.js x', 'grep cucumber-js README.md', 'npm run test:autoheal']) {
    assert.equal(healRun(cmd).status, 0, cmd);
  }
});
