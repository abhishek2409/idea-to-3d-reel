/* WHAT IS AROUND IT. Two places: a meadow at dawn, then a lake at sunset. What stands around the subject decides whether it looks real, so give it as much care as the subject. */
import * as THREE from 'three'; import { V3, dice, fbm, smooth, one, stuff, also, ridges } from 'engine'; import { farBalloon } from './subject.js';
const hill = (x, z) => { const d = Math.hypot(x, z); return smooth(14, 70, d) * (fbm(x * .02 + 3, 0, z * .02) * 9 - 2.2) + smooth(3, 12, d) * .25 * fbm(x * .3, 0, z * .3); };
const land = (size, n, f) => one(k => k.sheet('g', n, n, (r, c) => { const u = c / n * 2 - 1, v = r / n * 2 - 1, x = Math.sign(u) * Math.pow(Math.abs(u), 1.8) * size, z = Math.sign(v) * Math.pow(Math.abs(v), 1.8) * size; return V3(x, f(x, z), z); }, () => V3(0, 1, 0)));
/* a tree is a trunk and a few hundred single leaves set around clumps. Leaves, not balls, are what makes the outline read as a tree */
const tree = (seed, tall = false) => one(k => { const r = dice(seed), clumps = []; k.rod('g', .035, .45, 0, .2, 0, 'y', 7, .02); const n = tall ? 9 : 12; for (let i = 0; i < n; i++) { const a = r() * 6.283, h = tall ? .22 + .74 * i / n : .42 + .46 * r(), out = tall ? .16 * (1.05 - h) : .24 * Math.sqrt(r()) * (1.2 - Math.abs(h - .62) * 1.6); clumps.push([Math.cos(a) * out, h, Math.sin(a) * out, tall ? .17 * (1.12 - h) : .15 + .07 * r()]); }
  const pos = [], nor = [], idx = []; for (const [x, y, z, s] of clumps) for (let i = 0; i < 46; i++) { const a = r() * 6.283, b = Math.acos(2 * r() - 1), d = V3(Math.sin(b) * Math.cos(a), Math.cos(b) * .85, Math.sin(b) * Math.sin(a)), c = V3(x, y, z).addScaledVector(d, s * (.72 + .36 * r())), u = V3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(.026 + .018 * r()), w = V3().crossVectors(d, u).multiplyScalar(1.5 + r()), at = pos.length / 3; for (const q of [c.clone().sub(u), c.clone().add(u), c.clone().add(w)]) pos.push(q.x, q.y, q.z); for (let j = 0; j < 3; j++) nor.push(d.x, d.y + .35, d.z); idx.push(at, at + 1, at + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); k.add('g', g); });
const cloths = also(stuff.cloth({ color: 0xffffff, weave: .2, rough: .8 }), { color: '{ float a = floor((atan(vObj.x, vObj.z) / 6.28318 + .5) * 12.); diffuseColor.rgb = mix(.5 + .45 * cos(6.283 * (vId * 3. + vec3(0., .33, .67))), vec3(.85, .78, .62), mod(a, 2.)); if (vObj.y < 1.3) diffuseColor.rgb = vec3(.25, .13, .05); }', glow: 'totalEmissiveRadiance += uGlow * diffuseColor.rgb * vec3(1., .6, .3) * (.25 + .9 * smoothstep(.55, .95, sin(uTime * (.8 + vId) + vId * 40.))) * exp(-vObj.y * .10) * step(1.4, vObj.y);' });
export const meadow = {
  mood: [{ from: 'morning', cloud: .3 }, { from: 'dusk', horizon: [.62, .36, .34], hills: 1.2, hillTint: [.07, .08, .13] }],
  weather: { dust: 1 },
  build(w) {
    w.add('land', land(420, 150, hill), stuff.grass({ color: 0x4a6a28, dry: 0x8f8444 }), { cast: false });
    const C = w.crowd(), r = dice(11); const leaves = c => also(stuff.leaf({ color: c, s: 6 }), { color: 'if (vObj.y < .3 && length(vObj.xz) < .045) diffuseColor.rgb = vec3(.05, .032, .022); diffuseColor.rgb *= .55 + .6 * smoothstep(.2, 1., vObj.y);' }); C.kind('tree', tree(3), leaves(0x40601f), { how: 'rise' }); C.kind('tall', tree(8, true), leaves(0x2c4a24), { how: 'rise' }); C.kind('balloon', farBalloon, cloths, { how: 'grow', cast: false });
    for (let i = 0; i < 900; i++) { const a = r() * 6.283, d = 26 + 190 * Math.pow(r(), .8), x = Math.cos(a) * d, z = Math.sin(a) * d, s = 4 + 5 * r(); if (fbm(x * .02, 5, z * .02) > .44 && !(z > 0 && Math.abs(x) < z * .5)) C.put(r() < .3 ? 'tall' : 'tree', x, hill(x, z) - .2, z, [s, s * (1 + .4 * r()), s], r() * 6); }
    for (let i = 0; i < 26; i++) { const x = (i % 2 ? 1 : -1) * (16 + 90 * r()), z = -25 - 150 * r(); C.put('balloon', x, 6 + 62 * r(), z, .8 + .5 * r(), r() * 6); }
  },
};
export const lake = {
  mood: { from: 'golden', hills: 0, sun: [.42, .15], thick: .0009, mist: .35, shafts: .35, fog: .0009, exposure: .92 }, weather: { dust: .6 },
  build(w) {
    w.ground(stuff.water({ waves: .8 }));
    w.add('peaks', one(k => k.sheet('g', 60, 220, (r, c) => { const t = r / 60, a = -1.9 + 3.8 * c / 220, d = 150 + 260 * t; return V3(Math.sin(a) * d, -2 + 120 * smooth(0, .8, t) * ridges(Math.sin(a) * d / 120 + 4, t * 2.4) * (.55 + .45 * Math.abs(Math.sin(a * 1.3))), -Math.cos(a) * d); }, () => V3(0, 1, .4))), stuff.stone({ color: 0x6b5a58, dark: 0x2c262c, s: 24, cover: .5, coverTint: 0xe8dcd8 }), { cast: false });
    const C = w.crowd(), r = dice(5); C.kind('balloon', farBalloon, cloths, { how: 'still', cast: false }); for (let i = 0; i < 34; i++) C.put('balloon', (r() - .5) * 220, 9 + 70 * Math.pow(r(), 1.4), -30 - 130 * r(), .8 + .5 * r(), r() * 6);
  },
};
