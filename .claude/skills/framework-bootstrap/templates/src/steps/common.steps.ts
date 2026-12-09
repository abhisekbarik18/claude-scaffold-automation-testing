import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world';

// Generic, app-agnostic steps. App-specific steps go in <feature>.steps.ts.

Given('I open the application', async function (this: CustomWorld) {
  await this.page.goto('/');
});

When('I navigate to {string}', async function (this: CustomWorld, path: string) {
  await this.page.goto(await this.data(path));
});

Then('the page title should contain {string}', async function (this: CustomWorld, text: string) {
  await expect(this.page).toHaveTitle(new RegExp((await this.data(text)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
});

Then('the URL should contain {string}', async function (this: CustomWorld, text: string) {
  await expect(this.page).toHaveURL(new RegExp((await this.data(text)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});
