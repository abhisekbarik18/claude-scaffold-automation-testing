import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world';

// Generic, app-agnostic steps. App-specific steps go in <feature>.steps.ts.

// --- Allure metadata steps ---

Given('the test has severity {string}', async function (this: CustomWorld, severity: string) {
  this.setAllureSeverity(severity as 'blocker' | 'critical' | 'normal' | 'minor' | 'trivial');
});

Given('the test belongs to epic {string}', async function (this: CustomWorld, epic: string) {
  this.setAllureEpic(epic);
});

Given('the test belongs to feature {string}', async function (this: CustomWorld, feature: string) {
  this.setAllureFeature(feature);
});

Given('the test belongs to story {string}', async function (this: CustomWorld, story: string) {
  this.setAllureStory(story);
});

Given('the test has owner {string}', async function (this: CustomWorld, owner: string) {
  this.setAllureOwner(owner);
});

Given('the test has description {string}', async function (this: CustomWorld, description: string) {
  this.setAllureDescription(description);
});

Given('the test belongs to suite {string}', async function (this: CustomWorld, suite: string) {
  this.setAllureSuite(suite);
});

// --- Navigation steps ---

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
