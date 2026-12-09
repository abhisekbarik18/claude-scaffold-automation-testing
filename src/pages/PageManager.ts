import type { Page } from '@playwright/test';
import { LoginPage } from './LoginPage';
import { InventoryPage } from './InventoryPage';
// <pages:imports>

/** One instance of each page object per scenario, created lazily. Builder appends at the markers. */
export class PageManager {
  private readonly cache = new Map<string, unknown>();
  constructor(private readonly page: Page) {}

  private get<T>(key: string, make: () => T): T {
    if (!this.cache.has(key)) this.cache.set(key, make());
    return this.cache.get(key) as T;
  }

  get loginPage() { return this.get('login', () => new LoginPage(this.page)); }
  get inventoryPage() { return this.get('inventory', () => new InventoryPage(this.page)); }
  // <pages:getters>
}
