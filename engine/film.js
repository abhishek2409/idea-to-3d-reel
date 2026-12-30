/* ------------------------------------------------------------------
   FILM: helpers for the plan. Times are seconds. Everything here is a function of time.
   ------------------------------------------------------------------ */
import { clamp, lerp, smooth, softer } from './base.js';
/* One unbroken camera move through a list of keys: { t, aim: [x, y, z], turn, lift, far, fov, focus, open, roll }.
   turn 0 = in front of the subject (+z), + = to its left as it faces us; lift = height angle; far = distance. Leave a value out and it carries over from the key before.
   focus = distance that is sharp (default: the aim), open = how fast things blur away from it (0 = everything sharp, 1 = table-top). */
export function cameraPath(keys, { floor = .1, hand = 1, unit = 1, knocks = [] } = {}) {
  const F = ['ax', 'ay', 'az', 'turn', 'lift', 'far', 'fov', 'focus', 'open', 'roll'], K = []; let last = { turn: .3, lift: .05, far: 10, fov: 44, focus: 0, open: 0, roll: 0, aim: [0, 1, 0] };
  for (const k of [...keys].sort((a, b) => a.t - b.t)) { last = { ...last, focus: 0, ...k }; K.push([k.t, ...last.aim, last.turn, last.lift, last.far, last.fov, last.focus || last.far, last.open, last.roll]); }
  if (K.length === 1) K.push([K[0][0] + 1, ...K[0].slice(1)]);
  const slope = (k, c) => { const p = K[k - 1], q = K[k + 1], m = K[k]; if (!p) return (q[c] - m[c]) / (q[0] - m[0]) * 1.0; if (!q) return (m[c] - p[c]) / (m[0] - p[0]) * .3; const d0 = (m[c] - p[c]) / (m[0] - p[0]), d1 = (q[c] - m[c]) / (q[0] - m[0]), w = (m[0] - p[0]) / (q[0] - p[0]); return d0 * d1 <= 0 ? .25 * (d0 * (1 - w) + d1 * w) : clampAbs(d0 * (1 - w) + d1 * w, 3 * Math.min(Math.abs(d0), Math.abs(d1))); }, clampAbs = (v, m) => Math.sign(v) * Math.min(Math.abs(v), m);
  return t => {
    let i = 0; while (i < K.length - 2 && K[i + 1][0] <= t) i++; const a = K[i], b = K[i + 1], h = b[0] - a[0], u = clamp((t - a[0]) / h), u2 = u * u, u3 = u2 * u, v = {}; F.forEach((n, j) => { const c = j + 1; v[n] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * slope(i, c) * h + (-2 * u3 + 3 * u2) * b[c] + (u3 - u2) * slope(i + 1, c) * h; });
    let jolt = 0; for (const k of knocks) if (t > k.t) jolt -= Math.exp(-(t - k.t) * 7) * Math.sin((t - k.t) * 34) * (k.power ?? 1); const s = hand * v.far * .0011, flat = Math.cos(v.lift) * v.far; // a hand-held camera is never quite still
    const from = [v.ax + Math.sin(v.turn) * flat + s * (Math.sin(t * .9) + .5 * Math.sin(t * 2.3 + 2)), v.ay + Math.sin(v.lift) * v.far + s * (.8 * Math.sin(t * 1.1 + 1) + .4 * Math.sin(t * 2.9)) + jolt * v.far * .008, v.az + Math.cos(v.turn) * flat];
    from[1] = Math.max(floor * unit, from[1]); return { from, aim: [v.ax, v.ay + jolt * v.far * .0016, v.az], fov: v.fov, focus: v.focus, open: Math.max(0, v.open), roll: v.roll }; };
}
/* the ladder of effects for a "becomes real" film: each name gets [from, to]; steel can also be a list of points */
export const ladder = steps => t => Object.fromEntries(Object.entries(steps).map(([n, [a, b]]) => [n, n === 'street' ? clamp((t - a) / (b - a)) : smooth(a, b, t)]));
/* a speed that changes over the film, turned into distance: travel([[0, 2], [14, 2], [16.5, 22]]) gives meters(t) */
export function travel(points, length = 120) { const speed = t => { let i = 0; while (i < points.length - 1 && points[i + 1][0] <= t) i++; const a = points[i], b = points[i + 1]; return b ? lerp(a[1], b[1], softer(a[0], b[0], t)) : a[1]; }, way = [0], N = 120; for (let i = 1; i <= length * N; i++) way.push(way[i - 1] + speed((i - .5) / N) / N); const m = t => { const k = clamp(t * N, 0, way.length - 2), i = Math.floor(k); return t < 0 ? t * points[0][1] : lerp(way[i], way[i + 1], k - i); }; m.speed = speed; return m; }
/* times taken from the spoken script. voice.at('step-1') = when that line starts, voice.end('step-1') = when it stops, voice.cue('step-1', 2) = when the third caption of that line begins (they count from 0, and they begin where the voice pauses, so this is the exact one), voice.word('step-1', .5) = part of the way in */
export function voiceClock(v) { const find = id => { const l = v?.lines.find(l => l.id === id); if (!l) throw Error(`no line called "${id}" in the voice script`); return l; }; return { at: (id, plus = 0) => find(id).from + plus, end: (id, plus = 0) => find(id).to + plus, word: (id, k) => { const l = find(id); return lerp(l.from, l.to, k); }, cue: (id, k, plus = 0) => { const l = find(id), c = l.captions[k]; if (!c) throw Error(`the line "${id}" has ${l.captions.length} captions; ${k} is too high (they count from 0)`); return c.from + plus; }, length: v?.length || 0, captions: v ? v.lines.flatMap(l => l.captions) : [], lines: v?.lines || [] }; }
/* The camera for an explainer: it strolls from stop to stop and is there when the voice is. stops, in order: { line: id in script.json, to: id of the last line spoken here (if more than one), x, z,
   high, wide: size of what must fit, turn: [on arrival, on leaving], lift: [..], y: [..] and far: [..] only if the worked-out ones do not suit, from / until: seconds }.
   What must fit is placed between the title and the captions (with film.shift = .085 lifting the picture), so nothing covers it. */
export function stroll(v, stops, { fov = 34, open = .5, floor = .5, hand = 1 } = {}) {
  const keys = [], h = 2 * Math.tan(fov * Math.PI / 360), two = (x, d) => Array.isArray(x) ? x : x === undefined ? d : [x, x];
  stops.forEach((s, i) => { const high = s.high ?? 2.4, wide = s.wide ?? 2.4, need = Math.max(high / .315, wide / .5625 / .84) / h + (s.deep ?? 1.2) / 2, far = two(s.far, [need * 1.06, need * .98]), y = two(s.y, [high * .5, high * .52]), turn = two(s.turn, [i % 2 ? .28 : .2, -.1]), lift = two(s.lift, [.14, .15]), from = s.from ?? (i ? v.at(s.line) + .4 : 0), until = s.until ?? (i === stops.length - 1 ? v.length + .1 : v.end(s.to || s.line) - .3);
    keys.push({ t: from, aim: [s.x || 0, y[0], s.z || 0], turn: turn[0], lift: lift[0], far: far[0], fov, open }, { t: Math.max(from + .5, until), aim: [s.x || 0, y[1], s.z || 0], turn: turn[1], lift: lift[1], far: far[1], fov, open }); });
  return cameraPath(keys, { floor, hand });
}
