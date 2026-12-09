#!/usr/bin/env node
// PostToolUse hook for src/pages, src/components, src/steps. Exit 2 => stderr goes back to Claude to fix.
import fs from 'node:fs';

let raw = '';
process.stdin.on('data', (c) => (raw += c));
process.stdin.on('end', () => {
  let file = '';
  try { file = JSON.parse(raw)?.tool_input?.file_path ?? ''; } catch { process.exit(0); }
  const rel = file.replace(/\\/g, '/');
  const isPage = /\/src\/(pages|components)\/.+\.ts$/.test(rel);
  const isStep = /\/src\/steps\/.+\.ts$/.test(rel);
  if (!(isPage || isStep) || !fs.existsSync(file)) process.exit(0);

  const rules = [
    [/waitForTimeout\s*\(/, 'waitForTimeout is banned — use auto-waiting or web-first assertions.'],
    [/console\.log\(/, 'Use Logger (src/utils/logger.ts) instead of console.log.'],
  ];
  if (isPage) rules.push(
    [/locator\(\s*['"`]\s*(\/\/|xpath=)/, 'XPath locators are banned — use getByRole/getByLabel/getByText/getByTestId.'],
    [/nth-child|:nth-of-type/, 'nth-child selectors are brittle — scope by role/name or a container.'],
    [/page\.\$\$?\(/, 'Use page.locator()/getBy* instead of page.$ / page.$$ (no auto-wait).'],
  );
  if (isStep) rules.push(
    [/\.getBy[A-Z]\w*\(|\.locator\(/, 'Locators belong in page objects — call a page-object action/getter (or use an exposed readonly locator field).'],
    [/\b(Given|When|Then)\(.*=>/, 'Step definitions must use `function` (not an arrow) so `this` is the World.'],
  );

  const problems = [];
  fs.readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (/lint-ignore/.test(line)) return;
    for (const [re, msg] of rules) if (re.test(line)) problems.push(`${rel}:${i + 1}  ${msg}\n    > ${line.trim()}`);
  });
  if (problems.length) {
    console.error('Lint failed:\n' + problems.join('\n') + '\nFix these (append `// lint-ignore: <reason>` only with a written justification).');
    process.exit(2);
  }
});
