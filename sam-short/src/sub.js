// Willie D: reflective metal, the destroyer, the battleship, and the four sets of the film
import { Set3 } from './base.js';
import { THREE, Build, mat, lite, LU, V, C, clamp, lerp, sm, rng, skyDome, Puffs, decal, canvas, tex, getTex, noise1 } from './engine.js';
import { SPECS, FACE } from './actor.js';
import { roomShell, poster, glow } from './sets.js';
const PI = Math.PI;
export const HG = '#8ea5b8', HD = '#39424a', RED = '#7d3b30', BR = '#e0ac48', CO = '#cf7f4c', ST = '#c3ccd1', DK = '#2a2f33';
export const steel = (o = {}) => lite({ vc: true, map: 'hull', met: .72, wob: .03, rgh: .2, spec: 1.4, shin: 80, ...o });
export const chrome = (o = {}) => lite({ vc: true, map: 'brush', met: .92, wob: .03, spec: 1.7, shin: 150, ...o });
export const enamel = (o = {}) => lite({ vc: true, map: 'brush', met: .34, wob: .02, spec: 1.6, shin: 130, ...o });
const dull = (o = {}) => mat({ vc: true, map: 'grunge', rough: .6, ...o });

// ---- cast: US Navy, 1943
const J = { style: 'jacket', boot: '#1f1b1b', hand: FACE };
Object.assign(SPECS, {
  capt: { ...J, coat: '#2a3a54', coat2: '#202e44', trim: '#d9b45c', hat: 'peaked', hatC: '#f4efe2', band: '#23262f', hatUp: 13, legs: '#2a3a54', style: 'coat', collar: '#e8e4da', tie: '#8f2f2c' },
  ens: { ...J, coat: '#32425e', coat2: '#28344a', trim: '#d9b45c', hat: 'peaked', hatC: '#f4efe2', band: '#23262f', hatUp: 12, legs: '#32425e', style: 'coat', collar: '#e8e4da', tie: '#4a5a72' },
  sail: { ...J, coat: '#1e2836', coat2: '#161e2a', trim: '#e8e4da', hat: 'garrison', hatC: '#1e2836', legs: '#1e2836', style: 'stripes' },
  sail2: { ...J, coat: '#22304a', coat2: '#1a2438', trim: '#e8e4da', hat: 'hair', hatC: '#5a3f28', legs: '#22304a', style: 'stripes' },
  sail3: { ...J, coat: '#e8e2d2', coat2: '#d4ccba', trim: '#2a3a52', hat: 'garrison', hatC: '#e8e2d2', legs: '#e8e2d2', style: 'stripes' },
  sail4: { ...J, coat: '#2a3a52', coat2: '#202c40', trim: '#e8e4da', hat: 'flat', hatC: '#2a3a52', legs: '#2a3a52', mus: 'big' },
  mp: { ...J, coat: '#4a5544', coat2: '#3a4436', trim: '#c9c2b0', hat: 'peaked', hatC: '#4a5544', band: '#2a3026', hatUp: 11, legs: '#3a4436', style: 'coat', mus: 'curl' },
  fdr: { ...J, coat: '#3a3a42', coat2: '#2e2e36', trim: '#8a8a92', hat: 'hair', hatC: '#4a4038', legs: '#3a3a42', style: 'jacket', glasses: true, tie: '#4a5a72', shirt: '#e8e6de', collar: '#e8e6de', mus: 'white' },
});

