import fs from 'node:fs';
import { resolveDataFile } from './dataPath';

/**
 * JSON test data.
 *   JsonData.read('users.json')                       -> whole document
 *   JsonData.get('users.json', 'admin.username')      -> value at path (dot / [index] syntax)
 *   JsonData.get('users.json', 'list[1].username')
 *   JsonData.rows('users.json', 'list')               -> array at path (for data-driven loops)
 */
export class JsonData {
  private static cache = new Map<string, unknown>();

  static read<T = any>(file: string): T {
    const p = resolveDataFile(file);
    const key = `${p}:${fs.statSync(p).mtimeMs}`;
    if (!this.cache.has(key)) this.cache.set(key, JSON.parse(fs.readFileSync(p, 'utf8')));
    return this.cache.get(key) as T;
  }

  static get<T = any>(file: string, pathExpr: string, fallback?: T): T {
    const tokens = pathExpr.replace(/\[(\d+)\]/g, '.$1').split('.').filter(Boolean);
    let cur: any = this.read(file);
    for (const t of tokens) {
      if (cur === null || cur === undefined || !(t in Object(cur))) {
        if (fallback !== undefined) return fallback;
        throw new Error(`JSON path "${pathExpr}" not found in ${file} (stopped at "${t}")`);
      }
      cur = cur[t];
    }
    return cur as T;
  }

  static rows<T = Record<string, unknown>>(file: string, pathExpr?: string): T[] {
    const v = pathExpr ? this.get(file, pathExpr) : this.read(file);
    if (!Array.isArray(v)) throw new Error(`Expected an array at "${pathExpr ?? '<root>'}" in ${file}`);
    return v as T[];
  }
}
