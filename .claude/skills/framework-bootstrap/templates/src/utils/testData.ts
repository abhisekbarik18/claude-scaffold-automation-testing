import { randomUUID } from 'node:crypto';
import { Env } from './env';
import { JsonData } from './jsonReader';
import { ExcelData } from './excelReader';

/**
 * Resolves {{tokens}} inside any string coming from a feature file, so scenarios can reference
 * data instead of hard-coding it. Steps call:  const user = await this.data(arg);
 *
 *   {{env.USER_NAME}}                                   .env value (required; error if missing)
 *   {{json:users.json#admin.username}}                  JSON path
 *   {{excel:login.xlsx#Sheet1#TestCase=TC01#Password}}  Excel: file#sheet#column=value#returnColumn
 *   {{uuid}}  {{timestamp}}  {{random.email}}  {{random.number:6}}  {{random.string:8}}
 */
export class TestData {
  static async resolve(input: string): Promise<string> {
    const re = /\{\{\s*([^}]+?)\s*\}\}/g;
    const matches = [...input.matchAll(re)];
    if (!matches.length) return input;
    let out = '';
    let last = 0;
    for (const m of matches) {
      out += input.slice(last, m.index) + (await this.token(m[1]));
      last = (m.index ?? 0) + m[0].length;
    }
    return out + input.slice(last);
  }

  private static async token(t: string): Promise<string> {
    if (t.startsWith('env.') || t.startsWith('env:')) return Env.require(t.slice(4));
    if (t.startsWith('json:')) {
      const [file, p] = t.slice(5).split('#');
      return String(JsonData.get(file, p));
    }
    if (t.startsWith('excel:')) {
      const [file, sheet, where, column] = t.slice(6).split('#');
      const [k, ...v] = where.split('=');
      return String(await ExcelData.value(file, sheet || undefined, { [k]: v.join('=') }, column));
    }
    const [kind, arg] = t.split(':');
    switch (kind) {
      case 'uuid': return randomUUID();
      case 'timestamp': return String(Date.now());
      case 'random.email': return `qa.${Date.now()}.${Math.floor(Math.random() * 1e4)}@example.com`;
      case 'random.number': return String(Math.floor(Math.random() * 10 ** Number(arg ?? 6))).padStart(Number(arg ?? 6), '0');
      case 'random.string': return Math.random().toString(36).slice(2, 2 + Number(arg ?? 8));
      default: throw new Error(`Unknown data token "{{${t}}}"`);
    }
  }

  /** Format rows as a Gherkin Examples table (used by scripts/examples-from-data.ts). */
  static toExamples(rows: Record<string, unknown>[]): string {
    if (!rows.length) return '';
    const cols = Object.keys(rows[0]);
    const line = (cells: unknown[]) => `      | ${cells.map((c) => String(c ?? '')).join(' | ')} |`;
    return ['    Examples:', line(cols), ...rows.map((r) => line(cols.map((c) => r[c])))].join('\n');
  }
}