// ---- loft: superellipse cross-sections along z
export function loft(N, fn, m = 28) {
  const P = [], I = []; for (let i = 0; i <= N; i++) { const s = fn(i / N); for (let j = 0; j < m; j++) { const a = j / m * PI * 2, c = Math.cos(a), q = Math.sin(a), e = s.p ?? 1; P.push(s.x + s.w * Math.sign(c) * Math.abs(c) ** e, s.y + s.h * Math.sign(q) * Math.abs(q) ** e, s.z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const paint = (b, fn) => { for (const g of b.g) { const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color; for (let i = 0; i < P.count; i++) { const c = fn(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); if (c) K.setXYZ(i, c.r, c.g, c.b); } } return b; };

// ---- Fletcher-class destroyer, ~60 units, bow at +z, waterline y=0, deck y=2.05
export function destroyer() {
  const root = new THREE.Group(), b = new Build();
  const hull = loft(46, u => {
    const z = 30 - u * 60, t = u;
    const w = t < .15 ? .18 + Math.pow(t / .15, .85) * 3.05 : t < .72 ? 3.2 : 3.2 - Math.pow((t - .72) / .28, 1.4) * 1.9;
    const deck = 2.05 + (t < .12 ? (0.12 - t) / .12 * 1.0 : 0);
    const keel = -1.55 + (t < .07 ? (0.07 - t) / .07 * 1.1 : 0) + (t > .94 ? (t - .94) / .06 * .8 : 0);
    return { x: 0, y: (deck + keel) / 2, z, w, h: (deck - keel) / 2, e: 1.5 + t * 1.2 };
  }, 22);
  { const P = hull.attributes.position, N = hull.attributes.normal, r2 = rng(4471);
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const d = .016 * (Math.sin(z * 2.1 + y * 3.7) * Math.sin(x * 4.3 + z * 1.3) + .6 * Math.sin(z * 6.7 - y * 2.2));
      P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d);
    }
    hull.computeVertexNormals(); }
  b.add(hull, '#78858f');
  paint(b, (x, y) => y < -1.05 ? C('#5e2b24') : y < -.62 ? C('#2f3a41') : null);
  b.box(5.9, .14, 56, '#39434b', { p: [0, 2.06, -1.5], uv: .5 });
  for (const s of [-1, 1]) b.box(.14, .55, 50, '#8d99a3', { p: [s * 3.0, 2.4, -2] });
  for (const s of [-1, 1]) {
    for (let z = -26; z <= 24; z += 2.4) b.cyl(.05, .055, 1.05, '#95a1ab', { p: [s * 2.98, 3.15, z], n: 6 });
    b.box(.07, .07, 49, '#95a1ab', { p: [s * 2.98, 3.65, -2] });
    b.box(.05, .05, 49, '#95a1ab', { p: [s * 2.98, 3.36, -2] });
  }
  b.box(5.4, .5, 12, '#7f8b95', { p: [0, 2.3, 21] });
  // bridge
  b.box(5.0, 1.7, 7, '#7f8b95', { p: [0, 3.0, 10], uv: .4 });
  b.box(4.3, 1.35, 4.6, '#88949e', { p: [0, 4.5, 11], uv: .4 });
  b.box(4.34, .5, 4.64, '#17222b', { p: [0, 4.75, 11] });
  b.box(2.6, 1.0, 2.4, '#7f8b95', { p: [0, 5.7, 11.4] });
  // funnels
  for (const z of [1.5, -5]) {
    b.cyl(.95, 1.1, 3.6, '#78848e', { p: [0, 3.9, z], r: [-.1, 0, 0], n: 16 });
    b.cyl(.9, .97, .5, '#20262b', { p: [0, 5.75, z - .18], r: [-.1, 0, 0], n: 16 });
  }
  // mast
  b.cyl(.07, .12, 7.5, '#7f8a93', { p: [0, 5.6, 13.4], n: 8 });
  b.box(3.4, .09, .09, '#7f8a93', { p: [0, 8.2, 13.4] });
  b.box(2.2, .07, .07, '#7f8a93', { p: [0, 7.0, 13.4] });
  // five 5-inch guns
  const gun = (z, y) => {
    b.cyl(.95, 1.05, .5, '#8d99a3', { p: [0, y + .25, z], n: 14 });
    b.rbox(1.8, 1.15, 2.4, .18, '#88949e', { p: [0, y + 1.0, z] });
    b.cyl(.12, .15, 3.6, '#2e3840', { p: [0, y + 1.1, z + 2.6], r: [PI / 2, 0, 0], n: 8 });
  };
  gun(21.5, 2.55); gun(15.5, 2.55); gun(-9.5, 2.05); gun(-17.5, 2.05); gun(-24, 2.05);
  // twin quintuple torpedo tube mounts, firing abeam
  for (const s of [-1, 1]) {
    b.cyl(.8, .9, .4, '#7f8a93', { p: [s * 2.4, 2.3, 3], n: 12 });
    for (let i = 0; i < 5; i++) {
      const row = i < 3 ? 0 : 1, k = i < 3 ? i - 1 : i - 3.5;
      b.cyl(.27, .27, 4.6, '#2e3840', { p: [s * 4.4, 2.75 + row * .6, 3 + k * .66], r: [0, 0, PI / 2], n: 10 });
    }
  }
  // lifelines along both sides (separate mesh: no shadow casting)
  const rb = new Build();
  for (const sgn of [-1, 1]) {
    for (let z = -28; z <= 28; z += 2.2) {
      const t = (30 - z) / 60, w = t < .15 ? .18 + Math.pow(t / .15, .85) * 3.05 : t < .72 ? 3.2 : 3.2 - Math.pow((t - .72) / .28, 1.4) * 1.9;
      rb.box(.06, 1.0, .06, '#8d99a3', { p: [sgn * (w + .06), 2.95, z] });
    }
    rb.box(.05, .05, 56, '#98a4ae', { p: [sgn * 3.26, 3.45, -1.5] });
    rb.box(.05, .05, 56, '#98a4ae', { p: [sgn * 3.26, 3.1, -1.5] });
  }
  const rmesh = rb.mesh(steel({ met: .5, rgh: .4 })); rmesh.castShadow = false; root.add(rmesh);
  // depth-charge racks at the stern
  for (const s of [-1, 1]) b.box(.7, .5, 4.5, '#7f8a93', { p: [s * 2.0, 2.35, -27] });
  root.add(b.mesh(steel()));
  for (const sg of [-1, 1]) {
    const d = decal(4.6, 1.7, (g, W, H) => { g.fillStyle = '#eaf0f3'; g.font = `700 ${H * .92}px Oswald`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('579', W / 2, H * .55); }, 256);
    d.position.set(sg * 3.19, 1.05, 15); d.rotation.y = sg * PI / 2; root.add(d);
  }
  root.userData.yOff = .45;
  return root;
}

// ---- Iowa-class battleship, ~140 units, three trainable triple turrets
export function battleship() {
  const root = new THREE.Group(), b = new Build(), turrets = [];
  const hull = loft(52, u => {
    const z = 70 - u * 140, t = u;
    const w = t < .14 ? .3 + Math.pow(t / .14, .8) * 6.7 : t < .74 ? 7.0 : 7.0 - Math.pow((t - .74) / .26, 1.3) * 2.6;
    const deck = 2.9 + (t < .16 ? (0.16 - t) / .16 * 2.0 : 0);
    const keel = -3.6 + (t < .06 ? (0.06 - t) / .06 * 2.4 : 0) + (t > .95 ? (t - .95) / .05 * 1.6 : 0);
    return { x: 0, y: (deck + keel) / 2, z, w, h: (deck - keel) / 2, e: 1.7 + t * .9 };
  }, 26);
  b.add(hull, '#7c8893');
  paint(b, (x, y) => y < -.05 ? C('#5e2b24') : null);
  b.box(13.2, .16, 132, '#3d4750', { p: [0, 2.95, -2], uv: .6 });
  // superstructure
  b.box(10.5, 2.4, 22, '#7c8893', { p: [0, 4.2, 12], uv: .5 });
  b.box(9, 2.2, 14, '#88949e', { p: [0, 6.5, 14], uv: .5 });
  b.box(7, 2.0, 8, '#7c8893', { p: [0, 8.6, 15], uv: .5 });
  b.box(5.4, .7, 8.05, '#17222b', { p: [0, 8.9, 15] });
  b.box(4.2, 3.0, 4.2, '#88949e', { p: [0, 11.2, 16], uv: .4 });
  b.cyl(.5, .6, 3.4, '#7f8a93', { p: [0, 14.4, 16], n: 8 });
  // funnels
  for (const z of [-1, -13]) {
    b.cyl(1.6, 1.9, 6.5, '#78848e', { p: [0, 6.2, z], r: [-.08, 0, 0], n: 18 });
    b.cyl(1.5, 1.6, .7, '#20262b', { p: [0, 9.5, z - .3], r: [-.08, 0, 0], n: 18 });
  }
  // AA tubs
  for (const s of [-1, 1]) for (const z of [26, 18, -2, -22, -30]) {
    b.cyl(.9, 1.0, .6, '#8d99a3', { p: [s * 5.8, 3.2, z], n: 12 });
    b.cyl(.1, .12, 1.6, '#2e3840', { p: [s * 5.8, 4.0, z], r: [0, s * .5, 0], n: 6 });
  }
  // catapults aft
  for (const s of [-1, 1]) b.box(.9, .3, 12, '#7f8a93', { p: [s * 3.4, 3.3, -38], r: [0, s * .3, 0] });
  // mast
  b.cyl(.1, .16, 8, '#7f8a93', { p: [0, 12, 19], n: 8 });
  b.box(5, .1, .1, '#7f8a93', { p: [0, 15.5, 19] });
  // triple 16-inch turrets (separate groups so they can train)
  const mkTurret = (z, rise, aft) => {
    if (rise > 0) b.cyl(3.1, 3.2, rise, '#78848e', { p: [0, 2.9 + rise / 2, z], n: 20 });
    const g = new THREE.Group(), t = new Build();
    t.cyl(3.0, 3.3, 1.7, '#78848e', { p: [0, .85, 0], n: 20 });
    t.rbox(7.0, 2.5, 6.2, .5, '#88949e', { p: [0, 2.6, 0] });
    for (const k of [-1.25, 0, 1.25]) t.cyl(.42, .5, 21, '#39434b', { p: [k, 3.0, aft ? -12.5 : 12.5], r: [PI / 2, 0, 0], n: 12 });
    g.add(t.mesh(steel())); g.position.set(0, 2.9 + rise, z); root.add(g); turrets.push(g);
  };
  mkTurret(46, 0, 0); mkTurret(33, 1.7, 0); mkTurret(-52, 1.7, 1);
  root.add(b.mesh(steel()));
  root.userData.turrets = turrets;
  return root;
}

// ---- Aichi D3A dive bomber ("Val"): low wing, fixed gear, hinomaru
export function valPlane() {
  const G = '#4a5a3e', root = new THREE.Group(), b = new Build();
  b.lathe([[0, -2.6], [.45, -2.4], [.6, -1.2], [.55, .5], [.36, 1.8], [.18, 2.5], [0, 2.7]], G, { r: [PI / 2, 0, 0], n: 14 });
  b.cyl(.62, .66, .7, '#2a2f26', { p: [0, 0, 2.45], r: [PI / 2, 0, 0], n: 16 });
  b.rbox(7.6, .14, 1.9, .05, G, { p: [0, -.45, .3] });
  b.rbox(2.4, .1, .8, .03, G, { p: [0, .1, -2.3] });
  b.ext([[-2.9, .15], [-1.8, .15], [-2.2, 1.15], [-2.8, 1.15]], .1, G, { r: [0, -PI / 2, 0], bev: .01 });
  // hinomaru
  for (const s of [-1, 1]) {
    b.sph(.55, '#c8302a', { p: [s * 2.3, -.36, .3], s: [1, .12, 1], n: 14 });
    b.sph(.4, '#c8302a', { p: [s * .56, .05, .2], s: [ .15, 1, 1], n: 12 });
  }
  // fixed gear with spats
  for (const s of [-1, 1]) {
    b.cyl(.06, .06, .7, '#3a4238', { p: [s * 1.3, -.75, .5], n: 6 });
    b.rbox(.3, .9, 1.5, .08, G, { p: [s * 1.3, -1.0, .5] });
    b.tor(.3, .1, DK, { p: [s * 1.3, -1.4, .5], r: [0, 0, PI / 2], n: 14 });
  }
  b.rbox(.66, .42, 1.5, .1, '#9fc4d4', { p: [0, .5, .5] });
  root.add(b.mesh(enamel({ met: .4 })));
  const pr = new THREE.Mesh(new THREE.CircleGeometry(1.0, 24), new THREE.MeshBasicMaterial({ color: '#cfd6d8', transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false }));
  pr.position.z = 2.95; root.add(pr); root.userData.prop = pr;
  return root;
}

// ---- Mk15 torpedo (from the U-1206 film)
export function torpedo() { const root = new THREE.Group(), b = new Build(), c = new Build(); b.lathe([[0, -3.4], [.12, -3.3], [.27, -2.4], [.27, 2.6], [.25, 2.9], [.16, 3.2], [0, 3.3]], '#aeb9bf', { r: [PI / 2, 0, 0], n: 30 }); c.lathe([[.272, 2.0], [.275, 2.6], [.25, 2.92], [.16, 3.22], [0, 3.33]], '#e2483a', { r: [PI / 2, 0, 0], n: 30 }); c.cyl(.035, .035, .3, BR, { p: [0, 0, 3.42], r: [PI / 2, 0, 0] }); for (const z of [-1.6, .4, 1.9]) c.tor(.275, .014, ST, { p: [0, 0, z], n: 30 }); for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(.03, .42, .6).translate(0, .3, -3).rotateZ(i * PI / 2), RED); const p = new Build(); for (let i = 0; i < 4; i++) p.add(new THREE.SphereGeometry(.16, 10, 8).scale(.6, 1, .1).rotateY(.6).translate(0, .16, 0).rotateZ(i * PI / 2), BR); const pm = p.mesh(chrome()); pm.position.z = -3.5; root.add(b.mesh(chrome({ met: .8 })), c.mesh(chrome()), pm); root.userData.p = pm; return root; }

// ---- life raft
export function raft() { const b = new Build(); b.tor(.95, .26, '#e0a53a', { r: [PI / 2, 0, 0], s: [1, 1.45, 1], n: 36, m: 14 }); b.cyl(.9, .9, .06, '#8a5a2a', { p: [0, -.1, 0], s: [1, 1, 1.45] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; b.tor(.268, .02, '#5a3a1e', { p: [Math.cos(a) * .95, 0, Math.sin(a) * .95 * 1.45], r: [0, -a, 0], n: 16 }); } return b.mesh(enamel({ met: .15, map: 'grunge', spec: .5 })); }

// ---- anchor with chain
export function anchor() {
  const root = new THREE.Group(), b = new Build();
  for (let i = 0; i < 4; i++) b.tor(.16, .05, ST, { p: [0, -i * .28, 0], r: [i % 2 ? PI / 2 : 0, 0, 0], n: 12, m: 6 });
  b.cyl(.12, .14, 1.1, '#4a555e', { p: [0, -1.6, 0], n: 10 });
  b.box(1.9, .16, .28, '#4a555e', { p: [0, -1.35, 0] });
  b.box(2.0, .16, .28, '#4a555e', { p: [0, -2.15, 0] });
  for (const s of [-1, 1]) b.ext([[0, 0], [.7, .25], [.85, .8], [.45, .6]], .15, '#4a555e', { p: [s * .9, -2.2, 0], r: [0, s > 0 ? 0 : PI, 0], bev: .03 });
  b.cyl(.26, .26, .1, '#4a555e', { p: [0, -1.0, 0], r: [PI / 2, 0, 0], n: 10 });
  root.add(b.mesh(steel({ met: .75 })));
  return root;
}

// ---- anchor chain (unit length, scale Y to span hawse -> anchor)
export function chain() {
  const b = new Build();
  for (let i = 0; i < 18; i++) b.tor(.055, .016, ST, { p: [0, -i / 17, 0], r: [i % 2 ? 0 : Math.PI / 2, 0, 0], n: 8, m: 5 });
  return b.mesh(chrome({ met: .8 }));
}

// ---- sea surface
const WV = [[.22, .11, 1.0, .5], [-.17, .31, 1.3, .3], [.62, -.4, 1.9, .15], [1.1, .9, 2.6, .07]];
export const waveY = (x, z, t, A = .5) => WV.reduce((s, [a, b, c, h]) => s + h * Math.sin(a * x + b * z + c * t), 0) * A;
export function ocean(cols) {
  const S = 4600, n = 170, g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i) / (S / 2), z = P.getZ(i) / (S / 2); P.setXYZ(i, Math.sign(x) * Math.abs(x) ** 2.7 * S / 2, 0, Math.sign(z) * Math.abs(z) ** 2.7 * S / 2); }
  const W = WV.map(([a, b, c, h]) => `s+=${h.toFixed(3)}*sin(${a.toFixed(3)}*p.x+${b.toFixed(3)}*p.y+${c.toFixed(3)}*uT);`).join(''), D = WV.map(([a, b, c, h]) => `d+=vec2(${a.toFixed(3)},${b.toFixed(3)})*${h.toFixed(3)}*cos(${a.toFixed(3)}*p.x+${b.toFixed(3)}*p.y+${c.toFixed(3)}*uT);`).join('');
  const U = { ...LU, map: { value: getTex('water') }, uA: { value: .5 }, uS: { value: new THREE.Vector4(0, 0, 1, 0) }, uF: { value: 1 }, dp: { value: C(cols.deep) }, sh: { value: C(cols.shal) }, uW: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `uniform float uT,uA;varying vec3 w;varying float h;float wv(vec2 p){float s=0.;${W}return s;}void main(){w=(modelMatrix*vec4(position,1.)).xyz;h=wv(w.xz);w.y+=h*uA;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform float uT,uA,uF,uW,fogD;uniform vec3 sunD,sunC,fogC,envS,envH,dp,sh;uniform vec4 uS;uniform sampler2D map;varying vec3 w;varying float h;
    float tx(vec2 p){return texture2D(map,p).r;}
    void main(){vec2 p=w.xz;vec2 d=vec2(0.);${D}d*=uA;float ds=length(cameraPosition-w);float a=tx(p*.045+vec2(uT*.018,uT*.011)),b=tx(p.yx*.10-vec2(uT*.024,-uT*.015)),c2=tx(p*.31+vec2(-uT*.05,uT*.03));
    d+=(vec2(a,b)-.54)*.85+(vec2(c2,a)-.54)*.36*exp(-ds*.03);
    d+=vec2(sin(p.x*.63+uT*.55)+sin(p.y*.41-uT*.72),cos(p.y*.57+uT*.61)+sin(p.x*.37+uT*.44))*.0085;
    d+=vec2(sin(p.x*1.7-uT*1.3),cos(p.y*1.9+uT*1.1))*.0045*exp(-ds*.02);d*=mix(1.,.35,smoothstep(30.,220.,ds));vec3 N=normalize(vec3(-d.x,1.,-d.y)),E=normalize(cameraPosition-w),r=reflect(-E,N);r.y=abs(r.y);
    float fr=.03+.97*pow(1.-max(dot(N,E),0.),5.);vec3 sky=mix(envH*.95,envS*1.05,smoothstep(.02,.55,r.y));vec3 col=mix(dp*vec3(.92,.98,1.),sh,clamp(h*.5+.32+d.x*.26,0.,1.));col=mix(col,sky,clamp(fr*.7,0.,.58));
    float s=max(dot(r,sunD),0.);col+=sunC*(pow(s,340.)*1.9+pow(s,42.)*.18)*mix(1.,.25,smoothstep(60.,260.,ds));
    vec2 q=p-uS.xy;q=vec2(uS.z*q.x-uS.w*q.y,uS.w*q.x+uS.z*q.y);float kz=q.y/34.;float hw=2.05*pow(max(0.,1.-pow(abs(kz),2.6)),.8);float e=abs(q.x)-hw;float nz=tx(p*.17+uT*.03)*.6+tx(p*.43-uT*.05)*.55;
    float f=uF*(1.-smoothstep(0.,.85,e))*step(abs(kz),1.02);float wk=uF*uW*(1.-smoothstep(1.5,3.5+max(0.,-kz-.9)*10.,abs(q.x)))*smoothstep(-.6,-1.,kz)*exp(min(0.,kz+1.)*.5);
    f=max(f,wk);f=max(f,smoothstep(.50,.93,h)*.72);f*=smoothstep(.42,.72,nz+f*.35);f*=mix(1.,smoothstep(.15,.75,tx(p*.09+vec2(uT*.06,-uT*.04))+.15),.55);col=mix(col,vec3(.87,.93,.95)*(sunC*.34+.14),clamp(f,0.,.66));
    float z=ds*fogD;col=mix(fogC,col,exp(-z*z));
    float hz=smoothstep(90.,1800.,ds);vec3 hzc=mix(fogC*.58,sh*.52,.5)*(.88+sunC.r*.10);col=mix(col,hzc,hz*.60);
    gl_FragColor=vec4(col,1.);}` });
  const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.userData.u = U; return x;
}
function coast(S, z, col, seed, h, x0 = 0) { const r = rng(seed), b = new Build(), pts = [[-170, -2]]; let y = h * .5; for (let i = 0; i <= 40; i++) { y = clamp(y + (r() - .48) * h * .34, h * .25, h); pts.push([-160 + i * 8, y]); } pts.push([170, -2]); b.ext(pts, 3, col, { p: [x0, 0, z], bev: .1 }); S.add(b.mesh(mat({ vc: true, map: 'grunge', kind: 'lam' }), false)); }

