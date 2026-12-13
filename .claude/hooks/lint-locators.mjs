#!/usr/bin/env node
// Locator / step lint for src/pages, src/components, src/steps.
//   Hook mode  (PostToolUse Write|Edit|MultiEdit): reads the tool call on stdin, lints that file. Exit 2 => Claude must fix.
//   CLI mode   (`node .claude/hooks/lint-locators.mjs --all`): lints every file, so edits made via Bash are caught too.
//              `npm run test:dry` runs this before the step check.
// Escape hatch: `// lint-ignore: <reason>` on the line. A reason of at least 10 characters is required.
import fs from 'node:fs';
import path from 'node:path';

const COMMON = [
  [/waitForTimeout\s*\(/, 'waitForTimeout is banned — use auto-waiting or web-first assertions.'],
  [/console\.log\(/, 'Use Logger (src/utils/logger.ts) instead of console.log.'],
  [/waitForSelector\s*\(/, 'waitForSelector is banned — use a manifest locator with expect(locator).toBeVisible().'],
  [/timeout:\s*\d{5,}/, 'Per-call timeouts of 10s+ hide readiness problems — fix the readiness signal instead.'],
];
const PAGE = [
  [/locator\(\s*['"`]\s*(\/\/|xpath=)/, 'XPath locators are banned — use getByRole/getByLabel/getByText/getByTestId.'],
  [/nth-child|:nth-of-type/, 'nth-child selectors are brittle — scope by role/name or a container.'],
  [/page\.\$\$?\(/, 'Use page.locator()/getBy* instead of page.$ / page.$$ (no auto-wait).'],
  [/document\.querySelector|\.dispatchEvent\(\s*['"`]click|force:\s*true/, 'Actionability bypass (JS click / dispatchEvent / force) hides real defects — use BasePage.click + web-first expect; report app defects.'],
  [/page\.evaluate\s*\(/, 'page.evaluate in a page object usually bypasses Playwright actionability — use locators and BasePage helpers.'],
  [/locator\(\s*['"`][^'"`]*\[\s*data-test(id)?\s*=/, 'Raw test-id CSS — use getByTestId(...) (the attribute is set once via TEST_ID_ATTRIBUTE in hooks.ts).'],
  [/\.first\(\)/, '.first() hides ambiguity — scope to a container or use a key-based accessor (allowed only with lint-ignore and a reason).'],
];
const STEP = [
  [/\.getBy[A-Z]\w*\(|\.locator\(/, 'Locators belong in page objects — call a page-object action/getter (or use an exposed readonly locator field).'],
  [/\b(Given|When|Then)\(.*=>/, 'Step definitions must use `function` (not an arrow) so `this` is the World.'],
];

/** Returns problem strings for one file (empty when clean or out of scope). */
export function lintFile(file) {
  const rel = file.replace(/\\/g, '/');
  const isPage = /(^|\/)src\/(pages|components)\/.+\.ts$/.test(rel);
  const isStep = /(^|\/)src\/steps\/.+\.ts$/.test(rel);
  if (!(isPage || isStep) || !fs.existsSync(file)) return [];
  const rules = [...COMMON, ...(isPage ? PAGE : []), ...(isStep ? STEP : [])];
  const problems = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    const ignore = /lint-ignore:\s*(.*)$/.exec(line);
    if (ignore && ignore[1].trim().length >= 10) return;
    if (ignore) problems.push(`${rel}:${i + 1}  lint-ignore needs a reason (10+ characters): // lint-ignore: <why this is safe>`);
    for (const [re, msg] of rules) if (re.test(line)) problems.push(`${rel}:${i + 1}  ${msg}\n    > ${line.trim()}`);
  });
  return problems;
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
}

function report(problems) {
  if (!problems.length) return;
  console.error('Lint failed:\n' + problems.join('\n') + '\nFix these (append `// lint-ignore: <reason>` only with a written justification).');
  process.exit(2);
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
if (isCli && process.argv.includes('--all')) {
  const files = ['src/pages', 'src/components', 'src/steps'].flatMap(walk);
  const problems = files.flatMap(lintFile);
  if (problems.length) { console.error(problems.join('\n')); console.error(`\nlint: ${problems.length} problem(s) in ${files.length} file(s)`); process.exit(1); }
  console.log(`✔ lint: ${files.length} file(s) clean`);
} else if (isCli) {
  let raw = '';
  process.stdin.on('data', (c) => (raw += c));
  process.stdin.on('end', () => {
    let file = '';
    try { file = JSON.parse(raw)?.tool_input?.file_path ?? ''; } catch { process.exit(0); }
    report(lintFile(file));
  });
}
