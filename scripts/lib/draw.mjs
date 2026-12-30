/* A place to draw: a WebGL 2 picture in memory, no window and no browser needed.
   It is the npm package "gl", which carries ANGLE, the same graphics layer Chrome uses: Metal on a Mac, Direct3D on Windows. So it uses the graphics chip there,
   and refuses the same mistakes a browser would refuse. On Linux it goes through the system's own Mesa if that is installed (a graphics chip, or a fast
   processor version), and otherwise through SwiftShader, which needs nothing installed but took about five times as long in our tests. */
import { createRequire } from 'node:module'; import zlib from 'node:zlib'; import fs from 'node:fs'; import path from 'node:path'; import { ROOT } from './common.mjs';
const need = createRequire(path.join(ROOT, 'package.json'));
export function createDrawing(W, H) {
  globalThis.self ??= globalThis; let gl, how, why = [];
  const tries = process.env.REEL_GL ? [process.env.REEL_GL] : process.platform === 'linux' ? ['opengles', 'auto'] : ['auto']; if (process.platform === 'linux') process.env.EGL_PLATFORM ??= 'surfaceless';
  let make; try { make = need('gl'); } catch (e) { why.push('the package "gl" did not load: ' + e.message.split('\n')[0]); }
  if (make) for (const backend of tries) { try { gl = make(W, H, { antialias: false, alpha: false, depth: false, stencil: false, preserveDrawingBuffer: true }, { contextType: 'webgl2', backend }); const e = gl.getExtension('WEBGL_debug_renderer_info'); how = gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER); break; } catch (e) { gl = null; why.push(e.message.split('\n').slice(0, 6).join('\n')); } }
  if (!gl) throw Error('NO_GL ' + why.join('\n')); const c = gl.canvas; c.style ??= {}; c.addEventListener ??= () => {}; c.removeEventListener ??= () => {};
  return { gl, canvas: c, how, slow: /swiftshader|llvmpipe|software|basic render/i.test(how), W, H, read(into) { const b = into || Buffer.allocUnsafe(W * H * 4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.pixelStorei(gl.PACK_ALIGNMENT, 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, b); return b; } };
}
/* canvas for labels and words */
export const napi = () => need('@napi-rs/canvas');
export const canvas2d = (w, h) => napi().createCanvas(w, h);
export function useFonts() { const { GlobalFonts } = napi(), d = path.join(ROOT, 'assets', 'fonts'), list = JSON.parse(fs.readFileSync(path.join(d, 'fonts.json'), 'utf8')); for (const f of list) GlobalFonts.registerFromPath(path.join(d, f.file), f.family); return GlobalFonts; }
export const flip = (b, W, H) => { const o = Buffer.allocUnsafe(b.length), s = W * 4; for (let y = 0; y < H; y++) b.copy(o, (H - 1 - y) * s, y * s, y * s + s); return o; };
export function renderer(THREE, d) { const r = new THREE.WebGLRenderer({ canvas: d.canvas, context: d.gl, antialias: false }); r.debug.onShaderError = (g, p, v, f) => { const e = (g.getShaderInfoLog(f) || '') + (g.getShaderInfoLog(v) || '') || g.getProgramInfoLog(p) || 'no reason given', sh = g.getShaderInfoLog(f) ? f : v, src = (g.getShaderSource(sh) || '').split('\n'), n = +(e.match(/0:(\d+)/) || [])[1]; throw Error(`A material was refused by the graphics layer:\n${e.replace(/\0/g, '').slice(0, 700)}\n${n ? src.slice(Math.max(0, n - 3), n + 1).map((l, i) => `${Math.max(1, n - 2) + i}: ${l.trim().slice(0, 400)}`).join('\n') : ''}`); }; return r; }
