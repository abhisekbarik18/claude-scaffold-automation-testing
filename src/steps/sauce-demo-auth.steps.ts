import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world';

/** Steps for Sauce Demo Authentication features */

Given('I am on the login page', async function (this: CustomWorld) {
  await this.pages.loginPage.navigate();
});

When('I enter valid credentials', async function (this: CustomWorld) {
  const username = await this.data('standard_user');
  const password = await this.data('secret_sauce');
  await this.pages.loginPage.fillCredentials(username, password);
});

When('I click the login button', async function (this: CustomWorld) {
  await this.pages.loginPage.clickLogin();
});

Then('I should be logged in successfully', async function (this: CustomWorld) {
  await this.pages.inventoryPage.assertLoggedIn();
  await expect(this.page).toHaveURL(/.*inventory\.html/);
});

// --- Steps for auth.feature (different wording) ---

Given('the user is on the Sauce Demo login page {string}', async function (this: CustomWorld, _url: string) {
  await this.pages.loginPage.navigate();
});

When('the user enters username {string}', async function (this: CustomWorld, username: string) {
  const resolvedUsername = await this.data(username);
  await this.pages.loginPage.fillUsername(resolvedUsername);
});

When('the user enters password {string}', async function (this: CustomWorld, password: string) {
  const resolvedPassword = await this.data(password);
  await this.pages.loginPage.fillPassword(resolvedPassword);
});

When('the user clicks the login button', async function (this: CustomWorld) {
  await this.pages.loginPage.clickLogin();
});

Then('the user should be redirected to the products page', async function (this: CustomWorld) {
  await expect(this.page).toHaveURL(/.*inventory\.html/);
});

Then('the user should see the products catalog', async function (this: CustomWorld) {
  await this.pages.inventoryPage.assertLoggedIn();
});

Then('the user should see an error message {string}', async function (this: CustomWorld, expectedError: string) {
  const resolvedError = await this.data(expectedError);
  const actualError = await this.pages.loginPage.getErrorText();
  expect(actualError).toBe(resolvedError);
});

Then('the user should remain on the login page', async function (this: CustomWorld) {
  await this.pages.loginPage.assertOnLoginPage();
});