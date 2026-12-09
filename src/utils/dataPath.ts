import fs from 'node:fs';
import path from 'node:path';

/** Resolve a data file: absolute path, else ./data/<file>, else ./<file>. */
export function resolveDataFile(file: string): string {
  if (path.isAbsolute(file)) return file;
  const candidates = [path.resolve(process.cwd(), 'data', file), path.resolve(process.cwd(), file)];
  const hit = candidates.find((c) => fs.existsSync(c));
  if (!hit) throw new Error(`Data file not found: "${file}" (looked in ${candidates.join(', ')})`);
  return hit;
}
