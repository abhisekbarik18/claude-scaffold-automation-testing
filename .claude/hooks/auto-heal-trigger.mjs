#!/usr/bin/env node
// PostToolUse(Bash) hook — automatic healing trigger.
// After a test run (npm test / cucumber-js / run-tests.js) it reads reports/summary.json.
// Failures  -> exit 2 with instructions, so Claude immediately starts the test-runner-healer (no user prompt).
// Green run -> resets counters. Limits: same failing set x3, or 10 triggers total => stop and report.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

const MAX_SAME = Number(process.env.HEAL_ATTEMPTS ?? 3);
const MAX_TOTAL = 10;

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let cmd = '';
  try { cmd = JSON.parse(raw)?.tool_input?.command ?? ''; } catch { process.exit(0); }

  // Only commands that EXECUTE a run (at the start, or after && ; |) — not `cp scripts/run-tests.js …` or `grep cucumber-js`.
  // Optional env-var prefixes (`RETRIES=0 TAGS= npm test`) are allowed; `test:unit`, `test:dry`, `test:autoheal` never match.
  const isTestRun = /(^|&&|;|\|\|?)\s*(\w+=\S*\s+)*(npm\s+(run\s+)?test(:smoke|:allure|:scenario)?(?![\w:-])|node\s+scripts[\\/]run-tests\.js|npx\s+cucumber-js)/.test(cmd.trim());
  const isNotRun = /(test:dry|test:unit|check-steps|--dry-run|-p\s+dry|--help|test:autoheal)/.test(cmd);
  if (!isTestRun || isNotRun) process.exit(0);

  const root = process.env.CLAUDE_PROJECT_DIR || process.cwd();
  const summaryFile = path.join(root, 'reports/summary.json');
  const stateFile = path.join(root, 'reports/heal-state.json');
  if (!fs.existsSync(summaryFile) || Date.now() - fs.statSync(summaryFile).mtimeMs > 180_000) process.exit(0); // no fresh results

  let summary;
  try { summary = JSON.parse(fs.readFileSync(summaryFile, 'utf8')); } catch { process.exit(0); }
  const bad = (summary.scenarios ?? []).filter((s) => ['failed', 'undefined', 'ambiguous', 'pending'].includes(s.status));

  if (!bad.length) { fs.rmSync(stateFile, { force: true }); process.exit(0); } // green: reset

  const sig = crypto.createHash('sha1').update(bad.map((b) => `${b.file}:${b.scenario}:${b.status}`).sort().join('|')).digest('hex').slice(0, 12);
  let st = { signature: '', same: 0, total: 0 };
  try { st = JSON.parse(fs.readFileSync(stateFile, 'utf8')); } catch { /* first failure */ }
  st.same = st.signature === sig ? st.same + 1 : 1;
  st.signature = sig;
  st.total += 1;
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));

  const list = bad.slice(0, 10).map((b) => `  - [${b.status}] ${b.feature} › ${b.scenario} — ${b.failedStep ?? ''}\n      ${(b.error ?? '').split('\n')[0]}`).join('\n');
  const more = bad.length > 10 ? `\n  … and ${bad.length - 10} more (see reports/summary.md)` : '';

  if (st.same > MAX_SAME || st.total > MAX_TOTAL) {
    console.error(`AUTO-HEAL LIMIT REACHED (same failures ${st.same - 1}/${MAX_SAME} attempts, ${st.total - 1}/${MAX_TOTAL} total).\n` +
      `${bad.length} scenario(s) still not passing:\n${list}${more}\n` +
      `Do NOT attempt further fixes. Run the report-analyst agent, then tell the user what remains failing, the evidence, and your hypotheses (likely app defects or missing test data).`);
    process.exit(2);
  }

  console.error(`AUTO-HEAL attempt ${st.same}/${MAX_SAME}: ${bad.length} scenario(s) not passing:\n${list}${more}\n\n` +
    `If you are the main/orchestrating agent: delegate NOW to the test-runner-healer subagent (do not ask the user).\n` +
    `If you are already the test-runner-healer: continue the healing loop from the test-healing skill; do not delegate.\n` +
    `Never edit .feature files, weaken assertions or delete scenarios. App defects are reported, not masked.`);
  process.exit(2);
});
