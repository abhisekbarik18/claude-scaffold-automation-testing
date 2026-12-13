import { Given, When, Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world';
import { DataTable } from '@cucumber/cucumber';

/** Steps for Navigation and User Interface features */

// Given steps
Given('the user is on the sauce demo login page', async function (this: CustomWorld) {
  await this.pages.loginPage.navigate();
});

// When steps
When('the user is logged in with username {string} and password {string}', async function (this: CustomWorld, username: string, password: string) {
  const resolvedUsername = await this.data(username);
  const resolvedPassword = await this.data(password);
  await this.pages.loginPage.login(resolvedUsername, resolvedPassword);
});

When('the user clicks on the hamburger menu button', async function (this: CustomWorld) {
  await this.pages.inventoryPage.clickHamburgerMenu();
});

// Then steps
Then('the side navigation menu should open', async function (this: CustomWorld) {
  await this.pages.inventoryPage.assertSideMenuOpen();
});

Then('the following menu items should be displayed:', async function (this: CustomWorld, dataTable: DataTable) {
  const rows = dataTable.hashes();
  const expectedItems = rows.map(row => row['Menu Item']).filter(item => item);
  await this.pages.inventoryPage.assertMenuItems(expectedItems);
});