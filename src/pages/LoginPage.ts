import type { Locator, Page } from '@playwright/test';
import { expect } from '@playwright/test';
import { BasePage } from './BasePage';
import { InventoryPage } from './InventoryPage';

/** Login page — generated from manifest */
export class LoginPage extends BasePage {
  readonly path = '/';
  protected readonly readyIndicator: Locator;

  // Locators (using role/label/placeholder per locator strategy; login button uses data-test)
  readonly usernameInput: Locator;
  readonly passwordInput: Locator;
  readonly loginButton: Locator;
  readonly errorContainer: Locator;

  constructor(page: Page) {
    super(page);
    this.usernameInput = page.getByPlaceholder('Username');
    this.passwordInput = page.getByPlaceholder('Password');
    this.loginButton = page.getByTestId('login-button');
    this.errorContainer = page.getByTestId('error');
    this.readyIndicator = this.usernameInput;
  }

  /** Navigate to the login page and wait until loaded. */
  async navigate(): Promise<this> {
    return this.open();
  }

  /** Fill username and password fields. */
  async fillCredentials(username: string, password: string): Promise<void> {
    await this.fill(this.usernameInput, username, 'username');
    await this.fill(this.passwordInput, password, 'password', { sensitive: true });
  }

  /** Fill only the username field. */
  async fillUsername(username: string): Promise<void> {
    await this.fill(this.usernameInput, username, 'username');
  }

  /** Fill only the password field. */
  async fillPassword(password: string): Promise<void> {
    await this.fill(this.passwordInput, password, 'password', { sensitive: true });
  }

  /** Click the login button. */
  async clickLogin(): Promise<void> {
    await this.click(this.loginButton, 'login button');
  }

  /** Perform login with username and password, returns InventoryPage. */
  async login(username: string, password: string): Promise<InventoryPage> {
    await this.fillCredentials(username, password);
    await this.clickLogin();
    const inventoryPage = new InventoryPage(this.page);
    await inventoryPage.waitUntilLoaded();
    return inventoryPage;
  }

  /** Get error message text if visible. */
  async getErrorText(): Promise<string | null> {
    if (await this.errorContainer.isVisible()) {
      return (await this.errorContainer.innerText()).trim();
    }
    return null;
  }

  /** Assert that the user is still on the login page (URL is / and username field visible). */
  async assertOnLoginPage(): Promise<void> {
    await expect(this.page).toHaveURL(/\/$/);
    await expect(this.usernameInput).toBeVisible();
  }
}