// ---- instanced foliage (one geometry, many transforms = cheap detail)
function instanced(geo, material, spots, seed) {
  const r2 = rng(seed), m = new THREE.InstancedMesh(geo, material, spots.length), o = new THREE.Object3D();
  spots.forEach(([x, y, z, s = 1, ry = 0], i) => { o.position.set(x, y, z); o.rotation.set(0, ry + (r2() - .5) * .7, 0); o.scale.setScalar(s * (.85 + r2() * .3)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
  m.instanceMatrix.needsUpdate = true; m.castShadow = true; m.receiveShadow = true; return m;
}
export function palms(spots) {
  const b = new Build();
  b.cyl(.13, .24, 4.4, '#6d5c44', { p: [0, 2.2, 0], n: 7 });
  b.lathe([[.2, 0], [.34, .18], [.26, .34]], '#5c6b3c', { p: [0, 4.35, 0], n: 9 });
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * 6.283;
    b.ext([[0, 0], [1.75, .42], [2.35, .02], [.18, -.28]], .06, i % 2 ? '#4b7a3c' : '#3f6a34', { p: [0, 4.4, 0], r: [0, a, 0], bev: .01 });
  }
  const m = b.mesh(mat({ vc: true, map: 'grass', kind: 'lam' }));
  return instanced(m.geometry, m.material, spots, 91);
}
export function tufts(spots) {
  const b = new Build(), g = mat({ vc: true, map: 'grass', kind: 'lam' });
  for (let i = 0; i < 3; i++) b.ext([[-.28, 0], [0, .55], [.28, 0]], .02, i % 2 ? '#5b7a42' : '#4a6b38', { r: [0, i * 1.05, 0] });
  const m = b.mesh(g); return instanced(m.geometry, m.material, spots, 311);
}
const SKY_D = { top: '#24548f', mid: '#4d80ad', hor: '#9dbccd', cloud: '#f2f0e8', cshade: '#6d88a4', n: 20, seed: 11, cy: .5 };
const SKY_K = { top: '#2c3a78', mid: '#7d6098', hor: '#ffa866', cloud: '#ffe6c4', cshade: '#a5688a', n: 38, seed: 9, cy: .5 };

// ---- open sea: destroyer, battleship, torpedo, dive bomber, rafts
export class Sea extends Set3 {
  constructor(pre) { super('sea', pre, { R: 60 }); }
  build() {
    const g = this.P.sun === '#ffb870';
    this.add(skyDome(g ? SKY_K : SKY_D));
    this.sea = this.add(ocean(g ? { deep: '#0e2a45', shal: '#2f6276' } : { deep: '#0c3444', shal: '#3a7f86' }));
    this.des = this.prop(destroyer());
    this.iowa = this.prop(battleship());
    this.val = this.prop(valPlane());
    this.torp = this.prop(torpedo());
    this.anc = this.prop(anchor()); this.chain = this.prop(chain());
    this.rafts = [0, 1].map(() => this.prop(raft()));
    this.puff = new Puffs(500); this.drop = new Puffs(800, false, 'drop'); this.spark = new Puffs(32, true, 'spark');
    this.spark.mesh.renderOrder = 9;
    this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh);
    this.surv = Array.from({ length: 6 }, (_, i) => this.actor(['sail', 'sail2', 'sail3', 'sail4'][i % 4]));
  }
  desAt(x, y, z, ry, o = {}) {
    const s = this.des, u = this.sea.userData.u;
    s.visible = true; s.position.set(x, y + (s.userData.yOff ?? 0), z);
    s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ');
    u.uS.value.set(x, z, Math.cos(ry), Math.sin(ry));
    u.uF.value = o.foam ?? 1; u.uW.value = o.wake ?? 1;
    s.updateMatrixWorld(true); return s;
  }
  iowaAt(x, z, ry, o = {}) {
    const s = this.iowa; s.visible = true; s.position.set(x, o.y ?? 0, z);
    s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ'); s.updateMatrixWorld(true); return s;
  }
  valAt(x, y, z, ry, o = {}) {
    const s = this.val; s.visible = true; s.position.set(x, y, z);
    s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ'); s.updateMatrixWorld(true); return s;
  }
  reset() { super.reset(); this.sea.userData.u.uF.value = 0; for (const p of [this.puff, this.drop, this.spark]) { p.begin(); p.end(); } }
}

// ---- harbour: quay, warehouse, crane, two destroyers
export class Harbor extends Set3 {
  constructor() { super('harbor', 'sea', { R: 46 }); }
  build() {
    this.add(skyDome(SKY_D));
    this.sea = this.add(ocean({ deep: '#0c3444', shal: '#3a7f86' }));
    this.sea.userData.u.uA.value = .3;
    const q = new Build();
    q.box(15, 5, 130, '#a09a90', { p: [-24.5, 1.4, 0], uv: .5 });
    q.box(.6, .5, 130, '#8a847a', { p: [-16.7, 4.1, 0] });
    for (let z = -55; z <= 55; z += 11) q.cyl(.28, .34, .8, '#3a4046', { p: [-17.4, 4.3, z], n: 10 });
    q.box(12, 7, 26, '#b9b0a0', { p: [-33, 5.5, -30], uv: .4 });
    q.ext([[-6.4, 0], [6.4, 0], [0, 3.2]], 26, '#7a6a58', { p: [-33, 9, -30], bev: .05 });
    for (const [x, y, z, s] of [[-21, 3.9, 12, 2.2], [-21.5, 3.9, 15.5, 1.8], [-20.8, 5.7, 13, 2], [-24, 3.9, -8, 2.4]]) q.box(s, s * .8, s * 1.1, '#a08258', { p: [x, y + s * .4, z], r: [0, .1 * z, 0] });
    q.cyl(.5, .7, 12, '#c9a23a', { p: [-27, 10, 30], n: 10 });
    q.box(.7, .7, 16, '#c9a23a', { p: [-24.8, 16, 36], r: [.35, 0, 0] });
    this.add(q.mesh(mat({ vc: true, map: 'grunge', kind: 'lam' })));
    { const ps = []; for (let i = 0; i < 9; i++) ps.push([-21.6 + (i % 2) * .9, 3.9, -46 + i * 11.5, .8 + (i % 3) * .12, i * 1.7]);
      for (let i = 0; i < 6; i++) ps.push([-28 + (i % 3) * 2.2, 9.0, -14 + i * 6.5, .75, i * 2.1]);
      this.add(palms(ps)); }
    { const ts = []; for (let i = 0; i < 260; i++) ts.push([-16.9 + (i % 3) * .12 - (i % 7) * .05, 4.0, -52 + (i * 37 % 104), .8 + (i % 5) * .07, i]); this.add(tufts(ts)); }
    coast(this, -210, '#6f8a86', 7, 15);
    coast(this, -185, '#55735f', 12, 9, 30);
    this.sis = this.prop(destroyer());
    this.des = this.prop(destroyer());
    this.anc = this.prop(anchor()); this.chain = this.prop(chain());
    this.puff = new Puffs(400); this.drop = new Puffs(700, false, 'drop'); this.spark = new Puffs(32, true, 'spark');
    this.spark.mesh.renderOrder = 9;
    this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh);
  }
  desAt(x, y, z, ry, o = {}) {
    const s = this.des, u = this.sea.userData.u;
    s.visible = true; s.position.set(x, y + (s.userData.yOff ?? 0), z);
    s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ');
    u.uS.value.set(x, z, Math.cos(ry), Math.sin(ry));
    u.uF.value = o.foam ?? 0; u.uW.value = o.wake ?? .6;
    s.updateMatrixWorld(true); return s;
  }
  reset() { super.reset(); this.sea.userData.u.uF.value = 0; for (const p of [this.puff, this.drop, this.spark]) { p.begin(); p.end(); } }
}

