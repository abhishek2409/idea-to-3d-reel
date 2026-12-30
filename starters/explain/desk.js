/* THE PLACE: a long wooden desk in a dim room in the evening. The camera travels along it, one step of the lesson after another. 1 = 10 cm. */
import { V3, dice, lerp, smooth, one, stuff, also, fbm } from 'engine'; import { mug, potted } from './props.js';
/* length: how far the desk reaches (x from -8 to length). follow(t) = x of what the camera looks at; the lamp with the soft shadow travels with it. gaps: x places where nothing may stand in the background */
export function desk({ length = 40, follow = () => 0, wall = 0x27424a, table = 0x8f6a45, lamp = 1, seed = 3 } = {}) {
  const from = -14, to = length + 14, mid = (from + to) / 2, W = to - from, back = -13;
  return {
    mood: { from: 'room', sun: [-.9, .55], sunColor: [.45, .62, 1], sunPower: .38, above: .34, fill: .05, env: .75, bloom: .05, exposure: 1.06, thick: .004, mist: .22, shafts: 0, vignette: 1 },
    weather: { dust: .7 }, mirror: true,
    reflect(card) { card(-30, 34, 24, 26, 18, 0xffd9a8, 2.4); card(34, 20, 14, 10, 30, 0x86a8ff, 1.2); card(0, 60, 0, 40, 40, 0x4a5570, .8); },
    lamps: [ // one lamp hangs over the camera's subject and throws the shadows; the wall gets its own soft pools of light
      { follow: t => [follow(t) - 5.2, 8.6, 4.4], dir: [.48, -.76, -.41], color: 0xffd3a2, power: 330 * lamp, reach: 34, edge: .60, shadow: true, soft: 4 },
      ...Array.from({ length: Math.ceil(W / 14) }, (_, i) => ({ at: [from + 7 + i * 14, 9.2, back + 4.2], color: 0xffb06a, power: 60, reach: 20 })) ],
    build(w) {
      w.add('desk', one(k => k.box('g', W, .7, 24, mid, -.35, 4, 0, 0, 0, .10, 4)), stuff.floor({ base: stuff.wood({ color: table, dark: 0x3b2716, along: 'x', boards: 3.1, gloss: .55, rough: .42, s: 1.5 }), dryShine: .35, puddles: 0 }), { cast: false, mirror: false });
      w.add('wall', one(k => k.box('g', W + 60, 60, 1, mid, 8, back - .5)), stuff.matte({ color: wall, spots: .5, grain: 3, s: 3 }), { cast: false });
      const wood = stuff.wood({ color: 0x6b4022, dark: 0x2c170a, along: 'x', gloss: .2, s: 1.5 }), C = w.crowd(), r = dice(seed), hues = [0x8c2f2a, 0x2f5a6b, 0xc08a3a, 0x3f5b38, 0x6a3f5e, 0xd8c9a6, 0x27303c, 0xa85a32];
      C.kind('book', one(k => k.box('g', 1, 1, 1, 0, .5, 0, 0, 0, 0, .06)), stuff.cloth({ color: 0xffffff, weave: .03, s: .6 }), { how: 'still' }); C.kind('bulb', one(k => k.ball('g', .10, 0, 0, 0, 1, 1.25, 1, 14)), stuff.light({ color: 0xffb765, power: 30, off: 0xffe6c0 }), { how: 'still', cast: false }); C.kind('frame', one(k => k.box('g', 1, 1, .12, 0, 0, 0, 0, 0, 0, .04)), stuff.matte({ color: 0xffffff, spots: .7, s: 2 }), { how: 'still' });
      w.kit(k => { for (const y of [2.6, 6.6]) { k.box('wood', W, .28, 2.0, mid, y, back + 1.1); for (let x = from + 4; x < to; x += 12) { k.bar('steel', V3(x, y - .1, back + .1), V3(x, y - .1, back + 1.9), .06); k.bar('steel', V3(x, y - 1.2, back + .1), V3(x, y - .1, back + 1.7), .05); } } }, { wood, steel: stuff.metal({ color: 0x3a3c40, rough: .5 }) });
      for (const y of [2.74, 6.74]) { let x = from + 1; while (x < to - 1) { if (r() < .16) { x += 2.2 + r() * 2.5; continue; } const wd = .28 + .34 * r(), h = 1.9 + 1.5 * r(); C.put('book', x + wd / 2, y, back + 1.1, [wd, h, 1.3 + .3 * r()], [0, 0, r() < .08 ? .12 : 0], hues[Math.floor(r() * hues.length)]); x += wd + .02; } }
      const wire = []; for (let i = 0; i <= Math.round(W / 1.1); i++) { const x = from + i * 1.1, u = (x + 200) / 9 % 1, y = 10.6 - 6.4 * u * (1 - u) * 1.5; wire.push(V3(x, y, back + 2.6)); C.put('bulb', x, y - .16, back + 2.6, 1.1); } w.add('wire', one(k => k.tube('g', wire, .025, wire.length * 3, false, 5)), stuff.rubber(), { cast: false });
      const set = { mug: stuff.glaze({ color: 0xd9cdb8, speck: .5, s: .6 }), coffee: stuff.glaze({ color: 0x2a1408, rough: .08 }), pot: stuff.matte({ color: 0xb4694a, s: .5 }), stem: stuff.leaf({ color: 0x4c6b34 }), leaf: stuff.leaf({ color: 0x3f7040, s: .5 }) };
      w.kit(k => { for (let i = 0, x = from + 6; x < to; i++, x += 9.5) { if (i % 2) mug(k, x + 1.2, -5.2 - r(), r() * 6); else potted(k, x, -5.6, 1.5 + .4 * r(), 3 + i); } }, set);
    },
  };
}
