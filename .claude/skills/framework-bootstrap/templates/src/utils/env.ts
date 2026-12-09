import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';

/**
 * .env access. Loads `.env`, then `.env.<TEST_ENV>` (override) once.
 *   Env.get('BASE_URL')            -> string | undefined
 *   Env.require('USER_PASSWORD')   -> throws a clear error if missing
 *   Env.number('PARALLEL', 1) / Env.bool('HEADED', false)
 *   Env.readFile('.env.qa')        -> parsed object WITHOUT touching process.env
 */
export class Env {
  private static loaded = false;

  static load(): void {
    if (this.loaded) return;
    this.loaded = true;
    const root = process.cwd();
    dotenv.config({ path: path.join(root, '.env'), quiet: true });
    const target = process.env.TEST_ENV;
    if (target) dotenv.config({ path: path.join(root, `.env.${target}`), override: true, quiet: true });
  }

  static get(key: string, fallback?: string): string | undefined {
    this.load();
    const v = process.env[key];
    return v === undefined || v === '' ? fallback : v;
  }

  static require(key: string): string {
    const v = this.get(key);
    if (v === undefined) throw new Error(`Missing required environment variable "${key}". Set it in .env (or .env.${process.env.TEST_ENV ?? '<TEST_ENV>'}).`);
    return v;
  }

  static number(key: string, fallback: number): number {
    const v = this.get(key);
    const n = v === undefined ? NaN : Number(v);
    return Number.isNaN(n) ? fallback : n;
  }

  static bool(key: string, fallback = false): boolean {
    const v = this.get(key);
    return v === undefined ? fallback : ['1', 'true', 'yes', 'on'].includes(v.toLowerCase());
  }

  static readFile(file: string): Record<string, string> {
    const p = path.isAbsolute(file) ? file : path.resolve(process.cwd(), file);
    if (!fs.existsSync(p)) throw new Error(`Env file not found: ${p}`);
    return dotenv.parse(fs.readFileSync(p));
  }
}
