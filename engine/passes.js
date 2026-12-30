/* ------------------------------------------------------------------
   SCREEN PASSES. The scene is drawn into a high-range picture first; these shaders then work on that picture:
   lit air, shutter blur, focus, glow, film grade.
   ------------------------------------------------------------------ */
import * as THREE from 'three';
import { clamp, lerp, smooth } from './base.js';
import { NOISE, LIGHTS } from './light.js';
export class Screen { // draws one big triangle with a given shader
  constructor(renderer) { this.r = renderer; this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new THREE.Scene(); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); this.mesh = new THREE.Mesh(g); this.mesh.frustumCulled = false; this.scene.add(this.mesh); }
  draw(material, target) { this.mesh.material = material; this.r.setRenderTarget(target); this.r.render(this.scene, this.cam); }
}
export const screenShader = (uniforms, fragmentShader, extra = {}) => new THREE.ShaderMaterial({ uniforms, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vUv;\n' + fragmentShader, ...extra });
export const target = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, ...o });
const IGN = 'float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }\n';

/* Light you can see in the air. For each pixel, walk the ray from the eye to the first solid thing and add up what the mist throws back.
   Lamps: samples bunched around each lamp (equi-angular), so few are needed. Sun and the shadowed lamp: even steps that ask the shadow map, which gives shafts. */
export const airShader = u => screenShader(u, /* glsl */`
  #include <packing>
  uniform sampler2D tMotion, uSunMap, uSpotMap; uniform mat4 uInvVP, uSunMat, uSpotMat; uniform vec3 uEye, uSunDir, uSunTint; uniform float uAir, uMist, uThick, uShafts, uReach, uUnit; uniform int uSpotAt; ${NOISE}${LIGHTS}${IGN}
  float mist(vec3 p){ vec3 q = (p - uMove * .82) / uUnit + vec3(uTime * .3, -uTime * .08, 0.); return .35 + 1.3 * smoothstep(.22, .85, noise(q * vec3(.42, .75, .36)) * .65 + .35 * noise(q * 1.7)); }
  float phase(float c, float g){ return .0796 * (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5); }
  float seen(sampler2D map, mat4 m, vec3 p){ vec4 q = m * vec4(p, 1.); vec3 s = q.xyz / q.w; if (q.w <= 0. || s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1. || s.z > 1.) return 1.; return step(s.z - .002, unpackRGBAToDepth(texture2D(map, s.xy))); }
  void main(){
    vec4 w = uInvVP * vec4(vUv * 2. - 1., 1., 1.); vec3 rd = normalize(w.xyz / w.w - uEye); vec4 mo = texture2D(tMotion, vUv), c = uInvVP * vec4(0., 0., 1., 1.);
    float along = max(.2, dot(rd, normalize(c.xyz / c.w - uEye))), far = uReach, reach = mo.z <= 0. ? far : min(far, mo.z / along), j = ign(gl_FragCoord.xy + fract(uTime * 7.) * 61.); vec3 sum = vec3(0.);
    if (uMist > .001 && uGlow > .001) for (int i = 0; i < ${'${LAMPS}'}; i++) { if (i >= uLampN) break; vec3 lp = uLampPos[i].xyz; float tc = dot(lp - uEye, rd), D = max(.02 * uUnit, length(uEye + rd * tc - lp)), R = uLampPos[i].w; if (D > R || tc < -R) continue;
      float a = atan(-min(tc, tc) / D), b = atan((min(reach, tc + R) - tc) / D); if (tc > R) a = atan(-R / D); if (b <= a) continue; vec3 s = vec3(0.); const int N = 12;
      for (int k = 0; k < N; k++) { float th = mix(a, b, (float(k) + j) / float(N)), tn = tan(th), t = tc + D * tn; vec3 p = uEye + rd * t, dir; float r2 = D * D * (1. + tn * tn); vec3 li = lampLight(i, p, dir) * r2; if (i == uSpotAt) li *= seen(uSpotMap, uSpotMat, p); s += li * mist(p) * phase(dot(-dir, -rd), uLampDir[i].w < -1. ? .2 : .55); }
      sum += s * (b - a) / (D * float(N)) * .10 * uMist * uLampTint[i].a1; }
    if (uShafts > .001) { vec3 s = vec3(0.); const int N = 14; float L = min(reach, far * .5); for (int k = 0; k < N; k++) { float t = L * (float(k) + j) / float(N); vec3 p = uEye + rd * t; s += uSunTint * seen(uSunMap, uSunMat, p) * mist(p) * exp(-t * uThick * 2.); } sum += s / float(N) * phase(dot(uSunDir, rd), .5) * (1. - exp(-L * uThick)) * uShafts * 1.6; }
    float haze = 1. - exp(-reach * uThick * (1. + uWet * .6)); if (mo.z <= 0.) haze *= .35;
    gl_FragColor = vec4(sum * uAir, haze * uAir); }`.replace('${LAMPS}', '10').replace(' * uLampTint[i].a1', ''));

