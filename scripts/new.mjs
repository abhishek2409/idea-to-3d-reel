#!/usr/bin/env node
/* node scripts/new.mjs films/my-idea kind=real       a film where a plain box becomes one real thing, effect by effect (from the hot-air balloon)
   node scripts/new.mjs films/my-idea kind=explain    a spoken explainer: steps along a desk, each one a box that turns real (from a three-step lesson)
   Both starters are finished little films. Draw one picture of it first, then change the script, the subject, the place and the words. */
import fs from 'node:fs'; import path from 'node:path'; import { ROOT, args, die, say } from './lib/common.mjs';
const a = args(process.argv.slice(2)), to = a._[0], kinds = fs.readdirSync(path.join(ROOT, 'starters')); if (!to) die('Say where: node scripts/new.mjs films/my-idea kind=explain'); if (!kinds.includes(a.kind)) die(`Say which kind: kind=${kinds.join(' or kind=')}`); if (fs.existsSync(path.join(to, 'film.js'))) die(`${to} already holds a film. Choose another name.`);
fs.cpSync(path.join(ROOT, 'starters', a.kind), to, { recursive: true }); say(`Made ${to}: ${fs.readdirSync(to).join(', ')}`); if (fs.existsSync(path.join(to, 'script.json'))) say(`Next: write script.json, then  node scripts/voice.mjs ${to}`); else say(`Next: look at it with  node scripts/shot.mjs ${to} at=0,3,8,14`);
