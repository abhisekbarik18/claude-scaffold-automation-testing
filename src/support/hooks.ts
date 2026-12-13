import { After, AfterAll, AfterStep, Before, BeforeAll, Status, setDefaultTimeout } from '@cucumber/cucumber';
import { chromium, firefox, webkit, expect, selectors, type Browser, type BrowserType } from '@playwright/test';
import fs from 'node:fs';
import { CustomWorld } from './world';
import { Env } from '../utils/env';
import { Logger } from '../utils/logger';

const log = new Logger('hooks');
let browser: Browser;
const attempts = new Map<string, number>(); // scenario name -> attempts so far (retries get distinct traces)
setDefaultTimeout(30_000);

/** SCREENSHOTS=every (default) | failed | off — controls per-step screenshots in Allure/Cucumber HTML. */
type ShotMode = 'every' | 'failed' | 'off';
const shotMode = (): ShotMode => {
  const v = (Env.get('SCREENSHOTS', 'every') ?? 'every').toLowerCase();
  return v === 'failed' || v === 'off' ? v : 'every';
};

// Hook names are shown by allure-cucumberjs as "Set up"/"Tear down" fixtures; unnamed hooks render as blank rows.
BeforeAll({ name: 'Launch browser' }, async function () {
  Env.load();
  expect.configure({ timeout: 7_000 });
  // getByTestId reads this attribute (Playwright default: data-testid). saucedemo uses data-test.
  selectors.setTestIdAttribute(Env.get('TEST_ID_ATTRIBUTE', 'data-testid')!);
  const engines: Record<string, BrowserType> = { chromium, firefox, webkit };
  const name = Env.get('BROWSER', 'chromium')!;
  if (!engines[name]) throw new Error(`Unknown BROWSER "${name}"`);
  browser = await engines[name].launch({ headless: !Env.bool('HEADED', false) });
  fs.mkdirSync('reports/traces', { recursive: true });
  try { fs.mkdirSync('reports/allure-results', { recursive: true }); } catch { /* ignore race condition */ }
});

Before({ name: 'Open browser context and page' }, async function (this: CustomWorld, { pickle }) {
  try {
    const context = await browser.newContext({ baseURL: Env.get('BASE_URL'), viewport: { width: 1280, height: 720 } });
    await context.tracing.start({ screenshots: true, snapshots: true });
    const page = await context.newPage();
    page.setDefaultTimeout(10_000);
    page.setDefaultNavigationTimeout(20_000);
    page.on('console', (m) => { if (m.type() === 'error') this.consoleErrors.push(m.text()); });
    page.on('requestfailed', (r) => this.failedRequests.push(`${r.method()} ${r.url()} — ${r.failure()?.errorText}`));
    page.on('response', (r) => { if (r.status() >= 500) this.failedRequests.push(`${r.status()} ${r.request().method()} ${r.url()}`); });
    this.init(context, page);
    this.scenarioName = pickle.name;
    log.info(`START  ${pickle.name}`);
    // Run log only: a this.log() here becomes an unnamed "Attachment" on every scenario's Set up fixture.
    log.info(`context opened (baseURL=${Env.get('BASE_URL') ?? '<unset>'}, viewport=1280x720, screenshots=${shotMode()})`);
  } catch (e) {
    // No page exists, so no screenshot is possible: record the error text instead.
    this.attach(String((e as Error).stack ?? e), { mediaType: 'text/plain', fileName: 'before-hook-error.txt' });
    throw e;
  }
});

// Step hooks are not Allure fixtures: attachments made here land inside the step that just ran.
// FAILED / PENDING / AMBIGUOUS steps get a full-page shot even in SCREENSHOTS=failed mode.
// Skipped and undefined steps never reach this hook (Cucumber skips it); the After hook covers them.
const PROBLEM: string[] = [Status.FAILED, Status.PENDING, Status.AMBIGUOUS];
AfterStep(async function (this: CustomWorld, { pickleStep, result }) {
  this.stepsRun += 1;
  const mode = shotMode();
  const problem = PROBLEM.includes(String(result?.status));
  if (mode === 'off' || (mode === 'failed' && !problem) || !this.page || this.page.isClosed()) return;
  try {
    const png = await this.page.screenshot({ fullPage: problem });
    const label = pickleStep.text.replace(/[^\w-]+/g, '_').slice(0, 60);
    this.attach(png, { mediaType: 'image/png', fileName: `${problem ? `${String(result?.status)}_` : ''}${label}.png` });
  } catch (e) {
    log.warn(`step screenshot skipped: ${(e as Error).message}`);
  }
});

After({ name: 'Collect evidence and close context' }, async function (this: CustomWorld, { result, pickle }) {
  const passed = result?.status === Status.PASSED;
  log.info(`END    ${pickle.name} → ${result?.status}`);
  if (!this.context) return; // Before hook failed before the context existed
  if (!passed) {
    // Steps after a failure are skipped and get no AfterStep: record the page state where the scenario stopped.
    if (this.stepsRun < pickle.steps.length && this.page && !this.page.isClosed()) {
      try {
        this.attach(await this.page.screenshot({ fullPage: true }), { mediaType: 'image/png', fileName: `state-at-stop_after_step_${this.stepsRun}_of_${pickle.steps.length}.png` });
      } catch (e) { log.warn(`state-at-stop screenshot skipped: ${(e as Error).message}`); }
    }
    if (this.consoleErrors.length) this.attach(this.consoleErrors.join('\n'), { mediaType: 'text/plain', fileName: 'console-errors.txt' });
    if (this.failedRequests.length) this.attach(this.failedRequests.join('\n'), { mediaType: 'text/plain', fileName: 'failed-requests.txt' });
    const safe = pickle.name.replace(/[^\w-]+/g, '_').slice(0, 80);
    const n = (attempts.get(pickle.name) ?? 0) + 1;
    attempts.set(pickle.name, n);
    const tracePath = `reports/traces/${safe}${n > 1 ? `-attempt${n}` : ''}.zip`;
    await this.context.tracing.stop({ path: tracePath });
    // Attached only when needed (non-passed scenario), with a name so the report shows what it is.
    this.attach(`Trace saved: ${tracePath}\nOpen with: npx playwright show-trace ${tracePath}`, { mediaType: 'text/plain', fileName: 'trace-path.txt' });
    log.error(`trace saved: ${tracePath}`);
  } else {
    await this.context.tracing.stop(); // passed: no evidence attached
  }
  await this.context.close();
});

AfterAll({ name: 'Close browser' }, async function () { await browser?.close(); });
