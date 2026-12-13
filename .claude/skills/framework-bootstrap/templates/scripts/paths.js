// Single source of truth for where pipeline JSON and evidence live. Shared by validate-manifest.js and generate-from-manifest.js.
// artifacts/  = reusable, committed knowledge (grows scenario by scenario; merge, never overwrite).
// reports/    = run output and evidence (git-ignored).
module.exports = {
  manifest: 'artifacts/exploration/manifest.json',
  plan: 'artifacts/plan/scenario-plan.json',
  screenshots: 'reports/exploration',
  mcpOutput: 'reports/mcp-output',
  healState: 'reports/heal-state.json',
  buildGaps: 'reports/BUILD_GAPS.md',
};
