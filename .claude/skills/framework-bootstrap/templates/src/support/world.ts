import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { BrowserContext, Page } from '@playwright/test';
import { PageManager } from '../pages/PageManager';
import { TestData } from '../utils/testData';
import { Logger } from '../utils/logger';

/** Per-scenario state. In steps use:  Given('...', async function (this: CustomWorld, arg: string) { ... }) */
export class CustomWorld extends World {
  context!: BrowserContext;
  page!: Page;
  pages!: PageManager;
  readonly logger = new Logger('scenario');
  /** Scratch space to pass values between steps of one scenario. */
  readonly scenario: Record<string, unknown> = {};
  consoleErrors: string[] = [];
  failedRequests: string[] = [];

  constructor(options: IWorldOptions) { super(options); }

  init(context: BrowserContext, page: Page) {
    this.context = context;
    this.page = page;
    this.pages = new PageManager(page);
  }

  /** Resolve {{env.X}}, {{json:...}}, {{excel:...}}, {{uuid}} … tokens in a step argument. */
  data(text: string): Promise<string> { return TestData.resolve(text); }
}

setWorldConstructor(CustomWorld);
