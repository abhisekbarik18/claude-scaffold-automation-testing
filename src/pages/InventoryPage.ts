import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from './BasePage';

/** Inventory page (post-login) — generated from manifest */
export class InventoryPage extends BasePage {
  readonly path = '/inventory.html';
  protected readonly readyIndicator: Locator;

  // Locators (data-test attribute per manifest selector)
  readonly inventoryContainer: Locator;
  readonly menuButton: Locator;
  readonly cartLink: Locator;
  readonly productSort: Locator;

  // Side menu locators
  readonly sideMenu: Locator;
  readonly menuItemAllItems: Locator;
  readonly menuItemAbout: Locator;
  readonly menuItemLogout: Locator;
  readonly menuItemResetAppState: Locator;
  readonly closeMenuButton: Locator;

  constructor(page: Page) {
    super(page);
    this.inventoryContainer = page.getByTestId('inventory-container');
    this.menuButton = page.getByRole('button', { name: 'Open Menu' });
    this.cartLink = page.getByTestId('shopping-cart-link');
    this.productSort = page.getByTestId('product-sort-container');

    // Side menu elements — verified in a live MCP snapshot (2026-12-13): items are buttons, "About" is a link
    this.sideMenu = page.getByRole('navigation');
    this.menuItemAllItems = this.sideMenu.getByRole('button', { name: 'All Items' });
    this.menuItemAbout = this.sideMenu.getByRole('link', { name: 'About' });
    this.menuItemLogout = this.sideMenu.getByRole('button', { name: 'Logout' });
    this.menuItemResetAppState = this.sideMenu.getByRole('button', { name: 'Reset App State' });
    this.closeMenuButton = page.getByRole('button', { name: 'Close Menu' });

    this.readyIndicator = this.inventoryContainer;
  }

  /** Assert that the user is logged in (inventory container visible). */
  async assertLoggedIn(): Promise<void> {
    await this.waitUntilLoaded();
  }

  /** Click the hamburger menu button to open side menu. */
  async clickHamburgerMenu(): Promise<void> {
    await this.click(this.menuButton, 'hamburger menu button');
    await expect(this.closeMenuButton, 'side menu did not open').toBeVisible();
  }

  /** Assert side navigation menu is open. */
  async assertSideMenuOpen(): Promise<void> {
    await expect(this.sideMenu).toBeVisible();
  }

  /** Assert that expected menu items are displayed in the side menu. */
  async assertMenuItems(expectedItems: string[]): Promise<void> {
    const itemLocators = new Map<string, Locator>([
      ['All Items', this.menuItemAllItems],
      ['About', this.menuItemAbout],
      ['Logout', this.menuItemLogout],
      ['Reset App State', this.menuItemResetAppState],
    ]);

    for (const item of expectedItems) {
      const locator = itemLocators.get(item);
      if (!locator) {
        throw new Error(`Unknown menu item: ${item}`);
      }
      await expect(locator).toBeVisible();
    }
  }

  /** Get the page title text. */
  async getTitle(): Promise<string> {
    return this.page.title();
  }
}