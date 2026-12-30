/* ------------------------------------------------------------------
   KIT: how a shape is made when there is no model file.
   Every method adds a shape under a material name. melt() joins all shapes
   of one material into one mesh, so a subject of 300,000 triangles is a handful of draws.
   ------------------------------------------------------------------ */
import * as THREE from 'three';
import { V3, clamp, lerp } from './base.js';

const TURN = { x: [0, 0, -Math.PI / 2], '-x': [0, 0, Math.PI / 2], y: [0, 0, 0], '-y': [Math.PI, 0, 0], z: [Math.PI / 2, 0, 0], '-z': [-Math.PI / 2, 0, 0] }; // which way a part's own 'up' ends up pointing
export class Kit {
  constructor() { this.bins = {}; this.stack = [new THREE.Matrix4()]; }
  /* everything added inside f is moved, turned and scaled together */
  group(x, y, z, rx, ry, rz, s, f) { const m = this.at(x, y, z, rx, ry, rz).multiply(new THREE.Matrix4().makeScale(...(Array.isArray(s) ? s : [s, s, s]))); this.stack.push(this.stack.at(-1).clone().multiply(m)); f(this); this.stack.pop(); return this; }
  add(key, geo, matrix) {
    let g = geo.index ? geo : geo.clone().setIndex([...Array(geo.attributes.position.count).keys()]);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (matrix) g.applyMatrix4(matrix); const top = this.stack.at(-1);
    if (this.stack.length > 1) { g.applyMatrix4(top); }
    if ((matrix ? matrix.determinant() : 1) * top.determinant() < 0) { const i = g.index.array; for (let k = 0; k < i.length; k += 3) { const t = i[k]; i[k] = i[k + 1]; i[k + 1] = t; } } // mirrored: turn the faces back out
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    (this.bins[key] ||= []).push(g); return this;
  }
  at(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { return new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z); }
  /* a box whose edges catch the light, because nothing real has a perfectly sharp edge. x y z is its middle */
  box(key, w, h, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, r = Math.min(w, h, d) * .22, n = 3) {
    const g = new THREE.BoxGeometry(2, 2, 2, n, n, n), p = g.attributes.position, nn = g.attributes.normal, H = [w / 2, h / 2, d / 2], c = V3(), q = V3(); r = Math.min(r, w / 2, h / 2, d / 2);
    const step = v => { const a = Math.abs(v); return a > .999 ? 1 : a < 1e-3 ? 0 : null; };
    for (let i = 0; i < p.count; i++) {
      const s = [p.getX(i), p.getY(i), p.getZ(i)].map((v, k) => { const e = step(v); return e === 1 ? Math.sign(v) * H[k] : e === 0 ? 0 : Math.sign(v) * (H[k] - r * (1 - (Math.abs(v) - 1 / n) / (1 - 1 / n))); });
      c.set(...s.map((v, k) => clamp(v, -(H[k] - r), H[k] - r))); q.set(...s).sub(c); if (q.lengthSq() < 1e-12) q.set(nn.getX(i), nn.getY(i), nn.getZ(i)); q.normalize();
      p.setXYZ(i, c.x + q.x * r, c.y + q.y * r, c.z + q.z * r); nn.setXYZ(i, q.x, q.y, q.z);
    }
    return this.add(key, g, this.at(x, y, z, rx, ry, rz));
  }
  /* a cylinder along x, y or z. r2 is the radius at the far end */
  rod(key, r, len, x = 0, y = 0, z = 0, axis = 'y', seg = 20, r2 = r) { return this.add(key, new THREE.CylinderGeometry(r2, r, len, seg), this.at(x, y, z, ...TURN[axis])); }
  /* a straight bar between two points */
  bar(key, a, b, r, seg = 12, r2 = r) { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r2, r, d.length(), seg), q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), d.clone().normalize()); return this.add(key, g, new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5), q, V3(1, 1, 1))); }
  /* a turned part, like a vase or a lamp. pts are [radius, height] from bottom to top along the outside */
  turn(key, pts, x = 0, y = 0, z = 0, axis = 'y', seg = 48) { return this.add(key, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(0, p[0]), p[1])), seg), this.at(x, y, z, ...TURN[axis])); }
  /* the same, but with a smooth curve through the points */
  vase(key, pts, x = 0, y = 0, z = 0, axis = 'y', seg = 64, steps = 60) { return this.turn(key, curve(pts, steps), x, y, z, axis, seg); }
  tube(key, pts, r, seg = 24, closed = false, sides = 8) { return this.add(key, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, closed, 'centripetal'), seg, r, sides, closed)); }
  ring(key, R, r, x = 0, y = 0, z = 0, axis = 'z', seg = 48, sides = 10) { return this.add(key, new THREE.TorusGeometry(R, r, sides, seg), this.at(x, y, z, axis === 'y' ? Math.PI / 2 : 0, axis === 'x' ? Math.PI / 2 : 0, 0)); }
  ball(key, r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 32) { return this.add(key, new THREE.SphereGeometry(r, seg, Math.round(seg * .7)), new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z)); }
  coil(key, r, wire, h, turns, x = 0, y = 0, z = 0) { const pts = []; for (let i = 0; i <= turns * 12; i++) { const a = i / 12 * Math.PI * 2; pts.push(V3(x + Math.cos(a) * r, y + h * i / (turns * 12), z + Math.sin(a) * r)); } return this.tube(key, pts, wire, turns * 14, false, 6); }
  /* a flat outline with thickness: outline is [[x, y], ...], pulled d along z. bevel rounds its edges */
  plate(key, outline, d, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, bevel = 0, holes = []) {
    const s = new THREE.Shape(outline.map(p => new THREE.Vector2(...p))); for (const h of holes) s.holes.push(new THREE.Path(h.map(p => new THREE.Vector2(...p))));
    const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(1e-4, d - bevel * 2), bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 3, curveSegments: 12 }).translate(0, 0, bevel - d / 2); return this.add(key, g, this.at(x, y, z, rx, ry, rz));
  }
  /* a grid of points becomes a skin. f(row, col) returns a Vector3; out(row, col) points away from the solid side */
  sheet(key, rows, cols, f, out = null, uv = null) {
    const pos = [], uvs = [], idx = [];
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) { const p = f(r, c); pos.push(p.x, p.y, p.z); uvs.push(...(uv ? uv(r, c) : [c / cols, r / rows])); }
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1; idx.push(a, b, d, b, e, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); g.setIndex(idx); g.computeVertexNormals();
    if (out) { const n = g.attributes.normal; let d = 0; for (let r = 0, i = 0; r <= rows; r++) for (let c = 0; c <= cols; c++, i++) { const o = out(r, c); d += n.getX(i) * o.x + n.getY(i) * o.y + n.getZ(i) * o.z; } if (d < 0) { for (let i = 0; i < idx.length; i += 3) [idx[i], idx[i + 1]] = [idx[i + 1], idx[i]]; g.setIndex(idx); g.computeVertexNormals(); } }
    seam(g, rows, cols); return this.add(key, g);
  }
  /* a body from cross-sections: hulls, fish, bottles, limbs. at(t) gives { p: middle, x: Vector3, y: Vector3 } for t 0..1, where x and y are the half-widths as vectors; shape(t, a) may push a point in or out (1 = on the oval). Both ends are closed */
  loft(key, rows, cols, at, shape = () => 1) {
    const S = Array.from({ length: rows + 1 }, (_, r) => at(r / rows)), P = (r, c) => { const s = S[r], a = c / cols * Math.PI * 2, k = shape(r / rows, a); return s.p.clone().addScaledVector(s.x, Math.cos(a) * k).addScaledVector(s.y, Math.sin(a) * k); };
    this.sheet(key, rows, cols, P, (r, c) => P(r, c).sub(S[r].p));
    for (const r of [0, rows]) { const s = S[r], q = S[r ? rows - 1 : 1]; if (s.x.length() + s.y.length() > 1e-3) this.sheet(key, 2, cols, (i, c) => s.p.clone().lerp(P(r, c), i / 2), () => s.p.clone().sub(q.p)); } return this;
  }
  /* a panel laid on a curved skin: outline is 2D, skin turns 2D into a point on the body (see skinOf) */
  panel(key, outline, skin, off = .004, rings = 6) {
    const n = outline.length, cx = outline.reduce((s, p) => s + p[0], 0) / n, cy = outline.reduce((s, p) => s + p[1], 0) / n, xs = outline.map(p => p[0]), ys = outline.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const at = (r, c) => { const p = outline[c % n], k = r / rings; return [lerp(cx, p[0], k), lerp(cy, p[1], k)]; };
    return this.sheet(key, rings, n, (r, c) => { const q = at(r, c), s = skin(...q); return s.p.addScaledVector(s.n, off); }, (r, c) => skin(...at(r, c)).n, (r, c) => { const q = at(r, c); return [(q[0] - x0) / (x1 - x0), (q[1] - y0) / (y1 - y0)]; });
  }
  /* lettering or a picture on a skin, read left to right from a0 to a1 */
  decal(key, skin, a0, a1, b0, b1, off = .006) { const at = (r, c) => skin(lerp(a0, a1, c / 12), lerp(b0, b1, r / 8)); return this.sheet(key, 8, 12, (r, c) => { const s = at(r, c); return s.p.addScaledVector(s.n, off); }, (r, c) => at(r, c).n); }
  /* a bead (gasket, trim, weld, seam, piping) that follows an outline over a skin */
  bead(key, outline, skin, w, h = w, off = 0, closed = true) {
    const n = outline.length, S = outline.map(p => skin(...p)), m = 6;
    const round = (r, c) => { const i = r % n, a = S[closed ? (i + n - 1) % n : Math.max(0, i - 1)].p, b = S[closed ? (i + 1) % n : Math.min(n - 1, i + 1)].p, s = S[i], t = b.clone().sub(a).normalize(), side = V3().crossVectors(s.n, t), an = c / m * Math.PI * 2; return [side.multiplyScalar(Math.cos(an) * w).addScaledVector(s.n, Math.sin(an) * h), s]; };
    return this.sheet(key, closed ? n : n - 1, m, (r, c) => { const [d, s] = round(r, c); return d.add(s.p).addScaledVector(s.n, off); }, (r, c) => round(r, c)[0]);
  }
  /* soft, grown shapes: animals, food, plants, cushions. See clay.js for how to describe one */
  clay(key, form, box, step) { return this.add(key, meltClay(form, box, step)); }
  melt() {
    const out = {};
    for (const [key, list] of Object.entries(this.bins)) {
      let nv = 0, ni = 0; for (const g of list) { nv += g.attributes.position.count; ni += g.index.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2), idx = new Uint32Array(ni); let v = 0, i = 0;
      for (const g of list) { pos.set(g.attributes.position.array, v * 3); nor.set(g.attributes.normal.array, v * 3); uv.set(g.attributes.uv.array, v * 2); const a = g.index.array; for (let k = 0; k < a.length; k++) idx[i + k] = a[k] + v; v += g.attributes.position.count; i += a.length; }
      const g = out[key] = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(new THREE.BufferAttribute(idx, 1));
    }
    return out;
  }
}
/* where a skin closes on itself, both edges share one normal, so no line shows */
function seam(g, rows, cols) { const p = g.attributes.position, n = g.attributes.normal, w = cols + 1; const join = (a, b) => { if (Math.abs(p.getX(a) - p.getX(b)) + Math.abs(p.getY(a) - p.getY(b)) + Math.abs(p.getZ(a) - p.getZ(b)) > 1e-5) return; const v = V3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }; for (let r = 0; r <= rows; r++) join(r * w, r * w + cols); for (let c = 0; c <= cols; c++) join(c, rows * w + c); }
/* one shape for the crowd: one(k => k.box('g', ...)) gives a single geometry */
export const one = f => { const k = new Kit(); f(k); const m = k.melt(); return m[Object.keys(m)[0]]; };

