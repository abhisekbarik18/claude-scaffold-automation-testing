#!/usr/bin/env node
// Headless auto-heal for CI / nightly / terminal use (no interactive Claude session needed).
//   npm run test:autoheal            (HEAL_ATTEMPTS=3 by default)
// Runs the suite; on failure asks Claude Code (`claude -p`) to heal, then re-runs. Requires the Claude Code CLI, logged in.
const { spawnSync } = require('node:child_process');
const MAX = Number(process.env.HEAL_ATTEMPTS ?? 3);
const shell = process.platform === 'win32';

for (let attempt = 0; ; attempt++) {
  const run = spawnSync('node', ['scripts/run-tests.js', ...process.argv.slice(2)], { stdio: 'inherit' });
  if (run.status === 0) { console.log(attempt ? `✔ Green after ${attempt} heal attempt(s).` : '✔ Green.'); process.exit(0); }
  if (attempt >= MAX) { console.error(`✘ Still failing after ${MAX} heal attempt(s). See reports/summary.md`); process.exit(run.status ?? 1); }
  console.log(`\n⚕ Auto-heal attempt ${attempt + 1}/${MAX}…\n`);
  const prompt =
    'Use the test-runner-healer agent to heal the failing scenarios listed in reports/summary.md. ' +
    'Follow the test-healing skill. Do not edit .feature files or weaken assertions; report app defects. ' +
    'Do not ask questions. Finish with a one-paragraph summary of changes.';
  const heal = spawnSync('claude', ['-p', prompt, '--permission-mode', 'acceptEdits'], { stdio: 'inherit', shell });
  if (heal.error || heal.status !== 0) { console.error('✘ Could not run `claude -p` (is Claude Code CLI installed and logged in?)'); process.exit(1); }
}
