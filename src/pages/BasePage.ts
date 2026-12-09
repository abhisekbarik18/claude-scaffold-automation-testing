import { expect, type Locator, type Page } from '@playwright/test';
import { Logger } from '../utils/logger';

/**
 * Every page object extends this. Interactions go through the helpers so they are logged
 * and consistently auto-waited. Page objects expose ACTIONS and data getters; scenario
 * assertions live in step definitions.
 */
export abstract class BasePage {
  protected readonly log: Logger;
  /** Path relative to BASE_URL, e.g. '/login' */
  abstract readonly path: string;
  /** Element that is visible only once this page has finished loading. */
  protected abstract readonly readyIndicator: Locator;

  constructor(protected readonly page: Page) {
    this.log = new Logger(this.constructor.name);
  }

  async open(): Promise<this> {
    this.log.info(`open ${this.path}`);
    await this.page.goto(this.path);
    await this.waitUntilLoaded();
    return this;
  }

  async waitUntilLoaded(): Promise<void> {
    await expect(this.readyIndicator, `${this.constructor.name} did not finish loading`).toBeVisible();
  }

  protected async click(target: Locator, what: string) {
    this.log.info(`click ${what}`);
    await target.click();
  }

  protected async fill(target: Locator, value: string, what: string, opts: { sensitive?: boolean } = {}) {
    this.log.info(`fill ${what} = ${opts.sensitive ? '****' : value}`);
    await target.fill(value);
  }

  protected async select(target: Locator, option: string, what: string) {
    this.log.info(`select ${what} = ${option}`);
    await target.selectOption(option);
  }

  protected async check(target: Locator, what: string, state = true) {
    this.log.info(`${state ? 'check' : 'uncheck'} ${what}`);
    await target.setChecked(state);
  }

  async title(): Promise<string> { return this.page.title(); }
  url(): string { return this.page.url(); }
}
