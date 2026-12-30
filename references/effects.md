# Light, materials, places

Everything is worked out from positions, so nothing stretches and nothing needs a photo.

## The ladder, and what to check at each rung

| Effect | Job | Look for |
|---|---|---|
| `steel` | surfaces get grain, dents, dirt, polish | does each material read as itself? glass reflects, cloth does not |
| `shadow` | weight | does it stand on the ground? is the contact dark? |
| `street` | the surroundings rise | anything through the subject or in the camera's way? is the ground right for this subject? |
| `glow` | lamps, windows, screens, fire; often day turns to evening | light falls on things near the lamp, and is not all white |
| `mirror` | wet floor, water, varnish | the reflection hangs together with the thing above it |
| `air` | light becomes visible: haze, beams | depth, not fog. If the picture turns milky, lower the mood's `thick`, `mist`, `shafts` |
| `weather` | rain, snow, dust, embers, bubbles, petals, confetti | it moves with the wind and does not hide the subject |
| `blur` | speed; with `open` in the camera also depth of field | the subject itself stays sharp |
| `grade` | film colors, bloom, vignette, grain | black stays a little open, skin and white stay clean |

In a `real` film give each 1 to 1.5 s alone, in this order, with `ladder({ steel: [from, to], ... })`. An `explain` film leaves `levels` out: everything is on from the start.

## Materials: `stuff.name({ color, ... })`

`paint` (rough, coat, dirt, dents, cover = snow or dust on top) · `metal` (rough .1 chrome to .5 worn; rust, brushed; brass 0xb5852f, copper 0xb8653c, gold 0xe0a84a) · `rubber` · `glaze` ceramic, enamel, shiny plastic, candy (speck) · `plastic` · `glass` dark, reflecting (glow = lit from inside) · `clear` see-through · `wood` (dark, along 'x' 'y' 'z', boards, gloss) · `cloth` (weave, sheen, folds) · `leather` · `matte` paper, plaster, walls · `stone` (dark, blocks = [w, h] for masonry) · `leaf` · `light` anything that shines (power) · `picture` a drawing on a panel (draw(ctx, w, h), lit = screen)
Grounds: `sand`, `snow`, `grass`, `floor` (asphalt, stone or any base; puddles, dryShine), `water` (waves). `mirrored(material, { dryShine })` makes any flat floor reflect.

`s` is the size of the detail: 1 for things in meters, about .3 for table-top props. Add your own GLSL with `also(stuff.cloth({...}), { color: 'diffuseColor.rgb = ...;', rough: 'roughnessFactor = ...;', normal: 'normal = bump(normal, height);', glow: 'totalEmissiveRadiance += ...;' })`; it can read `vP` (position in the subject), `vWPos`, `vWN`, `vObj`, `vId` (differs per copy), `uTime`, `uGlow`, `noise()`, `fbm()`. Colors in GLSL are linear: a mid red is `vec3(.5, .03, .02)`.

## Moods: `mood: 'golden'` or `{ from: 'dusk', fog: .003, ... }`, or `[before, after]` when `glow` turns day into evening

`day, morning, golden, dusk, night, aurora, overcast, storm, studio, room, space, deep` (under water). A mood is sky, sun, haze and film look together. Change with care: `sun: [turn, lift]` (turn 0 = behind the subject, PI = behind the camera), `sunPower`, `exposure`, `fog` and `thick` (haze), `mist`, `shafts`, `wet` (puddles), `bloom`, `hills`, `cloud`, `stars`.

## A place

```js
export const harbor = {
  mood: ['overcast', 'dusk'], weather: { rain: .8 },
  lamps: [{ at: [3, 4, 2], color: 0xffc070, power: 40, reach: 14 }],
  build(w) {
    w.ground(stuff.water({}));                                   // flat, to the horizon
    w.kit(k => { k.box('stone', 40, 2, 6, 0, 0, -8); }, { stone: stuff.stone({ blocks: [1.2, .5] }) });
    const C = w.crowd(), r = dice(7);                            // w.crowd(60) repeats every 60 m, for things that travel
    C.kind('boat', one(k => {...}), stuff.paint({ color: 0xffffff }), { how: 'rise' });    // rise, grow or still
    C.put('boat', x, 0, z, size, turn, color);
  },
  pose(t, movers) {}, reflect(card) { card(x, y, z, w, h, color, power); }   // soft boxes seen only in reflections
};
```

What makes a place believable: things in three depths (near, around, far), a horizon that is not a straight empty line, copies that differ in size, turn and color, and a clear path for the camera. For travel give the film `move: t => [0, 0, meters]` (see `travel`) and a repeating crowd.

Lamp powers grow with the square of the distance: about 5 for a phone screen on a table, 30 to 60 for a room or street lamp (reach 12 to 20), 3000 to 5000 for a lighthouse or stage beam (`dir`, `edge: .97`, reach 170). `edge` is how narrow the cone is: .5 wide, .9 a torch, .97 a beam. If a beam burns the picture white, divide its power by five, and let it fade (`on: t => ...`) while it points at the camera. No fast flashing light, some viewers are sensitive to it.

At most 10 lamps shine at once, the ones nearest to what the camera looks at. One lamp may have `shadow: true` and `follow: t => [x, y, z]`.

For table-top scenes: a dark room, one warm key lamp from the side (it gives the form and the shadow), a little cool light from the other side, small lights far behind that blur into discs (`open: .5`).
