import { After, AfterAll, Before, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, firefox, webkit, expect, type Browser, type BrowserType } from '@playwright/test';
import fs from 'node:fs';
import { CustomWorld } from './world';
import { Env } from '../utils/env';
import { Logger } from '../utils/logger';

const log = new Logger('hooks');
let browser: Browser;
setDefaultTimeout(30_000);

BeforeAll(async function () {
  Env.load();
  expect.configure({ timeout: 7_000 });
  const engines: Record<string, BrowserType> = { chromium, firefox, webkit };
  const name = Env.get('BROWSER', 'chromium')!;
  if (!engines[name]) throw new Error(`Unknown BROWSER "${name}"`);
  browser = await engines[name].launch({ headless: !Env.bool('HEADED', false) });
  fs.mkdirSync('reports/traces', { recursive: true });
  try { fs.mkdirSync('reports/allure-results', { recursive: true }); } catch { /* ignore race condition */ }
});

Before(async function (this: CustomWorld, { pickle }) {
  const context = await browser.newContext({ baseURL: Env.get('BASE_URL'), viewport: { width: 1280, height: 720 } });
  await context.tracing.start({ screenshots: true, snapshots: true });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  page.setDefaultNavigationTimeout(20_000);
  page.on('console', (m) => { if (m.type() === 'error') this.consoleErrors.push(m.text()); });
  page.on('requestfailed', (r) => this.failedRequests.push(`${r.method()} ${r.url()} — ${r.failure()?.errorText}`));
  page.on('response', (r) => { if (r.status() >= 500) this.failedRequests.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
  this.init(context, page);
  log.info(`START  ${pickle.name}`);
});

After(async function (this: CustomWorld, { result, pickle }) {
  const failed = result?.status === Status.FAILED;
  log.info(`END    ${pickle.name} → ${result?.status}`);
  if (failed) {
    try { this.attach(await this.page.screenshot({ fullPage: true }), 'image/png'); } catch { /* page may be closed */ }
    if (this.consoleErrors.length) this.attach(this.consoleErrors.join('\n'), 'text/plain');
    if (this.failedRequests.length) this.attach(this.failedRequests.join('\n'), 'text/plain');
    const safe = pickle.name.replace(/[^\w-]+/g, '_').slice(0, 80);
    await this.context.tracing.stop({ path: `reports/traces/${safe}.zip` });
    log.error(`trace saved: reports/traces/${safe}.zip`);
  } else {
    await this.context.tracing.stop();
  }
  await this.context.close();
});

AfterAll(async function () { await browser?.close(); });
