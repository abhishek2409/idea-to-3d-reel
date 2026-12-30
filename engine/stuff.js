/* ------------------------------------------------------------------
   STUFF: what things are made of. three.js does the physics of light; these add what makes a
   surface look used and real: grain, dents, dirt, wear, edges. All of it is worked out from the
   position in meters (vP), so nothing needs a photo and nothing stretches.
   ------------------------------------------------------------------ */
import * as THREE from 'three';
import { U, NOISE, LIGHTS } from './light.js';
export const Std = o => new THREE.MeshStandardMaterial(o), Phy = o => new THREE.MeshPhysicalMaterial(o);
const rgb = c => { const k = new THREE.Color(c); return `vec3(${k.r.toFixed(4)}, ${k.g.toFixed(4)}, ${k.b.toFixed(4)})`; }, f1 = v => Number(v).toFixed(5);

/* How any point gets from its own mesh to its place in the world. The picture, the shadows and the motion blur all use this same
   piece, so they always agree. Subjects start pressed flat on their box and spring out (uClock); the crowd rises or grows (uStreet). */
export const MOVE = /* glsl */`
uniform float uNow; uniform vec4 uStreetFrom, uGone; uniform float uStreetK;
#ifdef ACTOR
  uniform mat4 uRoot, uRootInv; uniform float uClock, uLate, uSpringy, uTake, uLen; uniform vec3 uFace; uniform int uBoxN; uniform vec3 uBoxC[6], uBoxH[6];
  float arrives(float d){ return uTake * (1. - exp(-2.4 * d)) / .90928; }
  vec3 onBox(vec3 q){ vec3 c = uBoxC[0], h = uBoxH[0]; float best = 1e9; for (int i = 0; i < 6; i++) { if (i >= uBoxN) break; vec3 a = abs(q - uBoxC[i]) / uBoxH[i]; float m = max(a.x, max(a.y, a.z)); if (m < best) { best = m; c = uBoxC[i]; h = uBoxH[i]; } } vec3 d = q - c, a = abs(d) / h; return c + d / max(max(a.x, a.y), max(a.z, .001)); }
  float ripe(vec3 q){ return clamp((uClock - arrives(clamp(length(q - uFace) / uLen, 0., 1.)) - uLate) / .95, 0., 1.); }
  vec3 morph(vec3 q, float m){ if (m >= 1.) return q; float k = m - 1.; return mix(onBox(q), q, 1. + mix(1., 2.1, uSpringy) * k * k * k + 1.1 * uSpringy * k * k); }
#endif
FLEX
vec3 bend(vec3 q, float t){
#ifdef FLEXES
  return flex(q, t);
#else
  return q;
#endif
}
vec3 worldOf(vec3 p, mat4 M, float t, out float m){
  vec3 w = (M * vec4(p, 1.)).xyz; m = 1.;
#ifdef ACTOR
  vec3 q = (uRootInv * vec4(w, 1.)).xyz; m = ripe(q); q = morph(bend(q, t), m); w = (uRoot * vec4(q, 1.)).xyz;
#elif defined(CROWD)
  vec3 o = M[3].xyz; w = bend(p * vec3(length(M[0].xyz), length(M[1].xyz), length(M[2].xyz)), t) / vec3(length(M[0].xyz), length(M[1].xyz), length(M[2].xyz)); w = (M * vec4(w, 1.)).xyz;
  float id = fract(sin(dot(floor((o - uMoveV) * 8. + .5), vec3(12.99, 78.23, 37.7))) * 43758.5), late = min(.62, length(o - uStreetFrom.xyz) / uStreetFrom.w * .62) + .05 * id, u = clamp((uStreetK - late) / .33, 0., 1.), e = 1. - pow(1. - u, 3.) * cos(u * 5.2);
  w = CROWD == 2 ? o + (w - o) * e : w - vec3(0., uStreetFrom.w * .18 * (1. - e), 0.); if (u <= 0. || dot(o, uGone.xyz) > uGone.w) w = vec3(0., -9e3, 0.);
#else
  w = bend(w, t);
#endif
  return w; }
`;
const place = `
  mat4 M = modelMatrix;
  #ifdef USE_INSTANCING
    M = modelMatrix * instanceMatrix;
  #endif
  float mRipe; vec3 wP = worldOf(position, M, uNow, mRipe);`;
const defs = d => `uniform vec3 uMoveV;\n${d.actor ? '#define ACTOR\n' : d.crowd ? `#define CROWD ${d.crowd}\n` : ''}${d.flex ? '#define FLEXES\n' : ''}` + MOVE.replace('FLEX\n', d.flex ? d.flex + '\n' : '');

