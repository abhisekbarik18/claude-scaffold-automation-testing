#!/usr/bin/env node
// Resolve a scenario title to one scenario in features/**/*.feature.
//   node scripts/find-scenario.js "<title>"   -> prints JSON {file,line,name,tags,feature}, exit 0
//   exit 1: no match (prints closest titles) or several matches (prints all) — caller must ask the user.
// Match order: exact name · ID before " - " · case-insensitive substring.
const fs = require('node:fs');
const path = require('node:path');
const { Parser, AstBuilder, GherkinClassicTokenMatcher } = require('@cucumber/gherkin');
const { IdGenerator } = require('@cucumber/messages');

function featureFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    return e.isDirectory() ? featureFiles(p) : e.name.endsWith('.feature') ? [p] : [];
  });
}

function allScenarios(root = 'features') {
  const out = [];
  for (const file of featureFiles(root)) {
    let doc;
    try {
      doc = new Parser(new AstBuilder(IdGenerator.uuid()), new GherkinClassicTokenMatcher()).parse(fs.readFileSync(file, 'utf8')).feature;
    } catch (e) {
      console.error(`[find-scenario] cannot parse ${file}: ${e.message.split('\n')[0]}`);
      continue;
    }
    if (!doc) continue;
    const featureTags = doc.tags.map((t) => t.name);
    const walk = (children) => {
      for (const c of children) {
        if (c.rule) walk(c.rule.children);
        if (!c.scenario) continue;
        out.push({
          file: file.split(path.sep).join('/'), line: c.scenario.location.line, name: c.scenario.name.trim(),
          tags: [...new Set([...featureTags, ...c.scenario.tags.map((t) => t.name)])], feature: doc.name,
        });
      }
    };
    walk(doc.children);
  }
  return out;
}

const norm = (s) => s.toLowerCase().replace(/\s+/g, ' ').trim();
const idOf = (s) => s.split(' - ')[0].trim();

function resolve(title, scenarios) {
  const q = norm(title);
  const stages = [
    (s) => norm(s.name) === q,
    (s) => norm(idOf(s.name)) === q || norm(idOf(s.name)) === norm(idOf(title)),
    (s) => norm(s.name).includes(q),
  ];
  for (const test of stages) {
    const hits = scenarios.filter(test);
    if (hits.length) return hits;
  }
  return [];
}

function closest(title, scenarios, n = 5) {
  const words = new Set(norm(title).split(/[^a-z0-9]+/).filter(Boolean));
  return scenarios
    .map((s) => ({ s, score: norm(s.name).split(/[^a-z0-9]+/).filter((w) => words.has(w)).length }))
    .sort((a, b) => b.score - a.score).slice(0, n).map((x) => x.s);
}

module.exports = { allScenarios, resolve };

if (require.main === module) {
  const title = process.argv.slice(2).join(' ').trim();
  if (!title) { console.error('usage: node scripts/find-scenario.js "<scenario title>"'); process.exit(2); }
  const scenarios = allScenarios();
  const hits = resolve(title, scenarios);
  if (hits.length === 1) { console.log(JSON.stringify(hits[0])); process.exit(0); }
  const list = hits.length ? hits : closest(title, scenarios);
  console.error(hits.length ? `AMBIGUOUS: ${hits.length} scenarios match "${title}":` : `NOT FOUND: no scenario matches "${title}". Closest:`);
  for (const s of list) console.error(`  ${s.file}:${s.line}  ${s.name}`);
  process.exit(1);
}