// ---- destroyer deck: bulkhead, torpedo tubes, drill and arrest
export class Deck extends Set3 {
  constructor() { super('deck', 'sea', { R: 26, dir: [-.38, .82, .42], sp: 3.5 }); }
  build() {
    this.add(skyDome(SKY_D));
    this.sea = this.add(ocean({ deep: '#0c3444', shal: '#3a7f86' }));
    this.sea.position.y = -2;
    const b = new Build();
    b.box(24, .5, 36, '#333c44', { p: [0, -.25, 0], uv: .8 });
    for (const s of [-1, 1]) { b.box(.3, 1.4, 36, '#8d99a3', { p: [s * 11.8, .7, 0], uv: .4 }); b.box(.5, .18, 36, '#99a5ae', { p: [s * 11.8, 1.5, 0] }); }
    // aft bulkhead with door, portholes, pipes
    b.box(24, 7, .6, '#78848e', { p: [0, 3.5, -17.5], uv: .5 });
    b.box(3.2, 4.6, .3, '#7f8a93', { p: [4, 2.3, -17.1] });
    b.box(.3, .3, .3, BR, { p: [5.2, 2.3, -16.9] });
    for (const x of [-7, -3.5, 0, 8]) { b.cyl(.5, .5, .25, '#16202a', { p: [x, 4.6, -17.1], r: [PI / 2, 0, 0], n: 14 }); b.tor(.58, .06, ST, { p: [x, 4.6, -17.05], n: 16 }); }
    for (const x of [-9.5, 9.5]) b.cyl(.12, .12, 6.5, '#7f8a93', { p: [x, 3.4, -17.0], n: 8 });
    b.box(24, .3, .4, '#7f8a93', { p: [0, 6.6, -17.0] });
    // hatch and rope coil
    b.cyl(.9, .9, .12, '#6e5a40', { p: [-6, .1, 6], n: 18 });
    b.tor(.7, .14, '#c9b98a', { p: [-8.5, .2, -4], n: 20 });
    b.mesh; // no-op guard
    this.add(b.mesh(lite({ vc: true, map: 'hull', met: .34, rgh: .55, spec: .6, shin: 22 })));
    // trainable torpedo tube mount (fires abeam, +x)
    const tg = new THREE.Group(), tb = new Build();
    tb.cyl(1.6, 1.8, .6, '#7f8a93', { p: [0, .3, 0], n: 16 });
    tb.cyl(1.1, 1.3, 1.4, '#8d99a3', { p: [0, 1.3, 0], n: 14 });
    for (let i = 0; i < 5; i++) { const row = i < 3 ? 0 : 1, k = i < 3 ? i - 1 : i - 3.5; tb.cyl(.32, .32, 5.4, '#2e3840', { p: [2.6, 2.1 + row * .68, k * .75], r: [0, 0, PI / 2], n: 12 }); }
    tg.add(tb.mesh(steel({ met: .7, rgh: .3 }))); tg.position.set(6.5, 0, 2);
    this.tube = this.add(tg);
    // primer crate
    const cr = new Build();
    cr.box(1.6, 1.0, 1.1, '#a08258', { p: [0, .5, 0] });
    cr.box(1.7, .12, 1.2, '#8a6a42', { p: [0, 1.05, -.4], r: [-.5, 0, 0] });
    for (let i = 0; i < 6; i++) cr.cyl(.06, .06, .5, '#d9a441', { p: [-.5 + (i % 3) * .5, 1.1, -.1 + ((i / 3) | 0) * .35], r: [PI / 2, 0, 0], n: 8 });
    this.crate = this.add(cr.mesh(mat({ vc: true, map: 'wood', kind: 'lam' })));
    this.torp = this.prop(torpedo()); this.torp.visible = false;
    // cast
    for (const k of ['ens', 'capt', 'mp']) this[k] = this.actor(k);
    this.crew = Array.from({ length: 6 }, (_, i) => this.actor(['sail', 'sail2', 'sail3', 'sail4'][i % 4]));
    this.puff = new Puffs(400); this.drop = new Puffs(600, false, 'drop'); this.spark = new Puffs(32, true, 'spark');
    this.spark.mesh.renderOrder = 9;
    this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh);
  }
  reset() { super.reset(); this.tube.position.x = 6.5; this.torp.visible = false; this.crate.position.set(-3.6, 0, 1.2); this.sea.userData.u.uF.value = 0; for (const p of [this.puff, this.drop, this.spark]) { p.begin(); p.end(); } }
}

