#!/usr/bin/env node
// Deterministic manifest -> page-object generator. `npm run generate`
// Reads artifacts/exploration/manifest.json and writes src/pages/<ClassName>.ts for every page, then registers
// it in PageManager. NEVER overwrites an existing file. Anything it cannot express is emitted as a
// `// BUILD-GAP:` comment and listed in reports/BUILD_GAPS.md. Step definitions are NOT generated (they carry the user's wording).
const fs = require('node:fs');
const path = require('node:path');
const paths = require('./paths');

const manifest = JSON.parse(fs.readFileSync(paths.manifest, 'utf8'));
const pages = manifest.pages ?? [];
const gaps = [];
const gap = (page, msg) => { gaps.push(`- **${page}**: ${msg}`); return `// BUILD-GAP: ${msg}`; };
const byName = new Map(pages.map((p) => [p.name, p]));
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const lcfirst = (s) => s[0].toLowerCase() + s.slice(1);
const q = (s) => JSON.stringify(s);

function method(p, a) {
  const params = (a.params ?? []);
  const sig = params.map((x) => `${x}: string`).join(', ');
  const dest = a.navigatesTo ? byName.get(a.navigatesTo) : undefined;
  const lines = [];
  for (const step of a.sequence ?? []) {
    const m = /^(fill|click|select|check)\s+(\w+)(?:\s*<-\s*(\w+))?(\s*\(sensitive\))?\s*$/.exec(step);
    if (!m) { lines.push(`    ${gap(p.name, `${a.name}: cannot map step "${step}"`)}`); continue; }
    const [, verb, key, param, sens] = m;
    const el = (p.elements ?? []).find((e) => e.key === key);
    if (!el) { lines.push(`    ${gap(p.name, `${a.name}: unknown element "${key}"`)}`); continue; }
    const what = q(el.name || key);
    if (verb === 'click') lines.push(`    await this.click(this.${key}, ${what});`);
    else if (verb === 'fill') lines.push(`    await this.fill(this.${key}, ${param}, ${what}${sens ? ', { sensitive: true }' : ''});`);
    else if (verb === 'select') lines.push(`    await this.select(this.${key}, ${param}, ${what});`);
    else lines.push(`    await this.check(this.${key}, ${what});`);
  }
  if (dest) {
    lines.push(`    const next = new ${dest.className}(this.page);`, '    await next.waitUntilLoaded();', '    return next;');
  }
  const ret = dest ? `Promise<${dest.className}>` : 'Promise<void>';
  return `  /** ${a.name}${params.length ? ` (${params.join(', ')})` : ''}. */\n  async ${a.name}(${sig}): ${ret} {\n${lines.join('\n')}\n  }`;
}

function render(p) {
  const imports = new Set();
  for (const a of p.actions ?? []) { const d = a.navigatesTo && byName.get(a.navigatesTo); if (d && d.className !== p.className) imports.add(d.className); }
  const body = [];
  if ((p.frames ?? []).length) body.push(`  ${gap(p.name, 'frames are not generated; add frameLocator by hand')}`);
  if ((p.components ?? []).length) body.push(`  ${gap(p.name, 'components are not generated; create src/components by hand')}`);
  const fields = (p.elements ?? []).map((e) => `  readonly ${e.key}: Locator;${e.unique === false ? ` ${gap(p.name, `${e.key} is not unique: scope it to a container`).replace('// ', '// ')}` : ''}`);
  const inits = (p.elements ?? []).map((e) => `    this.${e.key} = page.${e.locator};`);
  const ready = p.readyIndicator?.key;
  const getters = (p.getters ?? []).map((g) => {
    if (g.returns !== 'string') return `  ${gap(p.name, `getter ${g.name} returns "${g.returns}": write by hand`)}`;
    return `  /** Visible text of ${g.element}. */\n  async ${g.name}(): Promise<string> {\n    return (await this.${g.element}.innerText()).trim();\n  }`;
  });
  return [
    "import type { Locator, Page } from '@playwright/test';",
    "import { BasePage } from './BasePage';",
    ...[...imports].map((c) => `import { ${c} } from './${c}';`),
    '',
    `/** ${p.name} page — generated from artifacts manifest (npm run generate). */`,
    `export class ${p.className} extends BasePage {`,
    `  readonly path = ${q(p.path)};`,
    ...body,
    ...fields,
    '  protected readonly readyIndicator: Locator;',
    '',
    '  constructor(page: Page) {',
    '    super(page);',
    ...inits,
    ready ? `    this.readyIndicator = this.${ready};` : `    this.readyIndicator = page.locator('body'); ${gap(p.name, 'no readyIndicator in manifest')}`,
    '  }',
    '',
    ...[...(p.actions ?? []).map((a) => method(p, a)), ...getters].flatMap((m) => [m, '']),
    '}',
    '',
  ].join('\n');
}

function register(p) {
  const file = 'src/pages/PageManager.ts';
  let s = fs.readFileSync(file, 'utf8');
  if (s.includes(`new ${p.className}(`)) return false;
  s = s.replace('// <pages:imports>', `import { ${p.className} } from './${p.className}';\n// <pages:imports>`)
       .replace('  // <pages:getters>', `  get ${lcfirst(p.className)}() { return this.get(${q(p.name.toLowerCase())}, () => new ${p.className}(this.page)); }\n  // <pages:getters>`);
  fs.writeFileSync(file, s);
  return true;
}

// --stdout: preview every page as it would be generated, write nothing.
if (process.argv.includes('--stdout')) { for (const p of pages) console.log(`// ===== ${p.className}.ts =====\n${render(p)}`); process.exit(0); }

let created = 0;
for (const p of pages) {
  const out = path.join('src/pages', `${p.className}.ts`);
  if (fs.existsSync(out)) { console.log(`  skip  ${out} (exists)`); continue; }
  fs.writeFileSync(out, render(p));
  created++;
  console.log(`  add   ${out}${register(p) ? ' (+ PageManager)' : ''}`);
}
if (gaps.length) {
  fs.mkdirSync(path.dirname(paths.buildGaps), { recursive: true });
  fs.appendFileSync(paths.buildGaps, `\n## generate ${new Date().toISOString()}\n${gaps.join('\n')}\n`);
  console.log(`  ${gaps.length} BUILD-GAP(s) -> ${paths.buildGaps}`);
}
console.log(`✔ generate: ${created} page object(s) created, ${pages.length - created} kept. Next: write steps, then npm run typecheck && npm run test:dry.`);
