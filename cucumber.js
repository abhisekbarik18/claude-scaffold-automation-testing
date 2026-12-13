// Cucumber.js configuration. Values come from .env (loaded here, before the config is built) or the shell:
//   TAGS="@smoke" PARALLEL=3 RETRIES=1 HEADED=1 SCREENSHOTS=every|failed|off ALLURE_REPORT=open|generate|off
// Shell values win over .env. TEST_ENV=qa additionally loads .env.qa (override).
const dotenv = require('dotenv');
dotenv.config({ quiet: true });
if (process.env.TEST_ENV) dotenv.config({ path: `.env.${process.env.TEST_ENV}`, override: true, quiet: true });
// Project setting: the app's test-id attribute for getByTestId (hooks.ts default is data-testid). .env / shell still win.
process.env.TEST_ID_ATTRIBUTE ??= 'data-test';

const base = {
  requireModule: ['ts-node/register'],
  require: ['src/support/**/*.ts', 'src/steps/**/*.ts'],
  paths: ['features/**/*.feature'],
  formatOptions: { snippetInterface: 'async-await' },
  retry: Number(process.env.RETRIES || 0),
  parallel: Number(process.env.PARALLEL || 1),
  ...(process.env.TAGS ? { tags: process.env.TAGS } : {}),
};

module.exports = {
  default: {
    ...base,
    format: ['progress-bar', 'html:reports/cucumber.html', 'json:reports/cucumber.json', 'junit:reports/cucumber.xml', 'allure-cucumberjs/reporter'],
    formatOptions: { ...base.formatOptions, resultsDir: 'reports/allure-results' },
  },
  // npm run test:dry (scripts/check-steps.js) uses this profile to find undefined/ambiguous steps
  dry: { ...base, dryRun: true, format: ['summary', 'snippets'] },
};