// ---- the President's cabin
export class Cabin extends Set3 {
  constructor() { super('cabin', 'room', { R: 16, pt: 1, sp: 1.0, fill: .7, env: { s: '#5a5044', h: '#ffe2a8', kh: .7, g: '#3a2a20', b: .8 } }); }
  build() {
    roomShell(this, { w: 13, d: 10, h: 4.8, wall: '#8d6a48', wains: '#4a3020', planks: true, floor: ['#a8845c', '#8a6a44'], tile: 1.4 });
    // window with the sea beyond
    poster(this, -3.4, 3.0, -5.0, 3.4, 2.2, (g, W, H) => {
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#8fc4e8'); q.addColorStop(.55, '#c6e2f0'); q.addColorStop(.56, '#3a7f86'); q.addColorStop(1, '#0c3444');
      g.fillStyle = q; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#2a2018'; g.lineWidth = W * .045; g.strokeRect(0, 0, W, H);
      g.lineWidth = W * .03; g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(W * .06, H * .06, W * .2, H * .4);
    }, 0, '#3a2a1a');
    glow(this, -3.4, 3.0, -4.9, 4.5, '#bfe4ff', .4);
    // chart on the wall
    poster(this, 3.6, 3.0, -5.0, 3.0, 2.0, (g, W, H) => {
      g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#8a9a8a'; g.lineWidth = 3;
      for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * W / 6, 0); g.lineTo(i * W / 6, H); g.stroke(); g.beginPath(); g.moveTo(0, i * H / 6); g.lineTo(W, i * H / 6); g.stroke(); }
      g.strokeStyle = '#5a6a7a'; g.lineWidth = 7; g.beginPath(); g.moveTo(W * .1, H * .8); g.quadraticCurveTo(W * .4, H * .5, W * .35, H * .2); g.quadraticCurveTo(W * .6, H * .35, W * .9, H * .25); g.stroke();
      g.fillStyle = '#8f2f2c'; g.beginPath(); g.arc(W * .35, H * .5, 10, 0, 7); g.fill();
      g.fillStyle = '#3a3a3a'; g.font = `700 ${H * .13}px Oswald`; g.textAlign = 'center'; g.fillText('PACIFIC', W * .6, H * .85);
    }, 0, '#4a2e1e');
    // desk
    const d = new Build();
    d.box(4.6, .18, 2.2, '#6a4530', { p: [0, 1.5, 0] });
    for (const [x, z] of [[-2, -.9], [2, -.9], [-2, .9], [2, .9]]) d.box(.22, 1.5, .22, '#5a3a28', { p: [x, .75, z] });
    d.box(4.4, .8, .14, '#5a3a28', { p: [0, 1.0, 1.0] });
    d.box(1.1, .04, .8, '#f3ead6', { p: [-.8, 1.62, .2], r: [0, .2, 0] });
    d.box(1.0, .04, .7, '#efe4c8', { p: [.6, 1.63, -.2], r: [0, -.15, 0] });
    d.cyl(.05, .05, .5, BR, { p: [1.7, 1.85, -.4], n: 8 });
    d.lathe([[.06, 0], [.4, .18], [.42, .3]], '#2e5a4a', { p: [1.7, 2.05, -.4], n: 16 });
    this.desk = this.add(d.mesh(mat({ vc: true, map: 'wood', kind: 'lam' })));
    this.desk.position.set(0, 0, -2.2);
    glow(this, 1.7, 2.1, -2.6, 1.5, '#ffd9a0', .7);
    this.pt.push({ x: 1.7, y: 2.2, z: -2.6, k: 1.1, c: '#ffd9a0', i: 2.4 });
    // chairs
    const ch = (x, z, ry) => { const c = new Build(); c.box(1.5, .16, 1.4, '#5a3a28', { p: [0, .95, 0] }); c.box(1.5, 1.6, .16, '#5a3a28', { p: [0, 1.8, -.65] }); for (const [a, b2] of [[-.6, -.55], [.6, -.55], [-.6, .55], [.6, .55]]) c.box(.14, .95, .14, '#4a2e1e', { p: [a, .47, b2] }); const m = c.mesh(mat({ vc: true, map: 'wood', kind: 'lam' })); m.position.set(x, 0, z); m.rotation.y = ry; this.add(m); return m; };
    ch(0, -4.0, 0); ch(1.2, .6, PI);
    this.puff = new Puffs(300); this.drop = new Puffs(300, false, 'drop'); this.spark = new Puffs(32, true, 'spark');
    this.spark.mesh.renderOrder = 9;
    this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh);
    // cast
    this.fdr = this.actor('fdr'); this.capt = this.actor('capt');
  }
}
