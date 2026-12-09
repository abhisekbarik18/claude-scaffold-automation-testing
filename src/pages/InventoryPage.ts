import type { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

/** Inventory page (post-login) — generated from manifest */
export class InventoryPage extends BasePage {
  readonly path = '/inventory.html';
  protected readonly readyIndicator: Locator;

  // Locators (data-test attribute per manifest)
  readonly inventoryContainer: Locator;
  readonly menuButton: Locator;
  readonly cartLink: Locator;
  readonly productSort: Locator;

  constructor(page: Page) {
    super(page);
    this.inventoryContainer = page.locator('[data-test="inventory-container"]');
    this.menuButton = page.locator('[data-test="open-menu"]');
    this.cartLink = page.locator('[data-test="shopping-cart-link"]');
    this.productSort = page.locator('[data-test="product-sort-container"]');
    this.readyIndicator = this.inventoryContainer;
  }

  /** Assert that the user is logged in (inventory container visible). */
  async assertLoggedIn(): Promise<void> {
    await this.waitUntilLoaded();
  }

  /** Get the page title text. */
  async getTitle(): Promise<string> {
    return this.page.title();
  }
}