/* ---- 2D outlines, evenly stepped ---- */
export function rounded(points, r, n = 64) {
  const path = [];
  points.forEach((p, i) => {
    const a = points[(i + points.length - 1) % points.length], b = points[(i + 1) % points.length], la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const s = [lerp(p[0], a[0], r / la), lerp(p[1], a[1], r / la)], e = [lerp(p[0], b[0], r / lb), lerp(p[1], b[1], r / lb)]; for (let k = 0; k <= 10; k++) { const t = k / 10, u = 1 - t; path.push([u * u * s[0] + 2 * u * t * p[0] + t * t * e[0], u * u * s[1] + 2 * u * t * p[1] + t * t * e[1]]); }
  });
  return even(path, n);
}
export function even(path, n) { const len = [0]; for (let i = 1; i <= path.length; i++) { const a = path[i - 1], b = path[i % path.length]; len.push(len[i - 1] + Math.hypot(a[0] - b[0], a[1] - b[1])); } return Array.from({ length: n }, (_, k) => { const d = k / n * len[path.length]; let i = 1; while (len[i] < d) i++; const t = (d - len[i - 1]) / ((len[i] - len[i - 1]) || 1), a = path[i - 1], b = path[i % path.length]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }); }
export const rect = (x0, y0, x1, y1, r, n) => rounded([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
export const circle = (x, y, r, n = 32) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * Math.PI * 2) * r, y + Math.sin(i / n * Math.PI * 2) * r]);
/* a smooth open curve through a few 2D points */
export function curve(pts, n = 40) { const c = new THREE.CatmullRomCurve3(pts.map(p => V3(p[0], p[1], 0)), false, 'centripetal'); return Array.from({ length: n + 1 }, (_, i) => { const p = c.getPoint(i / n); return [p.x, p.y]; }); }
/* turns a formula point(a, b) for a surface into a skin that also knows its outward normal. Set .flip = true if things sink in */
export function skinOf(point, flip = false) { const f = (a, b) => { const e = .004, p = point(a, b), du = point(a + e, b).sub(point(a - e, b)), dv = point(a, b + e).sub(point(a, b - e)), n = V3().crossVectors(du, dv).normalize(); if (f.flip) n.negate(); return { p, n }; }; f.flip = flip; return f; }

