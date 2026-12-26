import { THREE, Build, mat, lite, LU, CFG, V, C, clamp, lerp, sm, rng, skyDome, getTex, Puffs, treeField, tufts, noise1 } from './engine.js';
import { Actor } from './actor.js';
export const PRE = {
  sea: { sun: '#fff3d8', sp: 3.75, dir: [-.50, .56, .66], sky: '#a7c4de', gnd: '#4a6672', fill: 1.15, fog: '#9db9c9', fd: .0034, expo: .83, sat: 1.30, blo: .4, warm: [1.05, 1.0, .94], cool: [.92, .98, 1.1], env: { s: '#4f8cc4', ks: .85, h: '#fff6e2', kh: 1.35, g: '#4a7688', kg: .8 } },
  dusk: { sun: '#ffb870', sp: 3.9, dir: [-.62, .34, .70], sky: '#a69fd0', gnd: '#66587a', fill: 1.15, fog: '#e8a27c', fd: .0044, expo: .90, sat: 1.18, blo: .5, warm: [1.07, 1.0, .92], cool: [.93, .95, 1.14], env: { s: '#4a6cc8', ks: 1.0, h: '#ffe2b4', kh: 1.75, g: '#4c5fa0', kg: .85 } },
  deep: { sun: '#d2f6ff', sp: 3.6, dir: [-.42, .78, .46], sky: '#6cc3dc', gnd: '#1f6078', fill: 1.35, fog: '#12617e', fd: .0135, expo: 1.12, sat: 1.2, blo: .6, warm: [1.0, 1.02, 1.0], cool: [.88, .98, 1.12], vig: .5, env: { s: '#d6f8ff', ks: 1.3, h: '#6fd0ea', kh: 1.0, g: '#1b6480', kg: .9 } },
  hull: { sun: '#fff0d4', sp: 1.25, dir: [.35, .8, .62], sky: '#a9b2b6', gnd: '#4d4238', fill: .85, fog: '#20262a', fd: .006, expo: 1.0, sat: 1.12, blo: .5, warm: [1.05, 1.0, .92], cool: [.94, .98, 1.1], pt: 2, env: { s: '#56687a', ks: .42, h: '#fff2d8', kh: .95, g: '#5a4028', kg: .5, b: 2.0 } },
  day: { sun: '#ffe3b4', sp: 3.4, dir: [.62, .72, .55], sky: '#a9c8ea', gnd: '#8f7a4c', fill: 1.25, fog: '#b9c8cf', fd: .0062, expo: .88, sat: 1.2, blo: .3, warm: [1.05, 1.0, .93], cool: [.93, .98, 1.1] },
  gold: { sun: '#ffc07a', sp: 3.7, dir: [-.36, .52, .74], sky: '#b0a4c4', gnd: '#8f6444', fill: 1.2, fog: '#e0a878', fd: .0085, expo: .95, sat: 1.12, blo: .4, warm: [1.06, 1.0, .9], cool: [.98, .94, 1.1] },
  dawn: { sun: '#ffd3a0', sp: 2.9, dir: [.55, .42, .45], sky: '#a7b6d4', gnd: '#7d7262', fill: 1.2, fog: '#dfbda4', fd: .0062, expo: .95, sat: 1.24, blo: .4, warm: [1.06, 1.0, .94], cool: [.93, .97, 1.1] },
  night: { sun: '#8fb4ee', sp: 1.7, dir: [-.5, .72, .3], sky: '#3a4f7e', gnd: '#1e1c26', fill: 1.15, fog: '#1c2a48', fd: .016, expo: 1.15, sat: 1.15, blo: .8, warm: [1.08, 1.0, .9], cool: [.9, .97, 1.14] },
  room: { sun: '#fff0d8', sp: 1.35, dir: [.45, .8, .6], sky: '#b4b0b4', gnd: '#5c4a44', fill: .95, fog: '#3a2a24', fd: .004, expo: .86, sat: 1.12, blo: .45, warm: [1.03, 1.0, .95], cool: [.98, .96, 1.06] },
};
export class Set3 {
  constructor(name, pre, o = {}) {
    this.name = name; this.P = { ...PRE[pre], ...o }; CFG.pt = this.P.pt ?? 0; this.pt = []; const P = this.P, s = this.scene = new THREE.Scene(); s.fog = new THREE.FogExp2(P.fog, P.fd); s.background = C(P.fog);
    const sun = this.sun = new THREE.DirectionalLight(P.sun, P.sp); this.dir = V(...P.dir).normalize(); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); const c = sun.shadow.camera; const R = this.R = o.R ?? 13; c.left = -R; c.right = R; c.top = R; c.bottom = -R; c.near = 1; c.far = 90; sun.shadow.bias = -.0016; sun.shadow.normalBias = .16; sun.shadow.radius = 3.5; s.add(sun, sun.target); 
    this.actors = []; this.props = []; this.build(); }
  build() { }
  actor(spec, o) { const a = new Actor(spec, o); this.actors.push(a); this.scene.add(a.root); return a; }
  prop(o) { this.props.push(o); this.scene.add(o); return o; }   // hidden unless a shot shows it
  add(...o) { this.scene.add(...o); return o[0]; }
  reset() { for (const a of this.actors) { a.root.visible = false; } for (const p of this.props) p.visible = false; }
  focus(x, y, z) { this.sun.target.position.set(x, y, z); this.sun.position.set(x, y, z).addScaledVector(this.dir, 42); }
  lights(t) { // push this set's lights into the shared uniforms
    const P = this.P, k = 1 / Math.PI, v = (u, c, m) => { const q = C(c); u.value.set(q.r * m, q.g * m, q.b * m); }; LU.sunD.value.copy(this.dir); v(LU.sunC, P.sun, P.sp * k * (this.sunK ?? 1)); v(LU.skyC, P.sky, P.fill * k * 1.45); v(LU.gndC, P.gnd, P.fill * k * 1.35); v(LU.fogC, P.fog, 1); LU.fogD.value = P.fd; { const E = P.env ?? {}; v(LU.envS, E.s ?? P.sky, E.ks ?? .55); v(LU.envH, E.h ?? P.fog, E.kh ?? .95); v(LU.envG, E.g ?? P.gnd, E.kg ?? .35); LU.envB.value = E.b ?? 0; } LU.uT.value = t; if (this.sky) { const u = this.sky.userData.u; u.uT.value = t; u.sunD.value.copy(this.dir); }
    for (let i = 0; i < 4; i++) { const p = this.pt[i]; if (p) { LU.ptP.value[i].set(p.x, p.y, p.z, p.k ?? .35); v({ value: LU.ptC.value[i] }, p.c, p.i); } else LU.ptC.value[i].set(0, 0, 0); }
    LU.shM.value = this.sun.shadow.map?.depthTexture ?? null; LU.shX.value = this.sun.shadow.matrix; }
  commit(cam, t, hpx) { for (const a of this.actors) a.update(cam, t, this.dir, hpx); }
}
export function ground(size, seg, hfn, cfn, map = 'grass', rep = 6) {
  const g = new THREE.PlaneGeometry(size, size, seg, seg); g.rotateX(-Math.PI / 2); const P = g.attributes.position, U = g.attributes.uv, K = new Float32Array(P.count * 3);
  for (let i = 0; i < P.count; i++) { // denser in the middle
    let x = P.getX(i) / (size / 2), z = P.getZ(i) / (size / 2); x = Math.sign(x) * Math.pow(Math.abs(x), 1.9) * size / 2; z = Math.sign(z) * Math.pow(Math.abs(z), 1.9) * size / 2; P.setXYZ(i, x, hfn(x, z), z); U.setXY(i, x / rep, z / rep); const c = C(cfn(x, z)); K.set([c.r, c.g, c.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(K, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat({ map, vc: true, kind: 'lam' })); m.receiveShadow = true; m.frustumCulled = false; return m;
}
export function road(pts, w, hfn, map = 'dirt', col = '#ffffff') { // soft edged strip
  const c = new THREE.CatmullRomCurve3(pts.map(p => V(p[0], 0, p[1]))), N = 90, pos = [], uv = [], cl = [], ix = []; let L = 0, pv = null; const q = [-1, -.72, .72, 1];
  for (let i = 0; i <= N; i++) { const p = c.getPointAt(i / N), d = c.getTangentAt(i / N), nx = -d.z, nz = d.x; if (pv) L += p.distanceTo(pv); pv = p.clone(); q.forEach((k, j) => { const x = p.x + nx * k * w / 2, z = p.z + nz * k * w / 2; pos.push(x, hfn(x, z) + .035, z); uv.push(k * w / 2 / 4, L / 4); const cc = C(col); cl.push(cc.r, cc.g, cc.b, j === 0 || j === 3 ? 0 : 1); if (i < N && j < 3) { const a = i * 4 + j; ix.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); } }); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 4)); g.setIndex(ix); g.computeVertexNormals(); const nn = g.attributes.normal; for (let i = 0; i < nn.count; i++) if (nn.getY(i) < 0) nn.setXYZ(i, -nn.getX(i), -nn.getY(i), -nn.getZ(i));
  const m = lite({ map, vc4: 1, transparent: true, side: THREE.DoubleSide, oneN: 1, po: -1, dw: false }); const x = new THREE.Mesh(g, m); x.receiveShadow = true; x.frustumCulled = false; return x;
}
// pose helpers -------------------------------------------------
export const walk = (ph, up = 18, st = 0) => { const s = Math.sin(ph), c = Math.cos(ph); return { fl: [-22 + c * st, -Math.max(0, s) * up, -Math.max(0, s) * .25], fr: [22 - c * st, -Math.max(0, -s) * up, Math.max(0, -s) * .25], bob: -Math.abs(s) * 5, lean: s * .06 }; };
export const runP = (ph, d = 1) => { const s = Math.sin(ph), c = Math.cos(ph); return { fl: [-4 + c * 46 * d, -Math.max(0, s) * 34, -d * Math.max(0, s) * .7], fr: [4 - c * 46 * d, -Math.max(0, -s) * 34, -d * Math.max(0, -s) * .7], bob: -Math.abs(s) * 10, lean: .35 * d, L: [-40 - c * 44 * d, -140 + s * 14], R: [40 + c * 44 * d, -140 - s * 14] }; };
export const gest = (t, a, d) => { const u = (t - a) / d; if (u < 0) return 0; if (u < .18) return -.2 * Math.sin(u / .18 * Math.PI); if (u < .72) { const k = (u - .18) / .54; return (1 - Math.pow(1 - k, 3)) * 1.08; } if (u < 1) { const k = (u - .72) / .28; return 1.08 - .08 * (1 - Math.pow(1 - k, 2)); } return 1; };
export const L2 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
export const DL = [-66, -90], DR = [66, -90]; // relaxed hands
export { THREE, V, C, clamp, lerp, sm };
