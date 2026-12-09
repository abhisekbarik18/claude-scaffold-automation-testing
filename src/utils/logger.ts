import fs from 'node:fs';
import path from 'node:path';

type Level = 'debug' | 'info' | 'warn' | 'error';
const ORDER: Record<Level, number> = { debug: 0, info: 1, warn: 2, error: 3 };
const LOG_DIR = path.resolve(process.cwd(), 'reports/logs');
const LOG_FILE = path.join(LOG_DIR, 'run.log');

/** Dependency-free logger: console + reports/logs/run.log. Masks USER_PASSWORD. */
export class Logger {
  constructor(private readonly scope: string) {
    fs.mkdirSync(LOG_DIR, { recursive: true });
  }
  private mask(msg: string) {
    const secrets = [process.env.USER_PASSWORD].filter(Boolean) as string[];
    return secrets.reduce((m, s) => m.split(s).join('****'), msg);
  }
  private write(level: Level, msg: string, meta?: unknown) {
    const min = (process.env.LOG_LEVEL as Level) || 'info';
    if (ORDER[level] < ORDER[min]) return;
    const worker = process.env.CUCUMBER_WORKER_ID ?? '-';
    const line = `${new Date().toISOString()} [${level.toUpperCase()}] [w${worker}] [${this.scope}] ${this.mask(msg)}` +
      (meta ? ` ${this.mask(JSON.stringify(meta))}` : '');
    fs.appendFileSync(LOG_FILE, line + '\n');
    if (level !== 'debug') process.stdout.write(line + '\n');
  }
  debug(m: string, meta?: unknown) { this.write('debug', m, meta); }
  info(m: string, meta?: unknown) { this.write('info', m, meta); }
  warn(m: string, meta?: unknown) { this.write('warn', m, meta); }
  error(m: string, meta?: unknown) { this.write('error', m, meta); }
}
