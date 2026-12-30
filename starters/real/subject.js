/* THE SUBJECT: a hot-air balloon. Meters, y up, standing on y = 0, its front looks towards +z. No model file: it is all functions. */
import { V3, lerp, smooth, noise, both, around, curve, stuff, also, one } from 'engine';

const GORES = 24, SIDE = curve([[1.25, 5.2], [2.6, 6.6], [5.2, 9.6], [7.6, 13.2], [8.2, 16.4], [7.2, 19.6], [4.6, 22.0], [1.6, 23.1], [.02, 23.25]], 80); // the envelope seen from the side: [radius, height]
const radius = t => { const i = Math.min(79, Math.floor(t * 80)), f = t * 80 - i; return [lerp(SIDE[i][0], SIDE[i + 1][0], f), lerp(SIDE[i][1], SIDE[i + 1][1], f)]; };
export const skin = (a, t) => { const [r, y] = radius(t), g = Math.abs(Math.sin(a * GORES / 2)), puff = 1 + .035 * (Math.sqrt(g) - .7) * smooth(0, .12, t) * smooth(1, .9, t); return V3(Math.sin(a) * r * puff, y, Math.cos(a) * r * puff); }; // each gore swells between two tapes

export const balloon = {
  name: 'balloon', boxes: [[0, 14.2, 0, 15, 18, 15], [0, .75, 0, 1.7, 1.5, 1.7]], face: [0, 14, 7.5], boxColor: 0xc8372b, stiff: ['rope', 'tape', 'steel', 'flame'], late: { rope: .45, basket: .25, leather: .35, steel: .4, flame: .9 },
  stuff: {
    cloth: also(stuff.cloth({ color: 0xffffff, weave: .03, rough: .72, sheen: .6, folds: .6 }), {
      color: `{ float a = atan(vP.x, vP.z) / 6.28318 + .5, n = floor(a * ${GORES}.), h = (vP.y - 5.2) / 18.; vec3 red = vec3(.52, .035, .020), cream = vec3(.80, .70, .52), sun = vec3(.86, .36, .035), sea = vec3(.018, .10, .16);
        float zig = abs(fract(a * ${GORES / 2}.) - .5) * .16; vec3 c = mod(n, 2.) < .5 ? red : sun; if (h > .40 - zig && h < .62 + zig) c = cream; if (h > .46 - zig && h < .56 + zig) c = sea; if (h > .90) c = red; if (h < .06) c = sea; diffuseColor.rgb = c * (.86 + .28 * fbm(vP * .9)); }`,
      glow: '{ float h = clamp((vP.y - 5.) / 18., 0., 1.), burn = .55 + .45 * smoothstep(-.2, .5, sin(uTime * 1.7)) * (.85 + .15 * noise(vec3(uTime * 13.))); totalEmissiveRadiance += uGlow * diffuseColor.rgb * vec3(1., .62, .30) * burn * (2.6 * exp(-h * 2.6) + .35); }' }),
    tape: stuff.cloth({ color: 0x2a211c, weave: .01 }), rope: stuff.cloth({ color: 0xb79b6c, weave: .02 }), leather: stuff.leather({ color: 0x4a2817, s: .5 }), steel: stuff.metal({ color: 0xc9ced2, rough: .22, s: .3 }),
    basket: also(stuff.wood({ color: 0xa87038, dark: 0x55300f, along: 'y', gloss: 0, s: .4 }), { color: '{ float a = (abs(vWN.x) > .5 ? vP.z : vP.x) * 9., b = vP.y * 16., k = sin(a * 3.14159 + step(1., mod(b, 2.)) * 3.14159); gRough = k; diffuseColor.rgb *= .42 + .62 * smoothstep(-.9, .7, k) * (.6 + .4 * sin(fract(b) * 3.14)); }', normal: 'normal = bump(normal, .016 * gRough);' }),
    flame: also(stuff.light({ color: 0xff9a3c, power: 26, off: 0x3a2a20 }), { out: 'diffuseColor.a = 1.;' }),
  },
  parts(k) {
    k.sheet('cloth', 90, GORES * 10, (r, c) => skin(c / (GORES * 10) * Math.PI * 2, r / 90), (r, c) => V3(Math.sin(c / (GORES * 10) * Math.PI * 2), .2, Math.cos(c / (GORES * 10) * Math.PI * 2)));
    k.sheet('cloth', 6, 48, (r, c) => { const a = c / 48 * Math.PI * 2, y = lerp(4.1, 5.2, r / 6), w = lerp(1.05, 1.25, r / 6); return V3(Math.sin(a) * w, y, Math.cos(a) * w); }, (r, c) => V3(Math.sin(c / 48 * 6.283), 0, Math.cos(c / 48 * 6.283))); // the skirt round the mouth
    around(GORES, a => k.tube('tape', Array.from({ length: 30 }, (_, i) => skin(a, i / 29).multiplyScalar(1).addScaledVector(V3(Math.sin(a), 0, Math.cos(a)), .02)), .022, 60, false, 5));
    k.ring('tape', 1.26, .035, 0, 5.2, 0, 'y'); k.ring('steel', 1.06, .03, 0, 4.1, 0, 'y');
    /* basket: woven sides, a padded rim, a floor, skids */
    both(s => { k.box('basket', 1.5, 1.05, .07, 0, .68, s * .72, 0, 0, 0, .02); k.box('basket', .07, 1.05, 1.5, s * .72, .68, 0, 0, 0, 0, .02); k.box('leather', 1.62, .13, .15, 0, 1.24, s * .72, 0, 0, 0, .06, 5); k.box('leather', .15, .13, 1.62, s * .72, 1.24, 0, 0, 0, 0, .06, 5); k.box('leather', .12, .1, 1.7, s * .5, .06, 0); both(q => { k.box('leather', .12, 1.15, .12, s * .74, .68, q * .74, 0, 0, 0, .05); k.bar('steel', V3(s * .72, 1.25, q * .72), V3(s * .42, 2.55, q * .42), .022); k.bar('rope', V3(s * .42, 2.55, q * .42), V3(s * .75, 4.1, q * .75), .014); }); });
    k.box('leather', 1.5, .06, 1.5, 0, .16, 0); around(16, a => k.bar('rope', V3(Math.sin(a) * 1.06, 4.1, Math.cos(a) * 1.06), V3(Math.sin(a) * .5, 2.6, Math.cos(a) * .5), .008, 6));
    /* burner: two coils in a frame */
    both(s => { k.box('steel', .05, .05, .9, s * .42, 2.56, 0); k.box('steel', .9, .05, .05, 0, 2.56, s * .42); k.coil('steel', .15, .018, .3, 5, s * .2, 2.6, 0); k.turn('steel', [[.05, 0], [.1, .04], [.1, .1], [.04, .12]], s * .2, 2.5, 0); k.rod('steel', .13, .95, s * .5, .62, -.5, 'y', 24); });
  },
  movers: { flame: { at: [0, 2.9, 0], parts: k => both(s => k.vase('flame', [[.02, 0], [.09, .12], [.13, .4], [.08, .9], [0, 1.6]], s * .2, 0, 0, 'y', 20, 24)) } },
  pose(t, root, m) { const burn = smooth(-.2, .5, Math.sin((t + 3.3) * 1.7)), up = Math.max(0, t - 9); root.position.y += .30 * Math.sin(t * .5) + Math.min(9, up * up * .06); root.rotation.z = .012 * Math.sin(t * .7); root.rotation.x = .010 * Math.sin(t * .53 + 1); root.rotation.y = t * .035; m.flame.scale.set(.8 + .3 * burn, .25 + burn * (1 + .15 * Math.sin(t * 41)), .8 + .3 * burn); },
  lamps: [{ at: [0, 3.6, 0], color: 0xffa050, power: 60, reach: 26, on: t => .3 + .7 * smooth(-.2, .5, Math.sin((t + 3.3) * 1.7)) }],
};
/* a small copy for the crowd: the same shape with far fewer corners */
export const farBalloon = one(k => { k.sheet('g', 18, 48, (r, c) => skin(c / 48 * Math.PI * 2, r / 18), (r, c) => V3(Math.sin(c / 48 * 6.283), .2, Math.cos(c / 48 * 6.283))); k.box('g', 1.5, 1.2, 1.5, 0, .6, 0); both(s => both(q => k.bar('g', V3(s * .7, 1.2, q * .7), V3(s, 5.2, q), .04, 4))); });
