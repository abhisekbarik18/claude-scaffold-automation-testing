import { setWorldConstructor, World, type IWorldOptions } from '@cucumber/cucumber';
import fs from 'node:fs';
import type { BrowserContext, Download, Page } from '@playwright/test';
import { saveDownload, MAX_ATTACH_BYTES, type SavedDownload } from '../utils/downloads';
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
  /** Steps that reached AfterStep; compared with the pickle's step count to detect skipped steps. */
  stepsRun = 0;
  /** Current scenario name (set in the Before hook); used to group downloads per scenario. */
  scenarioName = 'scenario';

  constructor(options: IWorldOptions) { super(options); }

  init(context: BrowserContext, page: Page) {
    this.context = context;
    this.page = page;
    this.pages = new PageManager(page);
  }

  /** Resolve {{env.X}}, {{json:...}}, {{excel:...}}, {{uuid}} … tokens in a step argument. */
  data(text: string): Promise<string> { return TestData.resolve(text); }

  /**
   * Saves a downloaded file to reports/downloads/<scenario>/ and attaches it to the current step in Allure
   * (and the Cucumber HTML report). Files over MAX_ATTACH_BYTES are saved but only their path is attached.
   * Usage in a step:  const file = await this.attachDownload(await this.pages.reportsPage.exportCsv());
   */
  async attachDownload(download: Download, label?: string): Promise<SavedDownload> {
    const saved = await saveDownload(download, this.scenarioName);
    const name = label ? `${label} - ${saved.fileName}` : saved.fileName;
    if (saved.bytes > MAX_ATTACH_BYTES) {
      this.attach(`Download too large to embed (${saved.bytes} bytes). Saved at: ${saved.filePath}`, { mediaType: 'text/plain', fileName: `${name}.txt` });
    } else {
      this.attach(fs.readFileSync(saved.filePath), { mediaType: saved.mediaType, fileName: name });
    }
    this.logger.info(`attached download ${saved.fileName} (${saved.bytes} bytes) from ${saved.filePath}`);
    return saved;
  }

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