/* Lays the air on, then the shutter: gather along each pixel's own smear. What rides with the camera does not smear, so the subject stays sharp. */
export const lensShader = u => screenShader(u, /* glsl */`
  uniform sampler2D tScene, tMotion, tAir; uniform vec2 uPx; uniform vec3 uAirTint; uniform float uBlur, uAir, uTime; ${IGN}
  void main(){
    vec4 mo = texture2D(tMotion, vUv); vec3 c = texture2D(tScene, vUv).rgb;
    if (uBlur > .001) {
      vec2 v = mo.xy; float best = dot(v, v); // a still pixel next to a fast one must let the smear cross it, unless it is the subject
      if (mo.w < .5) for (int i = 0; i < 4; i++) { vec2 o = vec2(i == 0 ? 1. : i == 1 ? -1. : 0., i == 2 ? 1. : i == 3 ? -1. : 0.) * uPx * 14.; vec4 n = texture2D(tMotion, vUv + o); if (n.w < .5 && dot(n.xy, n.xy) > best) { best = dot(n.xy, n.xy); v = n.xy; } }
      v *= uBlur; float len = length(v); v *= min(1., .20 / max(len, 1e-5));
      if (len > uPx.y * .6) { float j = ign(gl_FragCoord.xy) - .5; vec3 s = c; float n = 1.; for (int i = 0; i < 32; i++) { vec2 q = vUv + v * ((float(i) + .5 + j) / 32. - .5); if (q.x < 0. || q.x > 1. || q.y < 0. || q.y > 1.) continue; vec4 m = texture2D(tMotion, q); float k = abs(m.w - mo.w) < .5 ? 1. : 0.; s += min(texture2D(tScene, q).rgb, vec3(24.)) * k; n += k; } c = s / n; } }
    if (uAir > .001) { vec4 a = vec4(0.); float n = 0.; // smooth the grainy half-size air without bleeding over edges
      for (int x = -2; x <= 2; x++) for (int y = -2; y <= 2; y++) { vec2 q = vUv + vec2(x, y) * uPx * 2.; float d = texture2D(tMotion, q).z, k = exp(-abs(d - mo.z) / (.02 + mo.z * .10)) + .0001; a += texture2D(tAir, q) * k; n += k; } a /= n; c = mix(c, uAirTint, clamp(a.a, 0., 1.)) + a.rgb; }
    gl_FragColor = vec4(max(c, vec3(0.)), 1.); }`);

/* Focus: things nearer or farther than uFocus spread into soft discs, the way a real lens does it. Makes small things look small. */
export const focusShader = u => screenShader(u, /* glsl */`
  uniform sampler2D tScene, tMotion; uniform vec2 uPx; uniform float uFocus, uOpen, uTime; ${IGN}
  float disc(float z){ if (z <= 0.) z = 1e4; return clamp(uOpen * abs(1. - uFocus / z), 0., .032); }
  void main(){ float zc = texture2D(tMotion, vUv).z, cc = disc(zc), tot = 1.; vec3 c = texture2D(tScene, vUv).rgb; if (zc <= 0.) zc = 1e4; float asp = uPx.y / uPx.x, a = ign(gl_FragCoord.xy) * 6.283;
    for (int i = 0; i < 56; i++) { float r = sqrt((float(i) + .5) / 56.) * .032; a += 2.39996; vec2 q = vUv + vec2(cos(a) / asp, sin(a)) * r; float z = texture2D(tMotion, q).z, s = disc(z); if (z <= 0.) z = 1e4; if (z > zc) s = clamp(s, 0., cc * 2.); float m = smoothstep(r - .0016, r + .0016, s); c += mix(c / tot, min(texture2D(tScene, q).rgb, vec3(30.)), m); tot += 1.; }
    gl_FragColor = vec4(c / tot, 1.); }`);

/* Glow around things brighter than film can hold: shrink the picture several times, then add it back up. */
export const downShader = u => screenShader(u, `uniform sampler2D tMap; uniform vec2 uPx; uniform float uFirst; vec3 g(vec2 o){ vec3 c = texture2D(tMap, vUv + o * uPx).rgb; if (uFirst > .5) { c = min(c, vec3(40.)); float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.9, 3.5, l); } return c; }
  void main(){ gl_FragColor = vec4(g(vec2(0.)) * .25 + (g(vec2(1.)) + g(vec2(-1.)) + g(vec2(1., -1.)) + g(vec2(-1., 1.))) * .125 + (g(vec2(2., 0.)) + g(vec2(-2., 0.)) + g(vec2(0., 2.)) + g(vec2(0., -2.))) * .0625, 1.); }`);
export const upShader = u => screenShader(u, `uniform sampler2D tMap; uniform vec2 uPx; uniform float uGain; void main(){ vec3 c = vec3(0.); for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) c += texture2D(tMap, vUv + vec2(x, y) * uPx).rgb * (x == 0 ? 2. : 1.) * (y == 0 ? 2. : 1.); gl_FragColor = vec4(c / 16. * uGain, 1.); }`, { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.AddEquation });

