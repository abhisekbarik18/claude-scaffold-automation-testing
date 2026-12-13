#!/usr/bin/env node
// Preflight for the Playwright MCP server used by app-explorer / test-runner-healer.
// Checks: .mcp.json shape (no bare `npx` on Windows, pinned package, no removed flags),
// the pinned package is installed, its Chromium build is installed, and the server answers
// `initialize` + `tools/list` over stdio with the browser tools the agents need.
// Usage: npm run mcp:check   (exit 0 = ready, 1 = not ready; prints the fix for each problem)
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawn } = require('node:child_process');

const REQUIRED_TOOLS = ['browser_navigate', 'browser_snapshot', 'browser_click', 'browser_type', 'browser_fill_form',
  'browser_take_screenshot', 'browser_wait_for', 'browser_network_requests', 'browser_console_messages', 'browser_close'];
const REMOVED_FLAGS = ['--save-trace']; // rejected by @playwright/mcp >= 0.0.8x → server exits → "Connection closed"
const problems = [];
const ok = (m) => console.log(`  ✔ ${m}`);
const bad = (m, fix) => { problems.push(m); console.log(`  ✖ ${m}\n      fix: ${fix}`); };

console.log('Playwright MCP preflight');
let server;
try {
  server = JSON.parse(fs.readFileSync('.mcp.json', 'utf8')).mcpServers?.playwright;
} catch (e) { bad(`.mcp.json unreadable: ${e.message}`, 'restore .mcp.json from the scaffold'); }

if (server) {
  const args = server.args ?? [];
  if (/^npx(\.cmd)?$/.test(server.command) && process.platform === 'win32')
    bad('.mcp.json uses bare `npx` — Claude Code on Windows cannot spawn it (CONNECTION_CLOSED)', 'use "command": "node", "args": ["node_modules/@playwright/mcp/cli.js", ...]');
  else ok(`command: ${server.command} ${args[0] ?? ''}`);
  if (args.some((a) => /@latest$/.test(a))) bad('MCP package is unpinned (@latest)', 'pin it: npm i -D --save-exact @playwright/mcp@<version>');
  for (const f of REMOVED_FLAGS) if (args.includes(f)) bad(`unsupported flag ${f}`, `remove ${f} from .mcp.json args`);
  if (args.includes('--headless')) console.log('  • headless mode configured (remove --headless to watch exploration)');
  else ok('headed browser (default)');
}

const cli = path.resolve('node_modules/@playwright/mcp/cli.js');
if (!fs.existsSync(cli)) bad('@playwright/mcp not installed', 'npm install');
else ok(`@playwright/mcp ${JSON.parse(fs.readFileSync('node_modules/@playwright/mcp/package.json', 'utf8')).version}`);

// Chromium revision bundled with the MCP's own playwright-core must be installed.
try {
  const bj = 'node_modules/@playwright/mcp/node_modules/playwright-core/browsers.json';
  const file = fs.existsSync(bj) ? bj : 'node_modules/playwright-core/browsers.json';
  const rev = JSON.parse(fs.readFileSync(file, 'utf8')).browsers.find((b) => b.name === 'chromium').revision;
  const home = process.env.PLAYWRIGHT_BROWSERS_PATH || (process.platform === 'win32'
    ? path.join(process.env.LOCALAPPDATA || '', 'ms-playwright')
    : process.platform === 'darwin' ? path.join(os.homedir(), 'Library/Caches/ms-playwright') : path.join(os.homedir(), '.cache/ms-playwright'));
  if (fs.existsSync(path.join(home, `chromium-${rev}`))) ok(`chromium-${rev} installed`);
  else bad(`chromium-${rev} (needed by MCP) not installed in ${home}`, 'npm run mcp:install-browser');
} catch (e) { console.log(`  • could not verify browser revision: ${e.message}`); }

if (!server || !fs.existsSync(cli)) return finish();

// Live probe: speak MCP JSON-RPC over stdio.
const child = spawn(process.execPath, [cli, ...(server.args ?? []).slice(1)], { stdio: ['pipe', 'pipe', 'pipe'] });
let out = '';
let err = '';
const timer = setTimeout(() => { bad('MCP server did not answer tools/list within 30s', 'run the server command manually to see its error'); child.kill(); }, 30_000);
child.stdout.on('data', (c) => {
  out += c;
  const line = out.split('\n').find((l) => l.includes('"id":2'));
  if (!line) return;
  clearTimeout(timer);
  const names = (JSON.parse(line).result?.tools ?? []).map((t) => t.name);
  const missing = REQUIRED_TOOLS.filter((t) => !names.includes(t));
  if (missing.length) bad(`server is missing tools: ${missing.join(', ')}`, 'update agent tool lists to the current tool names');
  else ok(`server answered with ${names.length} tools`);
  child.kill();
});
child.stderr.on('data', (c) => (err += c));
child.on('exit', (code) => {
  clearTimeout(timer);
  if (!out.includes('"id":2') && !problems.length) bad(`server exited (code ${code}) before answering: ${err.trim().split('\n')[0] ?? ''}`, 'fix the error above, then restart Claude Code');
  finish();
});
const send = (m) => child.stdin.write(JSON.stringify(m) + '\n');
send({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'mcp-check', version: '1' } } });
send({ jsonrpc: '2.0', method: 'notifications/initialized' });
send({ jsonrpc: '2.0', id: 2, method: 'tools/list' });

function finish() {
  if (finish.done) return; finish.done = true;
  if (problems.length) {
    console.log(`\nNOT READY (${problems.length} problem(s)). After fixing, restart Claude Code and approve the "playwright" server (claude mcp list).`);
    process.exit(1);
  }
  console.log('\nREADY. In Claude Code, `claude mcp list` should show playwright ✓ connected (restart the session after .mcp.json changes).');
  process.exit(0);
}
