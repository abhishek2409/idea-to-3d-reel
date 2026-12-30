/* ------------------------------------------------------------------
   LIGHT: the numbers every shader shares, and the GLSL for noise, lamps and sky.
   Each effect owns one number from 0 (off) to 1 (on), so it can fade in without touching the subject.
   ------------------------------------------------------------------ */
import * as THREE from 'three';
export const LAMPS = 10; // most lamps lit at once; the nearest ones win
const arr = (n, f) => Array.from({ length: n }, f);
export const U = {
  uTime: { value: 0 }, uMove: { value: new THREE.Vector3() },                         // how far the world has slid past the subject
  uSteel: { value: 0 }, uStreet: { value: 0 }, uGlow: { value: 0 }, uMirror: { value: 0 }, uAir: { value: 0 }, uWet: { value: 0 },
  uMirrorTex: { value: null }, uMirrorMat: { value: new THREE.Matrix4() }, uAmb: { value: new THREE.Vector3() },
  uLampN: { value: 0 }, uLampPos: { value: arr(LAMPS, () => new THREE.Vector4()) }, uLampTint: { value: arr(LAMPS, () => new THREE.Vector4()) }, uLampDir: { value: arr(LAMPS, () => new THREE.Vector4(0, -1, 0, -2)) },
  uStreetFrom: { value: new THREE.Vector4(0, 0, 0, 60) },                              // the crowd arrives from here outwards; w = how far it reaches
  uGone: { value: new THREE.Vector4(0, 0, 0, 1e9) },                                   // while one place gives way to the next: what lies beyond this line is hidden
  uSunMap: { value: null }, uSunMat: { value: new THREE.Matrix4() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunTint: { value: new THREE.Vector3() },
  uSpotMap: { value: null }, uSpotMat: { value: new THREE.Matrix4() }, uSpotAt: { value: -1 },
};

export const NOISE = /* glsl */`
float hash1(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float noise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(hash1(i), hash1(i + vec3(1,0,0)), f.x), mix(hash1(i + vec3(0,1,0)), hash1(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash1(i + vec3(0,0,1)), hash1(i + vec3(1,0,1)), f.x), mix(hash1(i + vec3(0,1,1)), hash1(i + vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ return noise(p) * .5 + noise(p * 2.03 + 7.1) * .27 + noise(p * 4.1 + 3.3) * .15 + noise(p * 8.3 + 1.7) * .08; }
`;

/* light arriving at p from lamp i: inverse square, faded out at the lamp's reach, kept inside its cone if it has one */
export const LIGHTS = /* glsl */`
uniform float uTime, uStreet, uGlow, uWet; uniform vec3 uMove; uniform int uLampN; uniform vec4 uLampPos[${LAMPS}], uLampTint[${LAMPS}], uLampDir[${LAMPS}];
vec3 lampLight(int i, vec3 p, out vec3 dir){
  vec3 L = uLampPos[i].xyz - p; float d2 = dot(L, L); dir = L / sqrt(d2); float far = uLampPos[i].w, w = clamp(1. - d2 / (far * far), 0., 1.), edge = uLampDir[i].w;
  float cone = edge < -1. ? 1. : smoothstep(edge, mix(edge, 1., .45), dot(-dir, uLampDir[i].xyz));
  return uLampTint[i].rgb * (w * w * cone / (d2 + far * far * .0004)) * uGlow; }
`;

/* One sky for every mood. All of it is numbers, so any two moods can fade into each other. */
export const SKY = /* glsl */`
uniform vec3 skZenith, skHorizon, skFloor, skSunDir, skSunTint, skCloudLit, skCloudDark, skHillTint; uniform float skHaze, skDisc, skHalo, skCloud, skCloudSize, skCloudWind, skStars, skAurora, skHills, skSoft;
float flat2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1., 0.), vec2(127.1, 311.7)), dot(i + vec2(0., 1.), vec2(127.1, 311.7)), dot(i + 1., vec2(127.1, 311.7)))) * 43758.5453); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }
vec3 skyColor(vec3 d, float disc){
  float h = max(d.y, 0.), s = max(0., dot(d, skSunDir)), near = pow(clamp(.5 + .5 * dot(normalize(d.xz + 1e-4), normalize(skSunDir.xz + 1e-4)), 0., 1.), 2.2);
  vec3 c = mix(skHorizon, skZenith, pow(smoothstep(-.02, .62, h), .6)); c += skSunTint * near * exp(-h * 8.) * skHaze;
  if (skStars > .001) { vec3 g = d * 210., i = floor(g), f = fract(g) - .5; float a = hash1(i); c += vec3(.8, .9, 1.) * smoothstep(.36, 0., length(f - .4 * (vec3(hash1(i + 3.), hash1(i + 5.), hash1(i + 9.)) - .5))) * step(.985, a) * (.25 + 1.6 * fract(a * 811.)) * smoothstep(.0, .2, h) * skStars * disc; }
  if (skAurora > .001) { float az = atan(d.x, -d.z); vec3 sum = vec3(0.); for (int k = 0; k < 3; k++) { float f = float(k), x = az * (1.3 + .5 * f) + f * 2.7, sway = uTime * (.018 + .008 * f), hem = .05 + .08 * f + .10 * (flat2(vec2(x * 1.1 + sway, f * 5.)) - .5) + .045 * (flat2(vec2(x * 3.7 - sway * 2., f * 9.)) - .5);
      float u = (h - hem) / (.13 + .13 * f), fold = flat2(vec2(x * 1.7 - sway, 3. + f)), ray = .40 + .80 * flat2(vec2(x * 24. + 6. * flat2(vec2(x * 3., 1.)), sway * 9.)) + .35 * flat2(vec2(x * 71., sway * 14.)), v = smoothstep(-.10, .03, u) * exp(-3.1 * max(u, 0.)) * mix(.55 + .45 * ray, ray, smoothstep(-.05, .3, u)) * smoothstep(.22, .70, fold) * (1. - .22 * f);
      sum += v * mix(vec3(.08, 1., .40), vec3(.46, .20, .78), smoothstep(.35, 1.25, u)); } c += sum * .85 * skAurora; }
  c += skSunTint * (pow(s, 24.) * .35 * skHalo + pow(s, 260.) * 1.4 * skHalo + smoothstep(.99975, .99993, s) * 60. * skDisc * disc);
  if (skCloud > .001) { vec2 p = d.xz / (h + .14); float cl = fbm(vec3(p.x * .55 + p.y * .2, p.y * 1.1 + uTime * skCloudWind, 3.) * skCloudSize) * .74 + .26 * fbm(vec3(p * 3.1 * skCloudSize, 8.)), m = smoothstep(.72 - .42 * skCloud, .86 - .30 * skCloud, cl) * smoothstep(0., .12, h);
    c = mix(c, mix(skCloudDark, skCloudLit, clamp(smoothstep(.8, .4, cl) + near * .4, 0., 1.)), m * .9); }
  if (skHills > .001) { float az = atan(d.x, -d.z), ridge = skHills * (.035 + .06 * fbm(vec3(az * 3.2, 2., 7.)) + .022 * fbm(vec3(az * 14., 5., 1.))); c = mix(c, mix(skHillTint, skHorizon, .35), smoothstep(.003, -.003, d.y - ridge)); }
  return mix(c, skFloor, smoothstep(0., -.06 - .5 * skSoft, d.y)); }
`;
export const skyUniforms = () => Object.fromEntries([...['Zenith', 'Horizon', 'Floor', 'SunDir', 'SunTint', 'CloudLit', 'CloudDark', 'HillTint'].map(n => ['sk' + n, { value: new THREE.Vector3() }]), ...['Haze', 'Disc', 'Halo', 'Cloud', 'CloudSize', 'CloudWind', 'Stars', 'Aurora', 'Hills', 'Soft'].map(n => ['sk' + n, { value: 0 }])]);

/* ------------------------------------------------------------------
   MOODS: sky, sun, haze and film look together, because they must agree. Start from one and change what the idea needs.
   sun = [turn, lift]: turn 0 is behind the subject, PI is behind the camera, + is to the right; lift is the height above the horizon (radians).
   Powers are not real units. 1 to 5 is daylight, .2 to .6 is night.
   ------------------------------------------------------------------ */
const mood = o => ({ sun: [2.5, .7], sunColor: [1, .93, .82], sunPower: 3.4, above: .7, aboveColor: [.6, .75, 1], fill: .12, fillSky: [.62, .72, .84], fillGround: [.18, .19, .21], env: 1,
  zenith: [.09, .22, .50], horizon: [.55, .71, .88], floor: [.32, .34, .36], haze: .5, disc: 1, halo: 1, cloud: .35, cloudSize: 1, cloudWind: .004, cloudLit: [.96, .97, 1], cloudDark: [.50, .56, .66], stars: 0, aurora: 0, hills: 0, hillTint: [.36, .46, .58], soft: 0,
  air: [.55, .68, .84], fog: .0012, thick: .001, mist: .3, shafts: .4, bloom: .015, exposure: 1, vignette: .5, grain: 1, wet: 0,
  grade: { shadows: [.90, .99, 1.10], lights: [1.06, 1.0, .92], color: 1.10, contrast: 1.04 }, ...o });
export const MOODS = {
  day: mood({}),
  morning: mood({ sun: [2.3, .5], sunColor: [1, .88, .70], sunPower: 3.2, zenith: [.12, .25, .52], horizon: [.78, .78, .80], air: [.80, .74, .70], thick: .004, mist: .8, shafts: 1, halo: 1.4 }),
  golden: mood({ sun: [.75, .16], sunColor: [1, .55, .25], sunPower: 4.4, above: .4, aboveColor: [.6, .55, .8], fill: .06, zenith: [.10, .13, .30], horizon: [.98, .52, .30], floor: [.16, .12, .11], haze: 1.2, halo: 1.6, cloudLit: [1.6, .66, .34], cloudDark: [.34, .24, .36], air: [.72, .42, .28], thick: .003, mist: .7, shafts: 1.2, bloom: .035, vignette: .8, grade: { shadows: [.86, .96, 1.16], lights: [1.10, 1.0, .84], color: 1.12, contrast: 1.05 } }),
  dusk: mood({ sun: [2.6, .55], sunColor: [.42, .58, 1], sunPower: 1.1, above: .5, aboveColor: [.45, .55, .85], fill: .08, zenith: [.035, .06, .16], horizon: [.42, .30, .38], floor: [.05, .05, .07], haze: .8, disc: 0, halo: .3, cloudLit: [.42, .30, .38], cloudDark: [.10, .11, .18], air: [.14, .15, .22], thick: .004, mist: .8, bloom: .04, vignette: .9 }),
  night: mood({ sun: [2.6, .8], sunColor: [.32, .52, 1], sunPower: .42, above: .35, aboveColor: [.35, .48, .70], fill: .03, zenith: [.004, .008, .022], horizon: [.018, .030, .055], floor: [.012, .013, .018], haze: .2, disc: 0, halo: .1, cloudLit: [.030, .040, .062], cloudDark: [.010, .014, .024], stars: 1, air: [.030, .044, .062], thick: .007, mist: 1, bloom: .045, vignette: 1 }),
  aurora: mood({ sun: [2.4, .7], sunColor: [.74, .84, 1], sunPower: 1.1, above: .2, aboveColor: [.35, 1, .70], fill: .05, zenith: [.004, .010, .030], horizon: [.013, .036, .050], floor: [.030, .042, .055], disc: 0, halo: 0, cloud: 0, stars: 1, aurora: 1, air: [.012, .034, .040], thick: .0034, mist: .8, bloom: .04, exposure: 1.1, vignette: .9 }),
  overcast: mood({ sunPower: .9, above: 1.4, aboveColor: [.80, .87, 1], fill: .3, zenith: [.34, .40, .48], horizon: [.62, .67, .72], disc: 0, halo: 0, cloud: .9, cloudLit: [.70, .74, .79], cloudDark: [.40, .44, .50], air: [.60, .65, .70], thick: .003 }),
  storm: mood({ sunPower: .5, above: .8, aboveColor: [.60, .70, .85], fill: .12, zenith: [.06, .075, .10], horizon: [.20, .24, .28], floor: [.05, .06, .07], disc: 0, halo: 0, cloud: 1, cloudLit: [.26, .30, .35], cloudDark: [.05, .06, .08], cloudWind: .02, air: [.17, .20, .24], thick: .006, mist: 1, vignette: 1, wet: 1 }),
  /* a room or a photographer's studio: no horizon, soft light from everywhere */
  studio: mood({ sun: [2.2, .9], sunColor: [1, .96, .90], sunPower: 2.4, above: .9, aboveColor: [1, 1, 1], fill: .2, zenith: [.62, .64, .68], horizon: [.80, .81, .83], floor: [.62, .62, .63], haze: 0, disc: 0, halo: 0, cloud: 0, soft: 1, air: [.80, .81, .83], fog: 0, thick: 0, mist: .2, shafts: 0, vignette: .5 }),
  /* a dim room lit by its own lamps, for things on a table */
  room: mood({ sun: [2.3, .8], sunColor: [.45, .60, 1], sunPower: .35, above: .25, aboveColor: [.5, .6, .9], fill: .05, fillSky: [.30, .36, .52], fillGround: [.12, .09, .07], zenith: [.020, .022, .032], horizon: [.050, .044, .050], floor: [.045, .032, .024], haze: 0, disc: 0, halo: 0, cloud: 0, soft: 1, air: [.045, .038, .036], fog: 0, thick: .004, mist: .7, shafts: .6, bloom: .04, vignette: 1, grade: { shadows: [.90, .98, 1.12], lights: [1.10, 1.0, .86], color: 1.12, contrast: 1.05 } }),
  space: mood({ sun: [2.2, .5], sunPower: 4, sunColor: [1, .97, .92], above: 0, fill: .015, env: .5, zenith: [.001, .001, .003], horizon: [.002, .003, .008], floor: [.001, .001, .003], haze: 0, disc: 0, halo: 0, cloud: 0, stars: 1.4, air: [0, 0, 0], fog: 0, thick: 0, mist: 0, shafts: 0, bloom: .03, vignette: .7 }),
  deep: mood({ sun: [2.9, 1.3], sunColor: [.45, .85, 1], sunPower: 2.2, above: .8, aboveColor: [.30, .75, 1], fill: .10, zenith: [.05, .30, .42], horizon: [.015, .10, .17], floor: [.006, .03, .05], haze: 0, disc: 0, halo: 0, cloud: 0, soft: 1, air: [.018, .12, .19], fog: 0, thick: .03, mist: .8, shafts: 1.6, bloom: .03, vignette: .9, grade: { shadows: [.80, 1.0, 1.14], lights: [.98, 1.03, .98], color: 1.1, contrast: 1.05 } }),
};
export const heading = (turn, lift) => [Math.sin(turn) * Math.cos(lift), Math.sin(lift), -Math.cos(turn) * Math.cos(lift)];
/* halfway between two moods: numbers and lists of numbers fade, everything else switches in the middle */
export function mixMood(a, b, k) { if (k <= 0 || !b) return a; if (k >= 1) return b; const out = {}; for (const n in a) { const x = a[n], y = b[n] ?? x; out[n] = typeof x === 'number' ? x + (y - x) * k : Array.isArray(x) ? x.map((v, i) => v + (y[i] - v) * k) : x && typeof x === 'object' ? mixMood(x, y, k) : k < .5 ? x : y; } return out; }
