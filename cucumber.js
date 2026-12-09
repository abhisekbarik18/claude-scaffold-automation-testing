// Cucumber.js configuration. Override at runtime: TAGS="@smoke" PARALLEL=3 RETRIES=1 HEADED=1 npm test
const base = {
  requireModule: ['ts-node/register'],
  require: ['src/support/**/*.ts', 'src/steps/**/*.ts'],
  paths: ['features/**/*.feature'],
  formatOptions: { snippetInterface: 'async-await' },
  retry: Number(process.env.RETRIES ?? 0),
  parallel: Number(process.env.PARALLEL ?? 1),
  ...(process.env.TAGS ? { tags: process.env.TAGS } : {}),
};

module.exports = {
  default: {
    ...base,
    format: ['progress-bar', 'html:reports/cucumber.html', 'json:reports/cucumber.json', 'junit:reports/cucumber.xml', 'allure-cucumberjs/reporter'],
    formatOptions: {
      ...base.formatOptions,
      resultsDir: 'reports/allure-results',
    },
  },
  // npm run test:dry (scripts/check-steps.js) uses this profile to find undefined/ambiguous steps
  dry: { ...base, dryRun: true, format: ['summary', 'snippets'] },
};