/* dress() writes down what to add to a three.js material; wear() puts it in once it is known who wears it. The hooks are GLSL:
   color (diffuseColor.rgb), rough (roughnessFactor), metal (metalnessFactor), normal (use bump(normal, height)), glow (totalEmissiveRadiance), out (outgoingLight), head (functions).
   They can read: vP (own place in meters), vWPos, vWN (world place and normal), vObj, vObjN (inside the mesh), vSize (scale of this copy), vId (0..1, different per copy), vUvW (0..1 over a panel). */
export function dress(mat, hooks = {}) { mat.userData.hooks = hooks; return mat; }
/* adds a few more lines of GLSL to a ready-made material: also(stuff.cloth({...}), { color: 'diffuseColor.rgb = ...;', glow: '...' }) */
export const also = (mat, more) => { const h = { ...(mat.userData.hooks || {}) }; for (const k in more) h[k] = !(k in h) ? more[k] : typeof h[k] === 'string' ? h[k] + '\n' + more[k] : Array.isArray(h[k]) ? [...h[k], ...more[k]] : typeof h[k] === 'object' ? { ...h[k], ...more[k] } : more[k]; mat.userData.hooks = h; return mat; };
export function wear(mat, who, shared) { // who: { actor, crowd, late, springy, box, flex, key }
  const h = mat.userData.hooks || {}, flex = who.flex ? who.flex : null, d = { actor: !!who.actor, crowd: who.crowd || 0, flex }, own = who.actor ? { ...who.actor.uniforms, uLate: { value: who.late ?? .2 }, uSpringy: { value: who.springy ?? 1 } } : {};
  const uniforms = { ...U, uMoveV: U.uMove, uStreetK: U.uStreet, ...shared, ...own, ...(h.uniforms || {}) }, clear = mat.clearcoat > 0, box = who.actor ? rgbOf(who.actor.boxColor) : 'vec3(.5)';
  const toy = !!h.toy; const name = 'wear:' + hash(JSON.stringify([d, h.head, h.color, h.rough, h.metal, h.normal, h.glow, h.out, h.vhead, h.vert, clear, box, h.lamps, h.under]));
  mat.customProgramCacheKey = () => name;
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${defs(d)}\nvarying vec3 vP, vObj, vObjN, vWPos, vWN, vSize; varying vec2 vUvW; varying float vId, vM, vWay; ${h.vhead || ''}`)
      .replace('#include <defaultnormal_vertex>', `${place}
        vSize = vec3(1.); vId = 0.;
        #ifdef USE_INSTANCING
          vSize = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vId = fract(sin(dot(instanceMatrix[3].xyz, vec3(12.99, 78.23, 37.7))) * 43758.5);
        #endif
        mat3 N3 = mat3(M); vec3 sq = vec3(dot(N3[0], N3[0]), dot(N3[1], N3[1]), dot(N3[2], N3[2])), wN = normalize(N3 * (objectNormal / sq));
        #ifdef FLEXES
          { vec3 a = abs(objectNormal.y) < .9 ? vec3(0., 1., 0.) : vec3(1., 0., 0.), t1 = normalize(cross(a, objectNormal)), t2 = cross(objectNormal, t1); float e = .01, q; vec3 n = cross(worldOf(position + t1 * e, M, uNow, q) - wP, worldOf(position + t2 * e, M, uNow, q) - wP); if (dot(n, n) > 1e-14 && mRipe >= 1.) wN = normalize(n) * (determinant(N3) < 0. ? -1. : 1.); }
        #endif
        vec3 transformedNormal = normalize(mat3(viewMatrix) * wN);
        vObj = position; vObjN = objectNormal; vUvW = uv; vWPos = wP; vWN = wN; vM = mRipe; vWay = 0.;
        #ifdef ACTOR
          vP = (uRootInv * M * vec4(position, 1.)).xyz; vWay = clamp(length(vP - uFace) / uLen, 0., 1.);
        #elif defined(CROWD)
          vP = position * vSize;
        #else
          vP = wP - uMoveV;
        #endif
        ${h.vert || ''}`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = viewMatrix * vec4(wP, 1.); gl_Position = projectionMatrix * mvPosition;')
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = vec4(wP, 1.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vP, vObj, vObjN, vWPos, vWN, vSize; varying vec2 vUvW; varying float vId, vM, vWay; uniform float uSteel, uMirror; uniform vec3 uAmb;
        ${LIGHTS}${NOISE} float gSteel, gRough, gCover;
        /* tilt the normal by the slope of a height, in meters. Fades out where a pixel is bigger than the detail */
        vec3 bump(vec3 n, float h){ vec3 p = -vViewPosition, dx = dFdx(p), dy = dFdy(p), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1); vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2); float px = length(dx) + length(dy); return normalize(abs(det) * n - g / (1. + px * px * 900.)); }
        ${h.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        gSteel = ${d.actor ? 'clamp(uSteel * 2.2 - vWay * 1.2, 0., 1.)' : 'uSteel'}; gCover = 0.; gRough = 0.; vec3 plainC = diffuseColor.rgb;
        ${h.color || ''}
        ${d.actor ? `float mine = smoothstep(.12, .62, vM); diffuseColor.rgb = mix(${box}, diffuseColor.rgb, mine); ${mat.transparent ? 'if (vM < 1.) diffuseColor.a = mix(1., diffuseColor.a, smoothstep(.35, .95, vM));' : ''}` : ''}`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; ${h.rough || ''} roughnessFactor = mix(.45, clamp(roughnessFactor, .03, 1.), gSteel);`)
      .replace('#include <metalnessmap_fragment>', `float metalnessFactor = metalness; ${h.metal || ''} metalnessFactor *= gSteel${d.actor ? ' * mine' : ''};`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${h.normal ? `{ vec3 before = normal; ${h.normal} normal = normalize(mix(before, normal, gSteel)); }` : ''}
        ${d.actor ? 'if (vM < 1.) { vec3 fl = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition))); normal = normalize(mix(fl, normal, smoothstep(.1, .8, vM))); }' : ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n{ ${h.glow || ''} }${d.actor ? ' totalEmissiveRadiance *= smoothstep(.8, 1., vM);' : ''}`)
      .replace('#include <lights_fragment_begin>', `#include <lights_fragment_begin>
        ${h.lamps === 0 ? '' : `if (uGlow > .001) { vec3 ld; for (int i = 0; i < ${U.uLampPos.value.length}; i++) { if (i >= uLampN) break; if (uLampTint[i].w > .5) continue;
          directLight.color = lampLight(i, vWPos, ld); directLight.direction = normalize((viewMatrix * vec4(ld, 0.)).xyz); directLight.visible = true;
          RE_Direct(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); } }`}`)
      /* ground under the subject: what the subject hides from the open sky also loses the sky's soft light, so it looks heavy and not pasted on */
      .replace('#include <lights_fragment_maps>', `#include <lights_fragment_maps>${h.under ? `
        #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 1
          { DirectionalLightShadow d = directionalLightShadows[1]; float open = mix(.22, 1., getShadow(directionalShadowMap[1], d.shadowMapSize, d.shadowIntensity, d.shadowBias, d.shadowRadius, vDirectionalShadowCoord[1])); irradiance *= open; iblIrradiance *= open; radiance *= open; float near = mix(.42, 1., smoothstep(.22, 1., open)); reflectedLight.directDiffuse *= near; reflectedLight.directSpecular *= near; }
        #endif` : ''}`)
      .replace('#include <opaque_fragment>', `${h.out || ''}\n#include <opaque_fragment>`);
    if (clear) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', `#include <lights_physical_fragment>\n material.clearcoat *= gSteel * (1. - gCover)${d.actor ? ' * smoothstep(.6, 1., vM)' : ''};`);
    if (s.fragmentShader.includes('? DirectionalLight')) throw Error('browsers refuse this shader');
  };
  /* the same movement for the shadow map and for the motion picture */
  mat.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: mat.side }); const dm = mat.userData.depth; dm.customProgramCacheKey = () => 'depth:' + toy + hash(JSON.stringify(d));
  dm.onBeforeCompile = s => { Object.assign(s.uniforms, uniforms); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${defs(d)} varying float vMm;`).replace('#include <project_vertex>', `${place} vMm = mRipe; ${d.actor ? 'if (mRipe < .05) wP = mix(wP, (uRoot * vec4(uBoxC[0], 1.)).xyz, .03);' : ''} vec4 mvPosition = viewMatrix * vec4(wP, 1.); gl_Position = projectionMatrix * mvPosition;`); if (toy) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vMm;').replace('void main() {', 'void main() { if (vMm > .02) discard;'); };
  mat.userData.motion = new THREE.ShaderMaterial({ side: mat.side, uniforms: { ...uniforms, uWas: { value: new THREE.Matrix4() }, uRootWas: who.actor ? who.actor.rootWas : { value: new THREE.Matrix4() }, uRide: { value: 0 } },
    vertexShader: `${defs(d)}\nuniform mat4 uWas, uThen, uRootWas; uniform float uBefore; varying vec4 vNow, vWas; varying float vDepth, vMm;
      void main(){ ${place} vMm = mRipe;
        mat4 W = uWas; vec3 b; float r2;
        #ifdef USE_INSTANCING
          W = uWas * instanceMatrix;
        #endif
        ${d.actor ? 'if (mRipe < 1.) b = wP; else { vec3 q = (inverse(uRootWas) * W * vec4(position, 1.)).xyz; b = (uRootWas * vec4(bend(q, uBefore), 1.)).xyz; }'
        : 'b = worldOf(position, M, uBefore, r2) + ((W - M) * vec4(position, 1.)).xyz;'}
        vec4 v = viewMatrix * vec4(wP, 1.); vDepth = -v.z; vNow = projectionMatrix * v; vWas = uThen * vec4(b, 1.); gl_Position = vNow; }`,
    fragmentShader: `uniform float uRide; varying vec4 vNow, vWas; varying float vDepth, vMm; void main(){ ${toy ? 'if (vMm > .02) discard;' : ''} vec2 v = vWas.w > .05 ? (vNow.xy / vNow.w - vWas.xy / vWas.w) * .5 : vec2(0.); gl_FragColor = vec4(v, vDepth, uRide); }` });
  return mat;
}
const rgbOf = c => rgb(c), hash = s => { let h = 5381; for (let i = 0; i < s.length; i++) h = (h * 33) ^ s.charCodeAt(i); return (h >>> 0).toString(36); };

/* ------------------------------------------------------------------
   READY-MADE MATERIALS. s is the size of the detail: 1 suits things measured in meters, .1 to .3 suits table-top scenes where 1 = 10 cm... try it and look.
   ------------------------------------------------------------------ */
const FROST = (amount, tint) => amount ? `{ float up = smoothstep(.55, .95, vWN.y), fn = fbm(vP * vec3(3.1, 3.1, 1.7) + 4.); gCover = clamp(up * smoothstep(.36, .58, fn + .12 * up) * ${f1(amount)}, 0., 1.) * gSteel; diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(tint)}, gCover); }` : '';
export const stuff = {
  /* painted metal or wood: thin plate is never flat, dirt runs down, and it can carry snow or dust (cover, coverTint). color2 with line = [axis, height] paints a second color above that line */
  paint: ({ color = 0xb02a1c, rough = .42, coat = .9, dirt = .5, dents = 1, s = 1, cover = 0, coverTint = 0xcad6e4, extra = '' } = {}) => dress(Phy({ color, roughness: rough, metalness: .3, clearcoat: coat, clearcoatRoughness: .1 }), {
    color: `${extra} float streak = noise(vec3(vP.z * 11., vP.y * .9, vP.x * 11.) * ${f1(1 / s)}) * noise(vec3(vP.z * 37., vP.y * 1.7, vP.x * 37.) * ${f1(1 / s)}), dirt = gSteel * clamp((.2 + .9 * streak) * smoothstep(.35, .75, fbm(vP * ${f1(.8 / s)})) * ${f1(dirt)}, 0., 1.); gRough = dirt; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .038, .032), dirt * .75); ${FROST(cover, coverTint)}`,
    rough: `roughnessFactor = mix(roughnessFactor + .18 * (fbm(vP * ${f1(6 / s)}) - .5) + gRough * .35, .92, gCover);`, metal: 'metalnessFactor *= (1. - gRough) * (1. - gCover);',
    normal: `normal = bump(normal, ${f1(s * dents)} * (noise(vP * ${f1(1.1 / s)}) * .0042 + noise(vP * ${f1(2.9 / s)}) * .0012) + gCover * ${f1(.02 * s)} * fbm(vP * ${f1(14 / s)}));` }),
  /* bare metal: chrome (rough .1), steel (.3), brass, copper, gold (colors 0xb5852f, 0xb8653c, 0xe0a84a). rust 0..1 */
  metal: ({ color = 0xb4b8bc, rough = .3, wear: w = .2, rust = 0, rustTint = 0x4a2412, brushed = 0, s = 1, cover = 0, coverTint = 0xcad6e4 } = {}) => dress(Std({ color, roughness: rough, metalness: 1 }), {
    color: `gRough = ${rust ? `smoothstep(${f1(.72 - .3 * rust)}, ${f1(.90 - .3 * rust)}, fbm(vP * ${f1(7 / s)} + 2.))` : '0.'}; diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(rustTint)} * (.6 + .8 * noise(vP * ${f1(40 / s)})), gRough * gSteel); ${FROST(cover, coverTint)}`,
    rough: `roughnessFactor = mix(mix(roughnessFactor + ${f1(w)} * (fbm(vP * ${f1(9 / s)}) - .45) ${brushed ? `+ ${f1(brushed * .3)} * (noise(vP * vec3(4., 220., 4.) * ${f1(1 / s)}) - .5)` : ''}, .85, gRough), .92, gCover);`, metal: 'metalnessFactor *= (1. - .85 * gRough) * (1. - gCover);',
    normal: `normal = bump(normal, ${f1(s)} * (.0004 * fbm(vP * ${f1(30 / s)}) + gRough * .004 * fbm(vP * ${f1(40 / s)}) + gCover * .012 * fbm(vP * ${f1(16 / s)})));` }),
  rubber: ({ color = 0x141516, rough = .78, s = 1 } = {}) => dress(Std({ color, roughness: rough, metalness: 0 }), { rough: `roughnessFactor += .14 * (fbm(vP * ${f1(12 / s)}) - .5);`, normal: `normal = bump(normal, ${f1(.0012 * s)} * noise(vP * ${f1(60 / s)}));` }),
  /* hard, glossy, a little uneven: ceramic, enamel, molded plastic, shell, candy */
  glaze: ({ color = 0xf2ece2, rough = .22, coat = 1, speck = 0, s = 1 } = {}) => dress(Phy({ color, roughness: rough + .2, metalness: 0, clearcoat: coat, clearcoatRoughness: rough * .4 }), {
    color: `diffuseColor.rgb *= .93 + .12 * fbm(vP * ${f1(2.2 / s)}); ${speck ? `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.12, .08, .05), ${f1(speck)} * smoothstep(.80, .86, noise(vP * ${f1(46 / s)})));` : ''}`, normal: `normal = bump(normal, ${f1(s)} * (.0020 * noise(vP * ${f1(1.7 / s)}) + .0004 * noise(vP * ${f1(7 / s)})));` }),
  plastic: ({ color = 0x2a2d31, rough = .45, s = 1 } = {}) => dress(Std({ color, roughness: rough, metalness: 0 }), { rough: `roughnessFactor += .16 * (fbm(vP * ${f1(5 / s)}) - .5);`, normal: `normal = bump(normal, ${f1(.0005 * s)} * noise(vP * ${f1(90 / s)}));` }),
  /* tinted glass that reflects its surroundings. tint is what shows behind it; glow lights it from inside (a color times a power, when the lamps are on) */
  glass: ({ color = 0x39434d, rough = .045, glow = null, power = 1 } = {}) => dress(Std({ color, roughness: rough, metalness: .72 }), glow ? { glow: `totalEmissiveRadiance += uGlow * ${rgb(glow)} * ${f1(power)} * (.45 + .55 * fbm(vP * 3.));` } : {}),
  /* see-through glass: a thin bright shell that is strongest at its edges */
  clear: ({ color = 0xffffff, opacity = .05, edge = .35, rough = .04 } = {}) => dress(Phy({ color, roughness: rough, metalness: 0, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }), { out: `float rim = pow(1. - abs(dot(normalize(vViewPosition), normal)), 3.); outgoingLight -= .7 * vM * reflectedLight.directDiffuse; diffuseColor.a = clamp(diffuseColor.a + rim * ${f1(edge)} + max(max(reflectedLight.directSpecular.r, reflectedLight.indirectSpecular.r) * .8, 0.), 0., 1.);` }),
  /* wood: rings stretched along one axis ('x', 'y' or 'z'), boards = width of each plank (0 = one piece), gloss = varnish */
  wood: ({ color = 0x7a4a26, dark = 0x3a200f, along = 'x', boards = 0, gloss = .3, rough = .55, s = 1 } = {}) => { const a = { x: 'q.xyz', y: 'q.yxz', z: 'q.zyx' }[along]; return dress(Phy({ color: 0xffffff, roughness: rough, metalness: 0, clearcoat: gloss, clearcoatRoughness: .25 }), {
    head: `float gWoodGap; vec3 woodAt(vec3 q){ q = ${a}; float b = ${boards ? `floor(q.z / ${f1(boards)})` : '0.'}; gWoodGap = ${boards ? `smoothstep(.485, .5, abs(fract(q.z / ${f1(boards)}) - .5))` : '0.'}; q += vec3(b * 7.31 + hash1(vec3(b, 3., 1.)) * 9., b * 3.7, b * 1.9); q *= ${f1(1 / s)}; float w = fbm(q * vec3(.35, 1.6, 1.6)), ring = fract((length(q.yz * vec2(1., .8) + .5 * w) * 2.6 + w * 2.2)), line = smoothstep(.0, .55, ring) * smoothstep(1., .72, ring), pore = noise(q * vec3(3., 90., 90.)) * noise(q * vec3(9., 160., 160.)); return vec3(line, pore, hash1(vec3(b, 5., 2.))); } vec3 gWood;`,
    color: `gWood = woodAt(vP); diffuseColor.rgb = mix(${rgb(dark)}, ${rgb(color)}, clamp(.25 + .75 * gWood.x, 0., 1.)) * (.80 + .35 * gWood.z) * (1. - .55 * smoothstep(.25, .6, gWood.y)) * mix(1., .18, gWoodGap);`, rough: 'roughnessFactor += .25 * gWood.y - .10 * gWood.x + .3 * gWoodGap;', normal: `normal = bump(normal, ${f1(s)} * (.0010 * gWood.x - .0022 * smoothstep(.2, .6, gWood.y)) - ${f1(boards ? .012 * Math.min(1, boards) : 0)} * gWoodGap);` }); },
  /* cloth: weave = thread size in meters. sheen catches light at the edge like velvet or canvas */
  cloth: ({ color = 0x9c3b2e, weave = .004, rough = .9, sheen = .5, folds = 0, s = 1 } = {}) => dress(Phy({ color, roughness: rough, metalness: 0, sheen, sheenRoughness: .5, sheenColor: new THREE.Color(color).lerp(new THREE.Color(0xffffff), .4), side: THREE.DoubleSide }), {
    color: `{ vec3 w = vP / ${f1(weave)}; float px = length(fwidth(w)), k = 1. / (1. + px * px * .5), t = sin(w.x * 3.14 + w.z * 1.2) * sin(w.y * 3.14 + w.z * 1.9); gRough = t * k; diffuseColor.rgb *= (.90 + .16 * gRough) * (.86 + .28 * fbm(vP * ${f1(3 / s)})); }`, normal: `normal = bump(normal, ${f1(weave * .22)} * gRough + ${f1(folds * .03 * s)} * fbm(vP * ${f1(2.2 / s)}));` }),
  leather: ({ color = 0x5a3320, rough = .5, s = 1 } = {}) => dress(Std({ color, roughness: rough, metalness: 0 }), { head: 'float cells(vec3 p){ vec3 i = floor(p), f = fract(p); float a = 9., b = 9.; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) { vec3 g = vec3(x, y, z), h = vec3(hash1(i + g), hash1(i + g + 7.), hash1(i + g + 13.)); float d = length(g + h - f); if (d < a) { b = a; a = d; } else if (d < b) b = d; } return b - a; }',
    color: `gRough = smoothstep(.02, .22, cells(vP * ${f1(34 / s)})); diffuseColor.rgb *= (.62 + .38 * gRough) * (.8 + .4 * fbm(vP * ${f1(2.5 / s)}));`, rough: 'roughnessFactor += .2 * (1. - gRough);', normal: `normal = bump(normal, ${f1(.0035 * s)} * gRough);` }),
  /* paper, card, plaster, matte walls */
  matte: ({ color = 0xe8e2d4, rough = .92, spots = .12, grain = 1, s = 1 } = {}) => dress(Std({ color, roughness: rough, metalness: 0 }), { color: `diffuseColor.rgb *= ${f1(1 - spots / 2)} + ${f1(spots)} * fbm(vP * ${f1(2.4 / s)});`, normal: `normal = bump(normal, ${f1(.0012 * grain * s)} * fbm(vP * ${f1(40 / s)}));` }),
  stone: ({ color = 0x7b766d, dark = 0x3d3b38, blocks = null, rough = .88, s = 1, cover = 0, coverTint = 0xcad6e4 } = {}) => dress(Std({ color: 0xffffff, roughness: rough, metalness: 0 }), { // blocks = [width, height] cuts it into masonry
    head: `float joint(out float id){ ${blocks ? `vec3 q = vP; float a = abs(vWN.x) > .6 ? q.z : q.x; if (abs(vWN.y) > .75) { a = q.x; q.y = q.z; } float row = floor(q.y / ${f1(blocks[1])}); vec2 c = vec2(a / ${f1(blocks[0])} + .5 * mod(row, 2.), q.y / ${f1(blocks[1])}); id = hash1(vec3(floor(c), 4.)); vec2 e = abs(fract(c) - .5) * vec2(${f1(blocks[0])}, ${f1(blocks[1])}) * 2.; return max(smoothstep(${f1(blocks[0] - .05 * s)}, ${f1(blocks[0] - .012 * s)}, e.x), smoothstep(${f1(blocks[1] - .05 * s)}, ${f1(blocks[1] - .012 * s)}, e.y));` : 'id = .5; return 0.;'} } float gJoint;`,
    color: `{ float id; gJoint = joint(id); float n = fbm(vP * ${f1(1.6 / s)}), g = noise(vP * ${f1(26 / s)}); diffuseColor.rgb = mix(${rgb(dark)}, ${rgb(color)}, clamp(n * 1.5 - .2, 0., 1.)) * (.74 + .4 * g) * (.74 + .5 * id) * mix(1., .35, gJoint); ${FROST(cover, coverTint)} }`,
    rough: 'roughnessFactor = mix(roughnessFactor, .5, uWet * .6);', normal: `normal = bump(normal, ${f1(s)} * (.020 * fbm(vP * ${f1(4 / s)}) + .004 * noise(vP * ${f1(30 / s)})) - ${f1(.03 * s)} * gJoint);` }),
  leaf: ({ color = 0x3f6b2a, back = 0x7d9a52, s = 1 } = {}) => dress(Std({ color, roughness: .6, metalness: 0, side: THREE.DoubleSide }), { color: `diffuseColor.rgb *= (.65 + .6 * vId) * (.8 + .4 * fbm(vP * ${f1(6 / s)})); if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, ${rgb(back)}, .5);`, out: 'outgoingLight += diffuseColor.rgb * reflectedLight.directDiffuse * .35;' }),
  /* a lamp, a screen, a flame: gives off light far above white, which is what makes it read as light and not as paint. Pair it with a lamp in the subject's lamps list */
  light: ({ color = 0xffc988, power = 30, off = 0xe9e4d8 } = {}) => dress(Std({ color: off, roughness: .3, metalness: 0 }), { glow: `totalEmissiveRadiance += uGlow * ${rgb(color)} * ${f1(power)};` }),
  /* a drawing on a panel: paint(ctx, w, h) draws on a canvas. lit > 0 makes it a screen */
  picture: ({ draw, w = 512, h = 512, rough = .6, lit = 0, coat = 0, transparent = false }) => { const t = new THREE.CanvasTexture(null); t.userData.draw = { draw, w, h }; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return dress(Phy({ color: 0xffffff, roughness: rough, metalness: 0, clearcoat: coat, clearcoatRoughness: .08, transparent, depthWrite: !transparent, polygonOffset: true, polygonOffsetFactor: -2 }), { pictures: [t], uniforms: { uPic: { value: t } }, head: 'uniform sampler2D uPic; vec4 gPic;', color: `gPic = texture2D(uPic, vUvW); gPic.rgb = pow(gPic.rgb, vec3(2.2)); diffuseColor.rgb = gPic.rgb${lit ? ' * .06' : ''}; ${transparent ? 'diffuseColor.a = gPic.a;' : ''}`, glow: lit ? `totalEmissiveRadiance += uGlow * gPic.rgb * ${f1(lit)};` : '' }); },

  /* ---- grounds ---- */
  sand: ({ color = 0xc9a878, ripple = 1, s = 1 } = {}) => dress(Std({ color, roughness: .95, metalness: 0 }), { under: true, color: `diffuseColor.rgb *= .84 + .26 * fbm(vP * vec3(.6, 1., .6)) + .10 * (noise(vP * 60.) - .5);`, normal: `normal = bump(normal, ${f1(s)} * (${f1(.018 * ripple)} * sin((vP.x * .4 + vP.z) * 14. + 5. * fbm(vP * .7)) * smoothstep(.3, .6, fbm(vP * .25)) + .012 * fbm(vP * 5.) + .002 * noise(vP * 70.)));` }),
  snow: ({ color = 0xdfe8f2, s = 1 } = {}) => dress(Std({ color, roughness: .9, metalness: 0 }), { under: true, color: 'gCover = 1.; diffuseColor.rgb *= .90 + .16 * fbm(vP * vec3(.9, 1., .5));', normal: `normal = bump(normal, ${f1(s)} * (.05 * fbm(vP * 2.6) + .010 * noise(vP * 19.)));`, out: '{ float s = hash1(floor(vP * 90.)), d = length(cameraPosition - vWPos); outgoingLight += diffuseColor.rgb * reflectedLight.directDiffuse * step(.9965, s) * smoothstep(16., 3., d) * 5.; }' }),
  grass: ({ color = 0x4d6b2a, dry = 0x9a8a4a, s = 1 } = {}) => dress(Std({ color: 0xffffff, roughness: .95, metalness: 0 }), { under: true, color: `{ float n = fbm(vP * .35), f = noise(vP * vec3(34., 5., 34.)) * .6 + .4 * noise(vP * vec3(90., 9., 90.)); diffuseColor.rgb = mix(${rgb(color)}, ${rgb(dry)}, .8 * smoothstep(.36, .82, n + .3 * (f - .5))) * (.45 + .9 * f); }`, normal: `normal = bump(normal, ${f1(s)} * (.05 * noise(vP * vec3(30., 4., 30.)) + .06 * fbm(vP * 2.)));` }),
  /* asphalt, stone floor, dark table: gets wet, and then shows the planar mirror in its puddles. puddles 0..1, 1 = a sheet of water; dryShine keeps a little mirror on a polished floor */
  floor: ({ color = 0x2a2c2f, rough = .85, puddles = .6, dryShine = 0, grain = 1, s = 1, base = null } = {}) => mirrored(base || Std({ color, roughness: rough, metalness: 0 }), { puddles, dryShine, color: base ? '' : `diffuseColor.rgb *= .7 + .5 * noise(vP * ${f1(38 / s)}) + .25 * (fbm(vP * ${f1(.9 / s)}) - .5);`, normal: base ? '' : `normal = bump(normal, ${f1(.006 * grain * s)} * noise(vP * ${f1(38 / s)}) * (1. - gPool));` }),
  water: ({ deep = 0x03100f, tint = 0x0f3a3c, waves = 1, s = 1 } = {}) => dress(Std({ color: 0x0a1416, roughness: .9, metalness: 0 }), { lamps: 1, head: 'uniform sampler2D uMirrorTex; uniform mat4 uMirrorMat;',
    out: `{ vec3 v = normalize(cameraPosition - vWPos); float dist = length(cameraPosition - vWPos), near = 1. / (1. + dist * .07); vec2 p = vP.xz * ${f1(1 / s)};
      vec2 w = .55 * (vec2(noise(vec3(p * .8, uTime * .35)), noise(vec3(p * .8 + 31., uTime * .35))) - .5) + .40 * (vec2(noise(vec3(p * vec2(3.1, 2.2), uTime * .8)), noise(vec3(p * vec2(3.1, 2.2) + 17., uTime * .8))) - .5) + .22 * near * (vec2(noise(vec3(p * 9., uTime * 1.6)), noise(vec3(p * 9. + 5., uTime * 1.6))) - .5); w *= ${f1(waves)} * mix(1.15, .45, smoothstep(.35, .62, fbm(vec3(p * .035, 2.))));
      vec4 q = uMirrorMat * vec4(vWPos, 1.); vec2 uv = q.xy / q.w; vec3 r = vec3(0.); float sum = 0.; for (int i = -2; i <= 2; i++) { float f = float(i) * .5, k = 1. - .55 * abs(f); vec2 o = vec2(w.x * .045, w.y * .15 + f * .020) * (.28 + .72 * near); r += k * min(textureLod(uMirrorTex, clamp(uv + o, .002, .998), .8 + 1.2 * (1. - near)).rgb, vec3(16.)); sum += k; }
      float F = .02 + .98 * pow(1. - clamp(v.y + .35 * w.y, 0., 1.), 5.); vec3 body = ${rgb(deep)} + uAmb * ${rgb(tint)}; vec3 mirrorPart = mix(uAmb * .6, r / sum, uMirror); outgoingLight = mix(body, mirrorPart, clamp(F * .92 + .06, 0., 1.)) + reflectedLight.directSpecular * .5; }` }),
};
/* lays the picture seen from below the floor on any material. puddles come with uWet; dryShine is always there once the mirror is on */
export function mirrored(mat, { puddles = .6, dryShine = 0, color = '', normal = '' } = {}) {
  const h = mat.userData.hooks || {}; return dress(mat, { ...h, under: true, head: `${h.head || ''}\nuniform sampler2D uMirrorTex; uniform mat4 uMirrorMat; float gPool;`,
    color: `${h.color || ''} ${color} gPool = uWet * smoothstep(${f1(.85 - .6 * puddles)}, ${f1(.95 - .5 * puddles)}, fbm(vP * vec3(.55, 1., .45) + 3.)); diffuseColor.rgb *= 1. - .55 * uWet * (1. - .3 * gPool);`,
    rough: `${h.rough || ''} roughnessFactor = mix(mix(roughnessFactor, roughnessFactor * .55, uWet), .05, gPool);`, normal: `${h.normal || ''} ${normal} normal = normalize(mix(normal, (viewMatrix * vec4(0., 1., 0., 0.)).xyz, gPool * .95));`,
    out: `${h.out || ''} if (uMirror > .001 && vWN.y > .8) { vec3 v = normalize(cameraPosition - vWPos); float F = .03 + .97 * pow(1. - clamp(v.y, 0., 1.), 4.), rough1 = 1. - gPool; vec4 q = uMirrorMat * vec4(vWPos, 1.); vec2 uv = q.xy / q.w, j = (vec2(noise(vP * 23.), noise(vP * 23. + 9.)) - .5) * mix(.002, .016, rough1); vec3 r = vec3(0.); float sum = 0.;
        for (int i = -3; i <= 3; i++) { float f = float(i) / 3., k = 1. - .7 * abs(f); r += k * min(textureLod(uMirrorTex, clamp(uv + j + vec2(0., f * mix(.004, .045, rough1)), .002, .998), mix(.5, 3.2, rough1)).rgb, vec3(16.)); sum += k; }
        float k = uMirror * clamp(max(gPool * (.25 + F), uWet * .30 * F + ${f1(dryShine)} * (.12 + F)), 0., 1.); outgoingLight = mix(outgoingLight, r / sum, k); }` });
}
