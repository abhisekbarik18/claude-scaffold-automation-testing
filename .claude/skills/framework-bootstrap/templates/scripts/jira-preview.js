#!/usr/bin/env node
// Builds the Jira comments for the last run WITHOUT posting anything. `npm run jira:preview`
//
// Linking (tags are the user's; never edited by the harness):
//   @story:<KEY> on the Feature  -> the user story. Cucumber passes feature tags down to every scenario.
//   @test:<KEY>  on a Scenario   -> the test case (a plain Jira issue).
//
// Output (one entry per ticket):
//   kind "test"  - result comment on each test case
//   kind "story" - one roll-up comment per story listing all its scenarios; scenarios without @test are listed
//                  as "no test case linked" and reported as warnings
// Files: reports/jira-updates.json (read by the jira-sync skill) and reports/jira-updates.md (for review).
// Posting happens only through the Atlassian MCP after the user approves (see .claude/skills/jira-sync).
const fs = require('node:fs');

const KEY = '([A-Z][A-Z0-9_]+-\\d+)';
const STORY = new RegExp(`^@story:${KEY}$`);
const TEST = new RegExp(`^@test:${KEY}$`);
const LABEL = { passed: 'PASSED', failed: 'FAILED', skipped: 'SKIPPED', undefined: 'NOT IMPLEMENTED', pending: 'PENDING', ambiguous: 'AMBIGUOUS' };
const label = (s) => LABEL[s] ?? String(s).toUpperCase();

/** Masks values that must never leave the machine (passwords from the environment). */
function mask(text) {
  let out = text ?? '';
  for (const s of [process.env.USER_PASSWORD].filter(Boolean)) out = out.split(s).join('****');
  return out;
}

/** Pure: summary.json content -> { updates[], warnings[] }. Exported for unit tests. */
function buildUpdates(summary, { now = new Date(), reportUrl = process.env.ALLURE_REPORT_URL || process.env.BUILD_URL } = {}) {
  const warnings = [];
  const tests = new Map();   // test key  -> { story, scenarios[] }
  const stories = new Map(); // story key -> scenarios[] (each with .testKeys)

  for (const s of summary.scenarios ?? []) {
    const storyKeys = [];
    const testKeys = [];
    for (const t of s.tags ?? []) {
      if (/^@story:/i.test(t)) { const m = STORY.exec(t); m ? storyKeys.push(m[1]) : warnings.push(`invalid tag ${t} on "${s.scenario}" (use @story:PROJ-10)`); }
      else if (/^@test:/i.test(t)) { const m = TEST.exec(t); m ? testKeys.push(m[1]) : warnings.push(`invalid tag ${t} on "${s.scenario}" (use @test:PROJ-123)`); }
      else if (/^@jira:/i.test(t)) warnings.push(`${t} on "${s.scenario}" is no longer used: tag the feature @story:<KEY> and the scenario @test:<KEY>`);
    }
    const story = storyKeys[0];
    if (storyKeys.length > 1) warnings.push(`"${s.scenario}" has several stories (${storyKeys.join(', ')}); using ${story}`);
    for (const k of testKeys) {
      if (!tests.has(k)) tests.set(k, { story, scenarios: [] });
      tests.get(k).scenarios.push(s);
    }
    if (story) {
      if (!stories.has(story)) stories.set(story, []);
      stories.get(story).push({ ...s, testKeys });
      if (!testKeys.length) warnings.push(`"${s.scenario}" (story ${story}) has no @test:<KEY> tag — listed in the story roll-up only`);
    }
  }

  const footer = reportUrl ? `Report: ${reportUrl}` : 'Report: Allure report generated on the test machine (reports/allure-report).';
  const failLines = (s) => (s.status === 'passed' ? [] : [
    ...(s.failedStep ? [`  Failed step: ${s.failedStep}`] : []),
    ...(s.error ? [`  Error: ${mask(s.error.split('\n')[0]).replace(/^Error:\s*/, '').slice(0, 300)}`] : []),
  ]);
  const updates = [];

  for (const [key, { story, scenarios }] of tests) {
    const failed = scenarios.filter((s) => s.status !== 'passed');
    const overall = failed.length ? 'FAILED' : 'PASSED';
    const comment = [
      `Automated test result: ${overall}`,
      ...(story ? [`User story: ${story}`] : []),
      `Run: ${now.toISOString()}`,
      '',
      ...scenarios.flatMap((s) => [`- ${label(s.status)}: ${s.scenario} (${s.file}:${s.line})`, ...failLines(s)]),
      '',
      footer,
    ].join('\n');
    updates.push({ kind: 'test', key, story: story ?? null, overall, scenarios: scenarios.map((s) => ({ name: s.scenario, status: s.status })), comment, posted: false });
  }

  for (const [key, scenarios] of stories) {
    const passed = scenarios.filter((s) => s.status === 'passed').length;
    const overall = passed === scenarios.length ? 'PASSED' : 'FAILED';
    const comment = [
      `Automated test run for this story: ${overall} (${passed}/${scenarios.length} test case(s) passed)`,
      `Run: ${now.toISOString()}`,
      '',
      ...scenarios.flatMap((s) => [
        `- ${label(s.status)}: ${s.testKeys.length ? s.testKeys.join(', ') : '(no test case linked)'} — ${s.scenario}`,
        ...(s.status !== 'passed' && s.failedStep ? [`  Failed step: ${s.failedStep}`] : []),
      ]),
      '',
      footer,
    ].join('\n');
    updates.push({ kind: 'story', key, overall, scenarios: scenarios.map((s) => ({ name: s.scenario, status: s.status, tests: s.testKeys })), comment, posted: false });
  }
  return { updates, warnings };
}

if (require.main === module) {
  const file = 'reports/summary.json';
  if (!fs.existsSync(file)) { console.error('No reports/summary.json — run the tests first.'); process.exit(1); }
  const { updates, warnings } = buildUpdates(JSON.parse(fs.readFileSync(file, 'utf8')));
  warnings.forEach((w) => console.warn(`  ! ${w}`));
  fs.writeFileSync('reports/jira-updates.json', JSON.stringify({ generatedAt: new Date().toISOString(), warnings, updates }, null, 2));
  const section = (u) => [`## ${u.kind === 'story' ? 'Story' : 'Test case'} ${u.key} — ${u.overall}`, '```', u.comment, '```', ''];
  const md = ['# Jira updates (preview — nothing posted yet)', '',
    ...(warnings.length ? ['**Warnings**', ...warnings.map((w) => `- ${w}`), ''] : []),
    ...(updates.length ? [...updates.filter((u) => u.kind === 'test'), ...updates.filter((u) => u.kind === 'story')].flatMap(section)
      : ['No scenario in the last run has a @story:<KEY> or @test:<KEY> tag.'])];
  fs.writeFileSync('reports/jira-updates.md', md.join('\n'));
  const n = (k) => updates.filter((u) => u.kind === k).length;
  console.log(updates.length ? `✔ previewed ${n('test')} test case and ${n('story')} story comment(s) in reports/jira-updates.md (not posted)` : '! no @story/@test tags in the last run — nothing to update');
}

module.exports = { buildUpdates };
