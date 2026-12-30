/* Small helpers that everything else uses. Units: 1 = one meter for big things. For things on a table, 1 = ten centimeters works well. y is up, the ground is y = 0. */
import * as THREE from 'three';
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const softer = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * t * (t * (6 * t - 15) + 10); };
/* 0 before a, 1 after b, with a little overshoot: for things that pop into place */
export const spring = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.pow(1 - t, 3) * Math.cos(t * 7.5); };
/* random numbers that are the same every time, so every frame and every process agrees */
export function dice(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const both = f => { f(1); f(-1); };                                             // left and right
export const around = (n, f) => { for (let i = 0; i < n; i++) f(i / n * Math.PI * 2, i); }; // n times round a circle: angle, index
/* noise in plain JavaScript, for shapes. The shaders have their own (see light.js) */
const grid = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
export function noise(x, y = 0, z = 0) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), w = smooth(0, 1, z - k);
  const l = c => lerp(lerp(grid(i, j, k + c), grid(i + 1, j, k + c), u), lerp(grid(i, j + 1, k + c), grid(i + 1, j + 1, k + c), u), v); return lerp(l(0), l(1), w);
}
export const fbm = (x, y = 0, z = 0) => noise(x, y, z) * .5 + noise(x * 2.03 + 7.1, y * 2.03, z * 2.03) * .27 + noise(x * 4.1 + 3.3, y * 4.1, z * 4.1) * .15 + noise(x * 8.3 + 1.7, y * 8.3, z * 8.3) * .08;
/* sharp crests, for mountains and rocks */
export const ridges = (x, y) => { let h = 0, amp = .5, held = 1; for (let o = 0; o < 6; o++) { const n = 1 - Math.abs(noise(x, y) * 2 - 1), k = n * n * held; h += k * amp; held = clamp(k * 1.9); amp *= .5; [x, y] = [x * 1.62 - y * 1.21 + 13.7, x * 1.21 + y * 1.62 + 4.1]; } return h; };
