#!/usr/bin/env node
// Snapshot artifacts/ (plan + manifest) to reports/backup/<timestamp>/ before a pipeline stage writes to it.
// `npm run artifacts:backup`. Keeps the 10 most recent snapshots. Restore by copying a snapshot back.
const fs = require('node:fs');
const path = require('node:path');
const paths = require('./paths');

const stamp = new Date().toISOString().replace(/[:.]/g, '-');
const dir = path.join('reports', 'backup', stamp);
let copied = 0;
for (const f of [paths.plan, paths.manifest]) {
  if (!fs.existsSync(f)) continue;
  const dest = path.join(dir, f);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(f, dest);
  copied++;
}
const root = path.join('reports', 'backup');
if (fs.existsSync(root)) {
  const old = fs.readdirSync(root).sort().slice(0, -10);
  for (const d of old) fs.rmSync(path.join(root, d), { recursive: true, force: true });
}
console.log(copied ? `✔ backed up ${copied} file(s) to ${dir}` : '! nothing to back up (artifacts/ is empty)');