/* ------------------------------------------------------------------
   CLAY: a form is a function (x, y, z) that is negative inside and positive outside,
   roughly the distance to the surface. Join forms with blend() and they flow into each other.
   ------------------------------------------------------------------ */
export const clay = {
  ball: (x, y, z, r) => (a, b, c) => Math.hypot(a - x, b - y, c - z) - r,
  egg: (x, y, z, rx, ry, rz) => (a, b, c) => { const u = (a - x) / rx, v = (b - y) / ry, w = (c - z) / rz, k = Math.hypot(u, v, w), g = Math.hypot(u / rx, v / ry, w / rz); return g < 1e-6 ? -Math.min(rx, ry, rz) : k * (k - 1) / g; },
  limb: (p, q, r, r2 = r) => { const [x, y, z] = p, dx = q[0] - x, dy = q[1] - y, dz = q[2] - z, L = dx * dx + dy * dy + dz * dz; return (a, b, c) => { const t = clamp(((a - x) * dx + (b - y) * dy + (c - z) * dz) / L); return Math.hypot(a - x - dx * t, b - y - dy * t, c - z - dz * t) - lerp(r, r2, t); }; },
  block: (x, y, z, w, h, d, r = .05) => (a, b, c) => { const u = Math.abs(a - x) - w / 2 + r, v = Math.abs(b - y) - h / 2 + r, q = Math.abs(c - z) - d / 2 + r; return Math.hypot(Math.max(u, 0), Math.max(v, 0), Math.max(q, 0)) + Math.min(0, Math.max(u, v, q)) - r; },
  /* k is how far the join spreads, in the scene's units */
  blend: (k, ...f) => (a, b, c) => { let d = f[0](a, b, c); for (let i = 1; i < f.length; i++) { const e = f[i](a, b, c), h = clamp(.5 + .5 * (e - d) / k); d = lerp(e, d, h) - k * h * (1 - h); } return d; },
  cut: (k, f, g) => (a, b, c) => { const d = f(a, b, c), e = -g(a, b, c), h = clamp(.5 - .5 * (e - d) / k); return lerp(e, d, h) + k * h * (1 - h); },
  bump: (f, g) => (a, b, c) => f(a, b, c) + g(a, b, c),       // g adds dents and swellings
  twin: f => (a, b, c) => f(Math.abs(a), b, c),               // the same on the left and the right
  shift: (f, x, y, z, ry = 0, rx = 0) => { const C = Math.cos(-ry), S = Math.sin(-ry), c1 = Math.cos(-rx), s1 = Math.sin(-rx); return (a, b, c) => { a -= x; b -= y; c -= z; const u = C * a + S * c, w = -S * a + C * c; return f(u, c1 * b - s1 * w, s1 * b + c1 * w); }; },
};
/* surface nets: one point per cell that the surface crosses, joined into quads. box = [x0, y0, z0, x1, y1, z1], step = cell size */
export function meltClay(f, [x0, y0, z0, x1, y1, z1], step) {
  const nx = Math.ceil((x1 - x0) / step) + 1, ny = Math.ceil((y1 - y0) / step) + 1, nz = Math.ceil((z1 - z0) / step) + 1, D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[id(i, j, k)] = f(x0 + i * step, y0 + j * step, z0 + k * step);
  const cell = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [], C = [[0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0], [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1]], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const d = C.map(c => D[id(i + c[0], j + c[1], k + c[2])]); let n = 0, x = 0, y = 0, z = 0;
    for (const [a, b] of E) if (d[a] < 0 !== d[b] < 0) { const t = d[a] / (d[a] - d[b]); x += lerp(C[a][0], C[b][0], t); y += lerp(C[a][1], C[b][1], t); z += lerp(C[a][2], C[b][2], t); n++; }
    if (n) { cell[id(i, j, k)] = pos.length / 3; pos.push(x0 + (i + x / n) * step, y0 + (j + y / n) * step, z0 + (k + z / n) * step); }
  }
  const quad = (a, b, c, d, turn) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; turn ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = D[id(i, j, k)] < 0; if (a !== D[id(i + 1, j, k)] < 0) quad(cell[id(i, j - 1, k - 1)], cell[id(i, j, k - 1)], cell[id(i, j, k)], cell[id(i, j - 1, k)], a);
    if (a !== D[id(i, j + 1, k)] < 0) quad(cell[id(i - 1, j, k - 1)], cell[id(i - 1, j, k)], cell[id(i, j, k)], cell[id(i, j, k - 1)], a); if (a !== D[id(i, j, k + 1)] < 0) quad(cell[id(i - 1, j - 1, k)], cell[id(i, j - 1, k)], cell[id(i, j, k)], cell[id(i - 1, j, k)], a);
  }
  const g = new THREE.BufferGeometry(), nor = new Float32Array(pos.length), e = step * .5; // the form itself gives a smoother normal than the triangles do
  for (let i = 0; i < pos.length; i += 3) { const [x, y, z] = [pos[i], pos[i + 1], pos[i + 2]], n = V3(f(x + e, y, z) - f(x - e, y, z), f(x, y + e, z) - f(x, y - e, z), f(x, y, z + e) - f(x, y, z - e)).normalize(); nor[i] = n.x; nor[i + 1] = n.y; nor[i + 2] = n.z; }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); return g;
}
