import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Reference implementation — real page objects are generated from .claude/artifacts/exploration/manifest.json */
export class ExamplePage extends BasePage {
  readonly path = '/';
  protected readonly readyIndicator: Locator;
  readonly heading: Locator;

  constructor(page: Page) {
    super(page);
    this.heading = page.getByRole('heading', { level: 1 });
    this.readyIndicator = this.heading;
  }

  /** Visible text of the main heading. */
  async headingText(): Promise<string> {
    return (await this.heading.innerText()).trim();
  }
}
