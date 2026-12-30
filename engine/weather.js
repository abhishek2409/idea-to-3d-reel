/* ------------------------------------------------------------------
   WEATHER: rain, snow, dust in a sunbeam, embers, bubbles, petals, confetti. Every piece is one stretched quad. Its place comes from its own random
   numbers and the clock, wrapped into a box round the camera, so nothing is stored from frame to frame. Pieces are drawn after the shutter blur,
   because a drop's streak already is its own blur; depth is checked by hand.
   ------------------------------------------------------------------ */
import * as THREE from 'three';
import { dice } from './base.js';
import { U, NOISE, LIGHTS, LAMPS } from './light.js';
/* wind = meters per second. long = how much of a second each piece is smeared over. shape: 0 streak, 1 soft dot, 2 flat flake that tumbles, 3 bubble. own = gives off its own light */
export const WEATHER = {
  rain: { count: 14000, wind: [-1.6, -9.2, 0], size: .0032, long: .026, shape: 0, tint: [.9, .95, 1], alpha: .10, splash: 1 },
  snow: { count: 9000, wind: [-1.8, -1.6, 0], size: .017, long: .010, shape: 1, tint: [1, 1, 1], alpha: .75, sway: .5 },
  dust: { count: 2600, wind: [.10, .03, .05], size: .006, long: 0, shape: 1, tint: [1, .92, .80], alpha: .0, sway: .15 },
  embers: { count: 1600, wind: [.5, 1.6, .2], size: .011, long: .012, shape: 1, tint: [1, .42, .10], alpha: 0, own: 9, sway: 1.1 },
  bubbles: { count: 1500, wind: [.05, .55, 0], size: .030, long: 0, shape: 3, tint: [.8, 1, 1], alpha: .05, sway: .25 },
  petals: { count: 1800, wind: [-1.1, -.75, .3], size: .040, long: 0, shape: 2, tint: [1, .60, .70], alpha: 1, sway: .9 },
  confetti: { count: 2600, wind: [0, -1.1, 0], size: .034, long: 0, shape: 2, tint: [1, 1, 1], alpha: 1, sway: .7, many: 1 },
};
export function buildWeather(kinds, shared, unit = 1) {
  const g = new THREE.Group(), r = dice(7), quad = n => { const q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]); q.instanceCount = n; q.setAttribute('aSeed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: n * 4 }, r), 4)); return q; };
  const common = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor };
  const behind = 'uniform sampler2D tMotion; uniform vec2 uInvSize; varying float vFar; float open1(){ float z = texture2D(tMotion, gl_FragCoord.xy * uInvSize).z; return z <= 0. ? 1. : smoothstep(-.02, .08, (z - vFar) / uUnit); }\n';
  const lit = `vec3 lightAt(vec3 p){ vec3 d, s = uAmb * .35; for (int i = 0; i < ${LAMPS}; i++) { if (i >= uLampN) break; s += lampLight(i, p, d) * .5; } return min(s, vec3(7.)); }`;
  for (const [name, w] of Object.entries(kinds)) {
    const u = { ...U, ...shared, uWind: { value: new THREE.Vector3(...w.wind).multiplyScalar(unit) }, uK: { value: 0 }, uTint: { value: new THREE.Vector3(...w.tint) }, uUnit: { value: unit } }, f = v => Number(v).toFixed(4);
    const mesh = new THREE.Mesh(quad(w.count), new THREE.ShaderMaterial({ ...common, uniforms: u,
      vertexShader: `uniform float uUnit, uPixel, uK; uniform vec3 uWind, uAmb, uTint, uClear, uClearH; varying float vFar, vA; attribute vec4 aSeed; varying vec2 vQ; varying vec3 vC; ${LIGHTS}${lit}
        void main(){ vec3 B = vec3(${w.box ? w.box.map(f).join(', ') : '18., 10., 25.'}) * uUnit; float k = mix(.8, 1.25, aSeed.w); vec3 gone = uWind * k * uTime + uMove, sw = ${f((w.sway || 0) * unit)} * vec3(sin(uTime * (.6 + aSeed.x) + aSeed.y * 40.), .3 * sin(uTime * (.9 + aSeed.y) + aSeed.z * 40.), cos(uTime * (.5 + aSeed.z) + aSeed.x * 40.)), ahead = -vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
          vec3 c = cameraPosition + ahead * B.z * .42, p = mod(aSeed.xyz * B + gone + sw - c, B) - B * .5 + c; float dist = length(p - cameraPosition), wide = ${f(w.size * unit)} * (.5 + fract(aSeed.w * 91.)), seen = max(wide, dist * uPixel * 1.1);
          vec3 vel = uWind * k + uMoveSpeed, a = vel * ${f(w.long)}, eye = normalize(cameraPosition - p), w3; vC = ${w.own ? `uTint * ${f(w.own)} * (.5 + .5 * sin(uTime * 9. + aSeed.x * 60.))` : 'lightAt(p) * uTint'}; ${w.many ? 'vC *= .35 + 1.3 * vec3(fract(aSeed.x * 7.), fract(aSeed.x * 13.), fract(aSeed.x * 23.));' : ''}
          ${w.shape === 0 ? 'vec3 side = normalize(cross(a, eye)); w3 = p + side * position.x * seen + a * position.y;' : w.shape === 2 ? `float t1 = uTime * (1.2 + 2. * aSeed.x) + aSeed.y * 30., t2 = uTime * (.8 + 1.7 * aSeed.z) + aSeed.x * 30.; vec3 e1 = vec3(cos(t1), sin(t1) * .4, sin(t1)), e2 = normalize(cross(e1, vec3(sin(t2), cos(t2), .3))); w3 = p + e1 * position.x * seen * 2. + e2 * (position.y - .5) * seen * 1.4; vC *= .55 + .45 * abs(dot(normalize(cross(e1, e2)), eye));`
            : `vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]); w3 = p + right * position.x * seen * 2. + up * (position.y - .5) * seen * 2. ${w.long ? '+ a * (position.y - .5)' : ''};`}
          vQ = vec2(position.x * 2., position.y); vA = wide / seen * smoothstep(.07, .2, dist / B.z) * smoothstep(.76, .44, dist / B.z) * uK * step(aSeed.x * .98, uK); if (all(lessThan(abs(p - uClear), uClearH))) vA = 0.; // nothing falls through the subject
          vec4 e = viewMatrix * vec4(w3, 1.); vFar = -e.z; gl_Position = projectionMatrix * e; }`.replace('varying float vFar', 'uniform vec3 uMoveSpeed; varying float vFar'),
      fragmentShader: `uniform float uUnit; ${behind}varying vec2 vQ; varying vec3 vC; varying float vA; void main(){ vec2 q = vec2(vQ.x, vQ.y * 2. - 1.); float r = length(q); float a = ${w.shape === 0 ? 'max(0., 1. - vQ.x * vQ.x) * smoothstep(0., .25, vQ.y) * smoothstep(1., .7, vQ.y)' : w.shape === 1 ? 'pow(max(0., 1. - r * r), 1.6)' : w.shape === 2 ? 'smoothstep(1., .9, max(abs(q.x), abs(q.y)))' : '(smoothstep(1., .92, r) * (.10 + .9 * smoothstep(.62, .97, r)) + .9 * smoothstep(.22, .05, length(q - vec2(-.38, .42))))'} * open1() * vA; gl_FragColor = vec4(vC * a * 1.4, a * ${f(w.alpha)}); }` }));
    mesh.frustumCulled = false; mesh.userData = { kind: name, weather: 1 }; mesh.material.userData.k = u.uK; g.add(mesh);
    if (w.splash) { const s = new THREE.Mesh(quad(1500), new THREE.ShaderMaterial({ ...common, uniforms: u, // where the rain hits the ground
      vertexShader: `uniform float uUnit, uK; uniform vec3 uAmb; varying float vFar, vT; attribute vec4 aSeed; varying vec2 vQ; varying vec3 vC; ${LIGHTS}${lit} float h(float n){ return fract(sin(n) * 43758.5453); }
        void main(){ float beat = uTime * (2.6 + aSeed.w) + aSeed.z * 9., n = floor(beat); vT = fract(beat); vec3 ahead = -vec3(viewMatrix[0][2], 0., viewMatrix[2][2]), p = cameraPosition + (normalize(ahead) * (1. + 17. * h(n * 2.3 + aSeed.y * 57.)) + vec3(-ahead.z, 0., ahead.x) * (h(n * 1.7 + aSeed.x * 91.) - .5) * 13.) * uUnit; p.y = 0.; float s = (.014 + .030 * aSeed.w * aSeed.w) * (.4 + vT) * uUnit; vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
          vQ = vec2(position.x * 2., position.y); vC = lightAt(p + vec3(0., .05, 0.)) * uK; vec4 e = viewMatrix * vec4(p + right * position.x * s * 1.7 + vec3(0., position.y * s * 1.2, 0.), 1.); vFar = -e.z; gl_Position = projectionMatrix * e; }`,
      fragmentShader: `uniform float uUnit; ${behind}varying vec2 vQ; varying vec3 vC; varying float vT; void main(){ float up = vQ.y, spike = smoothstep(.16 * (1. - up), 0., abs(vQ.x)) * smoothstep(1., .1, up / max(.05, 3.6 * vT * (1. - vT))), ring = smoothstep(.22, 0., abs(length(vec2(vQ.x, (vQ.y - .14) * 6.)) - .2 - .7 * vT)), a = min(1., spike + ring * .2) * (1. - vT) * open1(); gl_FragColor = vec4(vC * a * .8, a * .1); }` }));
      s.frustumCulled = false; s.userData = { kind: name, weather: 1, ground: 1 }; s.material.userData.k = u.uK; g.add(s); }
  }
  return g;
}
