/* shared by all the scripts: where things are, command-line words, running a program */
import fs from 'node:fs'; import path from 'node:path'; import { spawn, spawnSync } from 'node:child_process'; import { fileURLToPath, pathToFileURL } from 'node:url';
export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..'); // holds engine/, scripts/, assets/, node_modules/
export const args = argv => { const o = { _: [] }; for (const a of argv) { const i = a.indexOf('='); i > 0 && /^[a-z][\w-]*$/i.test(a.slice(0, i)) ? o[a.slice(0, i)] = a.slice(i + 1) : o._.push(a); } return o; };
export const die = (msg, code = 1) => { console.error('\n' + msg + '\n'); process.exit(code); };
export const say = (...a) => console.log(...a);
export const projectDir = name => { if (!name) die('Say which film: the folder that holds film.js, for example  node scripts/shot.mjs films/my-idea'); const d = path.resolve(name); if (!fs.existsSync(path.join(d, 'film.js'))) die(`No film.js in ${d}`); return d; };
/* ffmpeg: the one on the computer, or the one that the Python package imageio-ffmpeg brings along, or a path in FFMPEG */
let ff; export function ffmpeg() { if (ff !== undefined) return ff; const ok = p => p && spawnSync(p, ['-version'], { stdio: 'ignore' }).status === 0; const list = [process.env.FFMPEG, 'ffmpeg']; for (const py of ['python3', 'python']) { const r = spawnSync(py, ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'], { encoding: 'utf8' }); if (r.status === 0) list.push(r.stdout.trim()); if (ok(list.at(-1))) break; } return ff = list.find(ok) || null; }
export const run = (cmd, a, { input, quiet, cwd } = {}) => new Promise((res, rej) => { const p = spawn(cmd, a, { stdio: [input ? 'pipe' : 'ignore', 'pipe', 'pipe'], cwd }); let out = '', err = ''; p.stdout.on('data', d => out += d); p.stderr.on('data', d => err += d); if (input) p.stdin.end(input); p.on('error', rej); p.on('close', c => c && !quiet ? rej(Error(`${path.basename(cmd)} stopped (${c}): ${err.slice(-1500)}`)) : res({ out, err, code: c })); });
export const readJSON = (f, d = null) => fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : d;
export const writeJSON = (f, o) => { fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f + '.tmp', JSON.stringify(o, null, 1)); fs.renameSync(f + '.tmp', f); };
export const url = f => pathToFileURL(f).href;
export const minutes = s => s < 90 ? `${Math.round(s)} seconds` : `${Math.round(s / 60)} minutes`;
/* hands data to a running program without flooding it; gives up quietly if the program ended */
export const feed = (p, b) => p.stdin.write(b) || p.exitCode !== null ? null : new Promise(ok => { const go = () => { p.stdin.off('drain', go); p.off('close', go); ok(); }; p.stdin.on('drain', go); p.on('close', go); });
