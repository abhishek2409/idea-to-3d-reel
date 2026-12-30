/* ------------------------------------------------------------------
   CROWD: one shape, drawn hundreds or thousands of times in a single call. Houses, trees, reeds, stars on strings, books, coins.
   C.kind('tree', geometry, material, options), then C.put('tree', x, y, z, size, turn). Give a repeat length and the pattern goes on for ever
   while the world slides past; that is how a train, a car or a boat gets an endless journey.
   ------------------------------------------------------------------ */
import * as THREE from 'three';
export class Crowd {
  constructor(repeat = 0, copies = 5, ahead = 2) { this.kinds = {}; this.o = new THREE.Object3D(); this.repeat = repeat; this.copies = repeat ? copies : 1; this.from = repeat ? -(copies - ahead) * repeat : 0; }
  /* cast: throws a shadow. mirror: shows in the mirror. how: 'rise' (comes up from below), 'grow' (swells in place), 'still' (always there) */
  kind(name, geo, mat, { cast = true, mirror = true, how = 'rise', flex = null } = {}) { this.kinds[name] = { geo, mat, cast, mirror, how, flex, m: [], c: [] }; return this; }
  /* size and turn take a number or a list of three: size [x, y, z], turn [rx, ry, rz]. color multiplies the material's own */
  put(name, x, y, z, size = 1, turn = 0, color = null) {
    const o = this.o, k = this.kinds[name]; if (!k) throw Error(`crowd: no kind called ${name}`); o.position.set(x, y, z); Array.isArray(turn) ? o.rotation.set(turn[0], turn[1], turn[2], 'YXZ') : o.rotation.set(0, turn, 0, 'YXZ'); Array.isArray(size) ? o.scale.set(...size) : o.scale.setScalar(size); o.updateMatrix();
    for (let i = 0; i < this.copies; i++) { const m = o.matrix.clone(); m.elements[14] += this.from + i * this.repeat; k.m.push(m); k.c.push(color); } return this;
  }
  finish(group, wearIt) {
    let copies = 0;
    for (const [name, k] of Object.entries(this.kinds)) { if (!k.m.length) continue; const mat = wearIt(k.mat.clone ? Object.assign(k.mat.clone(), { userData: { hooks: k.mat.userData.hooks } }) : k.mat, { crowd: k.how === 'still' ? 0 : k.how === 'grow' ? 2 : 1, flex: k.flex }), mesh = new THREE.InstancedMesh(k.geo, mat, k.m.length); mesh.name = name; k.m.forEach((m, i) => mesh.setMatrixAt(i, m)); copies += k.m.length;
      if (k.c.some(Boolean)) k.c.forEach((c, i) => mesh.setColorAt(i, c ? new THREE.Color(c) : new THREE.Color(1, 1, 1))); mesh.castShadow = k.cast; mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.userData.noMirror = !k.mirror; group.add(mesh); }
    return copies;
  }
}
