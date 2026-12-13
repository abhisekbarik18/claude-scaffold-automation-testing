#!/usr/bin/env bash
# Idempotent: creates the Cucumber.js + Playwright framework in the project root. Never overwrites existing files.
set -euo pipefail
ROOT="$(pwd)"
TPL="$ROOT/.claude/skills/framework-bootstrap/templates"

command -v node >/dev/null || { echo "ERROR: Node.js >= 18 is required"; exit 1; }
[ -f package.json ] || npm init -y >/dev/null

echo "→ Installing dependencies"
npm install -D @cucumber/cucumber @playwright/test typescript@5 ts-node @types/node dotenv exceljs allure allure-cucumberjs allure-js-commons
npm install -D --save-exact @playwright/mcp@0.0.86   # pinned: .mcp.json runs it via node (no npx; Windows-safe)
echo "→ Installing Chromium (test runner + Playwright MCP builds)"
npx playwright install chromium
node node_modules/@playwright/mcp/node_modules/playwright/cli.js install chromium

echo "→ Copying templates (skip existing)"
( cd "$TPL" && find . -type f ) | while read -r f; do
  dest="$ROOT/${f#./}"
  mkdir -p "$(dirname "$dest")"
  if [ -e "$dest" ]; then echo "  skip  ${f#./}"; else cp "$TPL/$f" "$dest"; echo "  add   ${f#./}"; fi
done
[ -f .env ] || cp .env.example .env
mkdir -p src/components reports/exploration artifacts/plan artifacts/exploration

npm pkg set scripts.test="node scripts/run-tests.js" \
            scripts.test:smoke="node scripts/run-tests.js --tags @smoke" \
            scripts.test:dry="node .claude/hooks/lint-locators.mjs --all && node scripts/check-steps.js" \
            scripts.test:unit="node --test \"tests/unit/*.test.js\"" \
            scripts.plan:validate="node scripts/validate-plan.js" \
            scripts.artifacts:backup="node scripts/backup-artifacts.js" \
            scripts.templates:check="node scripts/check-templates.js" \
            scripts.jira:preview="node scripts/jira-preview.js" \
            scripts.test:autoheal="node scripts/auto-heal.js" \
            scripts.typecheck="tsc --noEmit" \
            scripts.test:allure="node scripts/run-tests.js --allure=open" \
            scripts.allure:generate="allure generate reports/allure-results -o reports/allure-report --clean" \
            scripts.allure:open="allure open reports/allure-report --host 127.0.0.1" \
            scripts.mcp:install-browser="node node_modules/@playwright/mcp/node_modules/playwright/cli.js install chromium" \
            scripts.mcp:check="node scripts/check-mcp.js" \
            scripts.manifest:validate="node scripts/validate-manifest.js" \
            scripts.scenario:find="node scripts/find-scenario.js" \
            scripts.test:scenario="node scripts/run-tests.js --scenario" \
            scripts.generate="node scripts/generate-from-manifest.js" >/dev/null

echo "→ Typecheck + dry run"
npx tsc --noEmit
npm run test:dry
echo "✔ Framework ready. Set BASE_URL in .env, add .feature files under features/, then run /automate."
