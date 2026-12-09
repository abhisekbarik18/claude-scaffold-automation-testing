#!/usr/bin/env bash
# Idempotent: creates the Cucumber.js + Playwright framework in the project root. Never overwrites existing files.
set -euo pipefail
ROOT="$(pwd)"
TPL="$ROOT/.claude/skills/framework-bootstrap/templates"

command -v node >/dev/null || { echo "ERROR: Node.js >= 18 is required"; exit 1; }
[ -f package.json ] || npm init -y >/dev/null

echo "→ Installing dependencies"
npm install -D @cucumber/cucumber @playwright/test typescript@5 ts-node @types/node dotenv exceljs
echo "→ Installing Chromium"
npx playwright install chromium

echo "→ Copying templates (skip existing)"
( cd "$TPL" && find . -type f ) | while read -r f; do
  dest="$ROOT/${f#./}"
  mkdir -p "$(dirname "$dest")"
  if [ -e "$dest" ]; then echo "  skip  ${f#./}"; else cp "$TPL/$f" "$dest"; echo "  add   ${f#./}"; fi
done
[ -f .env ] || cp .env.example .env
mkdir -p src/components reports .claude/artifacts/plan .claude/artifacts/exploration

npm pkg set scripts.test="node scripts/run-tests.js" \
            scripts.test:smoke="node scripts/run-tests.js --tags @smoke" \
            scripts.test:dry="node scripts/check-steps.js" \
            scripts.test:autoheal="node scripts/auto-heal.js" \
            scripts.typecheck="tsc --noEmit" >/dev/null

echo "→ Typecheck + dry run"
npx tsc --noEmit
node scripts/check-steps.js
echo "✔ Framework ready. Set BASE_URL in .env, add .feature files under features/, then run /automate."
