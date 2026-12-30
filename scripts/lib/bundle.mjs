/* joins a film with the engine into one module, for Node or for a web page */
import path from 'node:path'; import fs from 'node:fs'; import { build } from 'esbuild'; import { ROOT, url } from './common.mjs';
const NAMES = { engine: path.join(ROOT, 'engine', 'index.js') };
export async function bundle(dir, { out, web = false, entry = null, extra = '' } = {}) {
  const voice = path.join(dir, 'voice', 'voice.json'), stdin = entry ? undefined : { contents: `import film from ${JSON.stringify(path.join(dir, 'film.js'))}; export { film }; export * from 'engine'; export * as THREE from 'three'; ${extra}`, resolveDir: dir, loader: 'js' };
  const r = await build({ stdin, entryPoints: entry ? [entry] : undefined, bundle: true, write: false, format: web ? 'iife' : 'esm', globalName: web ? 'FILM' : undefined, platform: web ? 'browser' : 'node', target: web ? 'es2022' : 'node22', minify: web, legalComments: 'none', charset: 'utf8', external: web ? [] : ['three'], logLevel: 'silent', nodePaths: [path.join(ROOT, 'node_modules')],
    plugins: [{ name: 'names', setup(b) { b.onResolve({ filter: /^engine$/ }, () => ({ path: NAMES.engine })); b.onResolve({ filter: /^voice$/ }, () => ({ path: 'voice', namespace: 'voice' })); b.onLoad({ filter: /.*/, namespace: 'voice' }, () => ({ contents: fs.existsSync(voice) ? fs.readFileSync(voice, 'utf8') : 'null', loader: 'json' })); } }] })
    .catch(e => { const m = (e.errors || []).map(x => `${x.location ? `${path.relative(process.cwd(), x.location.file)}:${x.location.line}: ${x.location.lineText?.trim().slice(0, 160)}\n  ` : ''}${x.text}`).join('\n'); throw Error('The film does not read as code:\n' + (m || e.message)); });
  const text = r.outputFiles[0].text; if (out) { fs.mkdirSync(path.dirname(out), { recursive: true }); fs.writeFileSync(out, text); } return text;
}
/* the film as a loaded module. The file lies inside ROOT so that Node finds three.js next to it */
export async function loadFilm(dir) { const f = path.join(ROOT, 'node_modules', '.films', `${path.basename(dir)}-${process.pid}.mjs`); await bundle(dir, { out: f }); try { return await import(url(f)); } finally { fs.rmSync(f, { force: true }); } }
