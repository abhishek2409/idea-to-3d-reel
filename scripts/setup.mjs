#!/usr/bin/env node
/* node <skill>/scripts/setup.mjs [work folder]      makes a work folder with everything a film needs, and installs the drawing tools there.
   Run it once per computer (or once per chat, where the computer is thrown away after the chat). It needs Node 22 or newer and the npm registry. */
import fs from 'node:fs'; import path from 'node:path'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
const here = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), to = path.resolve(process.argv[2] || 'reel-studio'), major = +process.versions.node.split('.')[0];
if (major < 22) { console.error(`\nThis computer has Node ${process.versions.node}. The drawing tools need Node 22 or newer: https://nodejs.org\n`); process.exit(1); }
fs.mkdirSync(to, { recursive: true }); for (const d of ['engine', 'scripts', 'assets', 'starters']) if (here !== to) fs.cpSync(path.join(here, d), path.join(to, d), { recursive: true, force: true }); fs.copyFileSync(path.join(here, 'scripts', 'package.json'), path.join(to, 'package.json')); fs.mkdirSync(path.join(to, 'films'), { recursive: true });
console.log('Work folder:', to, '\nInstalling the drawing tools (about 200 MB)...'); const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const go = a => spawnSync(npm, a, { cwd: to, stdio: ['ignore', 'pipe', 'pipe'], encoding: 'utf8', shell: process.platform === 'win32' }); let r = go(['install', '--no-audit', '--no-fund', '--loglevel=error', '--allow-scripts=gl']);
if (r.status !== 0 && !fs.existsSync(path.join(to, 'node_modules', 'three'))) r = go(['install', '--no-audit', '--no-fund', '--loglevel=error', '--ignore-scripts']); // one refused download should not cost the rest
if (r.status !== 0) { console.error(`\nnpm could not install the tools:\n${(r.stderr || r.stdout || String(r.error)).slice(-1200)}\n\nIf this computer may not reach registry.npmjs.org, allow that site (in the Claude apps: Settings > Capabilities, network access) and run this again.\n`); process.exit(1); }
if (!['node_modules/gl/build/Release/webgl.node'].some(f => fs.existsSync(path.join(to, f)))) { const q = go(['rebuild', 'gl', '--allow-scripts=gl']); if (q.status !== 0) console.log('The drawing layer "gl" did not install; check.mjs says what that means here.'); }
const c = spawnSync(process.execPath, [path.join(to, 'scripts', 'check.mjs')], { stdio: 'inherit' }); console.log(`\nNext:  cd "${to}"`); process.exit(c.status ?? 0);
