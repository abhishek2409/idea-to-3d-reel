# Building a shape without a model file

A subject is an object like the one in `starters/real/subject.js`: its materials (`stuff`), its shapes (`parts(k)`), and what moves (`movers`, `pose`). Meters for big things; for things on a table 1 = 10 cm. y is up, it stands on y = 0, its front looks towards +z.

## Order of work

1. **Facts.** Look up real measures. Note height : width : depth, the parts, and what makes it recognisable from far (outline) and from near (details). Write the numbers as a comment at the top.
2. **Blocks.** `box`, `rod`, `ball`. `view=turntable`. Compare the outline with your notes. Wrong proportions never get better through detail.
3. **True shapes.** Replace each block: turned things with `turn`/`vase`, bodies with changing cross-section with `loft`, curved sheet with `sheet`, cut outlines with `plate`, soft or grown things with `clay`.
4. **Parts that sit on parts.** Panels, seams, beads, rims, bolts, handles. Things are joined by something: hinges, brackets, stitches. Repeat with `around(n, f)` and `both(f)`.
5. **Close-up** (`view=turntable` ends with one, or `from=`, `aim=`, `fov=`). Look for gaps, faces that shine through each other, parts that float, edges too sharp.

Good numbers: a round edge of 1 to 3 % of the size; at least 48 steps round a big circle in view; a detail smaller than 1/500 of the picture is not worth a shape, give it to the material.

## The kit (`k.` in `parts(k)`; the first word is always the material's name)

| Call | Makes |
|---|---|
| `box(key, w, h, d, x, y, z, rx, ry, rz, round, steps)` | a box with rounded edges, x y z is its middle |
| `rod(key, r, length, x, y, z, axis, sides, r2)` | cylinder or cone along 'x', 'y', 'z' |
| `bar(key, from, to, r, sides, r2)` | straight bar between two `V3` points |
| `turn(key, [[radius, height], ...], x, y, z, axis, sides)` | turned on a lathe; list the outline from bottom to top |
| `vase(...)` | the same with a smooth curve through the points |
| `tube(key, [V3...], r, steps, closed, sides)` | a pipe or cable along a curve |
| `ring(key, R, r, x, y, z, axis)`, `ball(key, r, x, y, z, sx, sy, sz)`, `coil(key, r, wire, height, turns, x, y, z)` | |
| `plate(key, [[x, y]...], thickness, x, y, z, rx, ry, rz, bevel, holes)` | a flat outline with thickness |
| `loft(key, rows, cols, t => ({ p, x, y }), (t, a) => factor)` | a body from oval cross-sections: hulls, bottles, fish, limbs |
| `sheet(key, rows, cols, (r, c) => V3, (r, c) => outward V3, uv)` | any surface as a grid; the strongest tool. Give the outward direction or it may be inside out |
| `panel(key, outline, skin, lift)`, `decal(key, skin, a0, a1, b0, b1)`, `bead(key, outline, skin, width, height)` | a panel, a picture or a seam lying on a curved skin; `skinOf((a, b) => V3)` turns a formula into a skin |
| `clay(key, form, [x0, y0, z0, x1, y1, z1], step)` | soft, grown shapes. `form` is built from `clay.ball, egg, limb, block` joined by `clay.blend(softness, ...)`, `cut`, `twin` (left and right), `bump`, `shift`. Animals, fruit, cushions. Step = size / 50 or so |
| `group(x, y, z, rx, ry, rz, scale, k => {...})` | everything inside is moved, turned and scaled together |

Outlines: `rect(x0, y0, x1, y1, round)`, `circle(x, y, r)`, `rounded(points, r)`, `curve(points, steps)`. Helpers: `V3, lerp, clamp, smooth(a, b, x), noise, fbm, ridges, dice(seed), both(f), around(n, f)`. Random numbers only from `dice(seed)`, so every picture agrees.

## The subject's other fields

- `boxes: [[x, y, z, w, h, d], ...]` the plain blocks it starts as (up to 6), about as big as the thing; `boxColor`; `face: [x, y, z]` where the change begins; `turns` second at which it begins, `takes` how long (1 to 1.7)
- `late: { material: seconds }` parts that come a little after; `stiff: [materials]` parts that must not wobble (glass, rods, lettering)
- `movers: { wheel: { at: [x, y, z], parts: k => ..., on: 'otherMover' } }` parts that move, built around their own zero point; `pose(t, root, movers)` sets their `rotation`, `position`, `scale`, `visible` as a function of time only
- `lamps: [{ at, color, power, reach, dir, edge, on: t => 0..1, part }]` light it gives off; pair each with a `stuff.light` shape
- `flex` GLSL `vec3 flex(vec3 p, float t){...}` bends it over time: cloth, tails, grass
- `shown: t => true/false`

## For crowds

`one(k => {...})` makes a single small shape (one material) for `Crowd`. Keep it under about 600 triangles, a few thousand for the nearest kind. Leaves are single triangles around clumps, not balls: see `tree` in `starters/real/world.js`.
