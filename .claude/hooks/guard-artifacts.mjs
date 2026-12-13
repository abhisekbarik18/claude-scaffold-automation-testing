#!/usr/bin/env node
// PreToolUse(Write|Edit|MultiEdit) hook — protects the shared, reusable JSON in artifacts/.
// Blocks (exit 2) a write to artifacts/plan/scenario-plan.json or artifacts/exploration/manifest.json that would:
//   - create the file while git (index or HEAD) still has a version of it  -> restore first, never start from empty
//   - produce invalid JSON
//   - drop an existing manifest page (by name) or an existing scenarioPlans key
// Also blocks any write under .claude/ outside agents/, commands/, skills/, hooks/, settings*.json and README.md
// (artifacts, screenshots and run output belong in artifacts/ and reports/).
// Everything else passes (exit 0). Merges that only add or change entries are allowed.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const GUARDED = {
  'artifacts/plan/scenario-plan.json': (j) => Object.keys(j?.scenarioPlans ?? {}).map((k) => `scenarioPlans["${k}"]`)
    .concat(j?.stepCatalogue ? ['legacy top-level plan'] : []),
  'artifacts/exploration/manifest.json': (j) => (Array.isArray(j?.pages) ? j.pages : []).map((p) => `page "${p.name}"`),
};

const block = (msg) => { console.error(`ARTIFACT GUARD: ${msg}\nartifacts/ is shared by every scenario: merge into it, never replace or drop entries.`); process.exit(2); };

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let input;
  try { input = JSON.parse(raw); } catch { process.exit(0); }
  const tool = input?.tool_name ?? '';
  const ti = input?.tool_input ?? {};
  const root = process.env.CLAUDE_PROJECT_DIR || input?.cwd || process.cwd();
  const abs = path.resolve(root, ti.file_path ?? '');
  const rel = path.relative(root, abs).replace(/\\/g, '/');

  // .claude/ holds harness configuration only. Plans, manifests, screenshots, logs and reports never go there.
  const HARNESS = /^\.claude\/(agents|commands|skills|hooks)\/|^\.claude\/(settings(\.local)?\.json|README\.md)$/;
  if (rel.startsWith('.claude/') && !HARNESS.test(rel)) {
    block(`${rel} is inside .claude/, which holds harness config only. Write plans/manifests to artifacts/ and screenshots, logs and run output to reports/.`);
  }
  if (/^\.claude\/skills\/[^/]+\/.*\.(png|jpe?g|zip|log|yml)$/i.test(rel) && !rel.includes('/templates/')) {
    block(`${rel}: run output does not belong in a skill folder. Use reports/.`);
  }

  const keysOf = GUARDED[rel];
  if (!keysOf) process.exit(0);

  const onDisk = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8') : null;
  if (onDisk === null) {
    let tracked = '';
    for (const ref of [`:${rel}`, `HEAD:${rel}`]) {
      try { tracked = execFileSync('git', ['show', ref], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); break; } catch { /* not tracked there */ }
    }
    if (tracked) block(`${rel} is missing on disk but git still has it. Restore it first (git checkout -- ${rel}, or git show :${rel}) and merge into it.`);
    process.exit(0); // genuinely new file
  }

  // Compute the content after this tool call.
  let next = onDisk;
  if (tool === 'Write') next = ti.content ?? '';
  else {
    const edits = tool === 'MultiEdit' ? ti.edits ?? [] : [ti];
    for (const ed of edits) {
      if (!next.includes(ed.old_string)) process.exit(0); // the tool itself will reject a non-matching edit
      next = ed.replace_all ? next.split(ed.old_string).join(ed.new_string) : next.replace(ed.old_string, () => ed.new_string);
    }
  }

  let before, after;
  try { before = JSON.parse(onDisk); } catch { process.exit(0); } // current file already broken: let the fix through
  try { after = JSON.parse(next); } catch (err) { block(`${rel} would become invalid JSON (${err.message}).`); }
  const kept = new Set(keysOf(after));
  const dropped = keysOf(before).filter((k) => !kept.has(k));
  if (dropped.length) block(`${rel} would drop ${dropped.length} existing entr${dropped.length > 1 ? 'ies' : 'y'}: ${dropped.slice(0, 5).join(', ')}${dropped.length > 5 ? ', …' : ''}.`);
  process.exit(0);
});
