import type { Page } from '@playwright/test';
import { ExamplePage } from './ExamplePage';
// <pages:imports>

/** One instance of each page object per scenario, created lazily. Builder appends at the markers. */
export class PageManager {
  private readonly cache = new Map<string, unknown>();
  constructor(private readonly page: Page) {}

  private get<T>(key: string, make: () => T): T {
    if (!this.cache.has(key)) this.cache.set(key, make());
    return this.cache.get(key) as T;
  }

  get examplePage() { return this.get('example', () => new ExamplePage(this.page)); }
  // <pages:getters>
}
