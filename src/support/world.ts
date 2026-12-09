import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import type { BrowserContext, Page } from '@playwright/test';
import { attachment, epic, feature, story, suite, parentSuite, subSuite, owner, severity, label, description } from 'allure-js-commons';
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

  /** Attach content to Allure report. */
  attachAllure(name: string, content: string | Buffer, type: string): void {
    attachment(name, content, type);
  }

  /** Set Allure severity level. */
  setAllureSeverity(sev: 'blocker' | 'critical' | 'normal' | 'minor' | 'trivial'): void {
    severity(sev);
  }

  /** Set Allure label (e.g., epic, feature, story, owner). */
  setAllureLabel(name: string, value: string): void {
    label(name, value);
  }

  /** Set Allure description (supports Markdown). */
  setAllureDescription(desc: string): void {
    description(desc);
  }

  /** Convenience methods for common labels. */
  setAllureEpic(name: string): void { epic(name); }
  setAllureFeature(name: string): void { feature(name); }
  setAllureStory(name: string): void { story(name); }
  setAllureOwner(name: string): void { owner(name); }
  setAllureSuite(name: string): void { suite(name); }
  setAllureParentSuite(name: string): void { parentSuite(name); }
  setAllureSubSuite(name: string): void { subSuite(name); }
}

setWorldConstructor(CustomWorld);