/* The film look is a 3D lookup table, the same thing a colorist hands over: any color in, graded color out. */
const LUT = 32;
export function bakeGrade({ shadows = [.9, .99, 1.1], lights = [1.06, 1, .92], color = 1.1, contrast = 1.04 } = {}) {
  const data = new Uint8Array(LUT ** 3 * 4), curve = x => clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14)), srgb = x => x <= .0031308 ? x * 12.92 : 1.055 * Math.pow(x, 1 / 2.4) - .055;
  for (let b = 0, i = 0; b < LUT; b++) for (let g = 0; g < LUT; g++) for (let r = 0; r < LUT; r++) {
    let c = [r, g, b].map(v => Math.pow(2, v / (LUT - 1) * 16 - 10) - Math.pow(2, -10)); const L = c[0] * .2126 + c[1] * .7152 + c[2] * .0722; c = c.map(v => Math.max(0, lerp(L, v, color)));
    const s = 1 - smooth(0, .16, L), h = smooth(.18, 1.6, L); c = c.map((v, k) => v * lerp(1, shadows[k], s) * lerp(1, lights[k], h));
    const peak = Math.max(...c, 1e-6), roll = smooth(1.5, 14, peak) * .75; c = c.map(v => lerp(v, peak, roll)); c = c.map(v => .18 * Math.pow(Math.max(v, 0) / .18, contrast)).map(v => curve(v * 1.04)); c = [c[0] * .985 + .004, c[1] * .985 + .006, c[2] * .978 + .011];
    for (let k = 0; k < 3; k++) data[i++] = srgb(clamp(c[k])) * 255 + .5; data[i++] = 255;
  }
  const t = new THREE.Data3DTexture(data, LUT, LUT, LUT); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping; t.unpackAlignment = 1; t.needsUpdate = true; return t;
}
export const finishShader = u => screenShader(u, /* glsl */`
  precision highp sampler3D; uniform sampler2D tMap, tGlow; uniform sampler3D tLut, tLut2; uniform float uExposure, uBloom, uGrade, uTime, uAspect, uVignette, uGrain, uLutMix;
  vec3 plain(vec3 c){ c = mix(c, 1. - exp(-c), smoothstep(.0, 1., max(c.r, max(c.g, c.b)))); return mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c)); }
  float h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){
    vec3 c = texture2D(tMap, vUv).rgb, g = texture2D(tGlow, vUv).rgb; c += g * uBloom; c += g * vec3(.10, .02, .0) * uGrade * uBloom; // halation: film's red halo
    vec2 d = (vUv - .5) * vec2(min(uAspect, 1.6), 1.); c *= uExposure; vec3 a = clamp(plain(c), 0., 1.), f = c * mix(1., .42, smoothstep(.25, 1.05, length(d)) * uVignette), k = clamp((log2(max(f, vec3(0.)) + exp2(-10.)) + 10.) / 16., 0., 1.) * ${((LUT - 1) / LUT).toFixed(6)} + ${(.5 / LUT).toFixed(6)};
    f = texture(tLut, k).rgb; if (uLutMix > .001) f = mix(f, texture(tLut2, k).rgb, uLutMix);
    float n = h2(gl_FragCoord.xy + fract(uTime) * 311.) + h2(gl_FragCoord.xy * 1.7 + fract(uTime) * 97.) - 1., l = dot(f, vec3(.3, .6, .1)); f += n * .030 * uGrain * (1. - l) * smoothstep(.0, .12, l + .05);
    gl_FragColor = vec4(mix(a, f, uGrade) + (h2(gl_FragCoord.xy + 5.) - .5) / 255., 1.); }`);

/* One world gives way to the next while the subject stays: two finished pictures, joined along a line that sweeps through the scene, with a crest of light on it. */
export const joinShader = u => screenShader(u, /* glsl */`
  uniform sampler2D tA, tB, dA, dB; uniform mat4 uInvVP; uniform vec3 uEye, uCrest, uLineDir; uniform float uLine, uSoft, uJoin;
  vec3 at(sampler2D d, float far){ vec4 w = uInvVP * vec4(vUv * 2. - 1., 1., 1.), c = uInvVP * vec4(0., 0., 1., 1.); vec3 rd = normalize(w.xyz / w.w - uEye); float z = texture2D(d, vUv).z; return uEye + rd * (z <= 0. ? far : min(far, z / max(.2, dot(rd, normalize(c.xyz / c.w - uEye))))); }
  void main(){ vec3 a = texture2D(tA, vUv).rgb; if (uJoin > .5) { vec3 b = texture2D(tB, vUv).rgb; float za = texture2D(dA, vUv).z, zb = texture2D(dB, vUv).z, far = uSoft * 500., s = max(dot(at(dA, far), uLineDir), dot(at(dB, far), uLineDir)), soft = uSoft * (za <= 0. && zb <= 0. ? 60. : 1.), k = smoothstep(-soft, soft, s - uLine), g = (s - uLine) / (soft * .8), e = exp(-g * g); a = mix(a, b, k); a = 1. - (1. - a) * (1. - uCrest * e * .42); } gl_FragColor = vec4(a, 1.); }`);
