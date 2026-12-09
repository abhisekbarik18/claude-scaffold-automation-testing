import { Then } from '@cucumber/cucumber';
import { expect } from '@playwright/test';
import type { CustomWorld } from '../support/world';

Then('I should see the heading {string}', async function (this: CustomWorld, text: string) {
  await expect(this.pages.examplePage.heading).toHaveText(await this.data(text));
});
