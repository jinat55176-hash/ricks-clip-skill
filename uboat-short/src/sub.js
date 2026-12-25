// U-1206: reflective metal, the submarine, the toilet, and the five sets of the film
import { Set3, ground } from './base.js';
import { THREE, Build, mat, lite, LU, V, C, clamp, lerp, sm, rng, skyDome, Puffs, decal, canvas, tex, getTex, noise1 } from './engine.js';
import { dial, dialFace, reconPlane } from './models.js';
import { SPECS, INK, FACE, Actor } from './actor.js';
import { roomShell, poster, glow } from './sets.js';
const PI = Math.PI;
export const HG = '#8ea5b8', HD = '#39424a', RED = '#7d3b30', BR = '#e0ac48', CO = '#cf7f4c', ST = '#c3ccd1', DK = '#2a2f33';
export const steel = (o = {}) => lite({ vc: true, map: 'hull', met: .86, wob: .03, rgh: .14, spec: 2.0, shin: 90, ...o });
export const chrome = (o = {}) => lite({ vc: true, map: 'brush', met: .92, wob: .03, spec: 1.7, shin: 150, ...o });
export const enamel = (o = {}) => lite({ vc: true, map: 'brush', met: .34, wob: .02, spec: 1.6, shin: 130, ...o });
const dull = (o = {}) => mat({ vc: true, map: 'grunge', rough: .6, ...o });

// ---- cast
const J = { style: 'jacket', boot: '#1f1b1b', hand: FACE };
Object.assign(SPECS, {
  capt: { ...J, coat: '#5e6b70', coat2: '#4a565b', trim: '#2c3438', hat: 'peaked', hatC: '#f4efe2', band: '#23262f', hatUp: 13, legs: '#3d464a', style: 'coat', collar: '#2c3438' },
  spec: { ...J, coat: '#8a7a58', coat2: '#6f6146', trim: '#4a3f2c', hat: 'garrison', hatC: '#3c4650', legs: '#6b5e44', mus: 'curl', glasses: true, tie: '#2c3438' },
  sail: { ...J, coat: '#e8e0cc', coat2: '#d2c8b0', trim: '#33506e', hat: 'garrison', hatC: '#33404c', legs: '#33404c', style: 'stripes' },
  sail2: { ...J, coat: '#57707c', coat2: '#455b66', trim: '#2d3d46', hat: 'garrison', hatC: '#2f3a44', legs: '#38444c', stubble: true },
  sail3: { ...J, coat: '#6e7a62', coat2: '#58634e', trim: '#3a4234', hat: 'hair', hatC: '#c9a25c', legs: '#38444c', scarf: '#a83d38' },
  sail4: { ...J, coat: '#e8e0cc', coat2: '#d2c8b0', trim: '#33506e', hat: 'hair', hatC: '#6a4528', legs: '#33404c', style: 'stripes', mus: 'big' },
  brit: { ...J, coat: '#34456a', coat2: '#283755', trim: '#c9a25c', hat: 'peaked', hatC: '#34456a', band: '#1c2436', hatUp: 10, legs: '#283755', style: 'medals', mus: 'white', star: true },
});
// ---- loft: superellipse cross-sections along z
export function loft(N, fn, m = 28) {
  const P = [], I = []; for (let i = 0; i <= N; i++) { const s = fn(i / N); for (let j = 0; j < m; j++) { const a = j / m * PI * 2, c = Math.cos(a), q = Math.sin(a), e = s.p ?? 1; P.push(s.x + s.w * Math.sign(c) * Math.abs(c) ** e, s.y + s.h * Math.sign(q) * Math.abs(q) ** e, s.z); } }
  for (let i = 0; i < N; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, b, a + m, b, b + m, a + m); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
const paint = (b, fn) => { for (const g of b.g) { const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color; for (let i = 0; i < P.count; i++) { const c = fn(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); if (c) K.setXYZ(i, c.r, c.g, c.b); } } return b; };
const wheelB = (b, x, y, z, r, col, o = {}) => { const R = o.r ?? [0, 0, 0]; b.tor(r, r * .13, col, { p: [x, y, z], r: R, n: 26, m: 9 }); const q = new THREE.Euler(...R); for (let i = 0; i < 3; i++) b.add(new THREE.CylinderGeometry(r * .075, r * .075, r * 2, 7).rotateZ(i * PI / 3).applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(q)), col, { p: [x, y, z] }); b.sph(r * .2, col, { p: [x, y, z], n: 12, m: 8 }); };
export const wheel = (r, col) => { const g = new THREE.Group(), b = new Build(), c = new Build(); wheelB(b, 0, 0, 0, r, col); c.sph(r * .13, ST, { p: [0, 0, r * .2], n: 10, m: 8 }); c.cyl(r * .1, r * .1, r * .9, ST, { p: [0, 0, -r * .5], r: [PI / 2, 0, 0], n: 10 }); g.add(b.mesh(enamel()), c.mesh(chrome())); return g; };

// ---- Type VIIC, true size: 67 m, bow at +z, waterline y=0, deck y=1.45
export function submarine() {
  const L = 33.5, root = new THREE.Group(), h = new Build(), d = new Build(), c = new Build(), wr = new Build();
  const cas = k => ({ w: 1.55 * Math.pow(Math.max(.02, 1 - Math.pow(Math.abs(k), k > 0 ? 3.4 : 2.6)), .8) + .16, top: 1.45 + Math.max(0, k) ** 3 * .95 - Math.max(0, -k) ** 3 * .55 });
  h.add(loft(60, q => { const k = q * 2 - 1, w = 2.45 * Math.pow(Math.max(.0004, 1 - Math.pow(Math.abs(k), k > 0 ? 3 : 2.3)), k > 0 ? .62 : .8) + .03, bot = k > 0 ? lerp(-4.7, -2.6, k ** 4) : lerp(-4.7, -1.4, k ** 4), top = k > 0 ? lerp(.55, 1.9, k ** 6) : .5 - .4 * k ** 4; return { x: 0, y: (top + bot) / 2, w, h: (top - bot) / 2, z: k * L, p: .92 }; }, 36), HG);
  for (const s of [-1, 1]) h.add(loft(30, q => { const k = q * 2 - 1, r = 1.35 * Math.pow(Math.max(.0004, 1 - Math.abs(k) ** 2.6), .6); return { x: s * 1.95, y: -1.35, w: r, h: r * 1.35, z: k * 19 + .5 }; }, 22), HG);
  h.add(loft(60, q => { const k = q * 2 - 1, a = cas(k); return { x: 0, y: a.top - 1, w: a.w, h: 1, z: k * (L + .25), p: .28 }; }, 32), HG);
  const cr = C(RED), cd = C(HD), cg = C(HG), ck = C('#4c4a48'), cw = C('#dfe6e8');
  paint(h, (x, y, z, nx, ny) => y < -1.35 ? cr : y < -.55 ? cd : ny > .8 && y > 1.0 ? ck : null);
  for (let i = -40; i <= 44; i++) { const z = i * .68, k = z / (L + .25), a = cas(k); if (Math.abs(k) > .9) continue; for (const s of [-1, 1]) d.box(.05, .20, .42, '#14181a', { p: [s * (a.w + .012), a.top - .72, z] }); }
  for (let i = -44; i <= 44; i++) { const z = i * .7, a = cas(z / (L + .25)); if (Math.abs(z) > 30.5 || (z > -3 && z < 5)) continue; d.box(a.w * 1.72, .02, .06, '#24221f', { p: [0, a.top + .008, z] }); }
  // conning tower
  const T = (pts, p, s, col = HG) => h.lathe(pts, col, { p, s, n: 40 });
  T([[1.18, 0], [1.12, 1.1], [1.12, 1.9], [1.2, 2.0], [1.13, 2.1], [1.18, 3.0], [1.32, 3.42], [1.27, 3.45], [1.08, 3.0], [1.02, 2.2], [0, 2.2]], [0, 1.4, 1.2], [1, 1, 1.95]);
  T([[0, 1.75], [1.42, 1.75], [1.42, 1.86], [0, 1.86]], [0, 1.4, -2.9], [1, 1, 1.5]); h.cyl(.55, .7, 1.8, HG, { p: [0, 2.25, -3] });
  const rail = (y, r) => c.tube(Array.from({ length: 15 }, (_, i) => { const a = -.25 * PI + i / 14 * 1.5 * PI; return [Math.sin(a + PI / 4 + PI * .5) * 1.38, y, -2.9 + Math.cos(a + PI / 4 + PI * .5) * 2.05]; }), r, ST, { n: 60 }); rail(4.35, .045); rail(3.85, .03);
  for (let i = 0; i < 9; i++) { const a = -.25 * PI + i / 8 * 1.5 * PI + PI * .75; c.cyl(.032, .032, 1.12, ST, { p: [Math.sin(a) * 1.38, 3.8, -2.9 + Math.cos(a) * 2.05], n: 8 }); }
  for (const s of [-1, 1]) { c.cyl(.04, .05, 1.7, ST, { p: [s * .12, 4.55, -3.75], r: [-1.05, 0, 0], n: 10 }); } h.cyl(.16, .26, .9, HD, { p: [0, 3.7, -3] }); h.rbox(.62, .5, .06, .03, HG, { p: [0, 4.35, -3.2] });
  c.cyl(.13, .13, 3.6, ST, { p: [0, 5.4, 1.5], n: 16 }); c.sph(.15, ST, { p: [0, 7.2, 1.5] }); c.cyl(.07, .1, 1.0, ST, { p: [0, 7.6, 1.5], n: 14 }); c.sph(.09, '#8fd0ee', { p: [0, 8.05, 1.56] }); c.cyl(.11, .11, 2.9, ST, { p: [0, 5.0, .4], n: 16 }); c.sph(.13, ST, { p: [0, 6.45, .4] });
  c.tor(1.3, .05, ST, { p: [0, 4.84, 1.2], r: [PI / 2, 0, 0], s: [1, 1.95, 1], n: 48 });
  for (const s of [-1, 1]) { wr.tube([[s * .5, 4.4, 3], [s * .3, 3.2, 14], [0, 2.7, 31]], .028, '#8f9a9f', { n: 20, m: 5 }); wr.tube([[s * .6, 4.1, -4.4], [s * .35, 2.7, -15], [0, 1.4, -30]], .028, '#8f9a9f', { n: 20, m: 5 }); }
  for (let i = 0; i < 24; i++) for (const s of [-1, 1]) { const z = 10 + i * .85, a = cas(z / (L + .25)); if (z < 30 && i % 2 === 0) c.cyl(.02, .02, .8, ST, { p: [s * a.w * .86, a.top + .4, z], n: 6 }); }
  for (const s of [-1, 1]) c.tube([10, 14, 18, 22, 26, 29.6].map(z => { const a = cas(z / (L + .25)); return [s * a.w * .86, a.top + .8, z]; }), .018, ST, { n: 24, m: 5 });
  // bow tubes, planes, rudders, screws
  for (const s of [-1, 1]) for (const y of [-1.0, -1.95]) { d.cyl(.33, .33, .7, '#14181a', { p: [s * .62, y, 29.2], r: [PI / 2, 0, 0] }); c.tor(.34, .05, ST, { p: [s * .62, y, 29.6], n: 24 }); }
  for (const s of [-1, 1]) { h.rbox(2.2, .14, 1.5, .06, HD, { p: [s * 1.9, -2.5, 27] }); h.rbox(2.0, .14, 1.4, .06, HD, { p: [s * 1.8, -2.4, -29.5] }); h.rbox(.14, 2.3, 1.2, .06, HD, { p: [s * .95, -2.6, -31.6] }); c.cyl(.1, .1, 6, ST, { p: [s * .95, -2.6, -27.8], r: [PI / 2, 0, 0] }); }
  const screws = [-1, 1].map(s => { const b = new Build(); b.sph(.2, BR, { s: [1, 1, 1.6] }); for (let i = 0; i < 3; i++) b.add(new THREE.SphereGeometry(.42, 14, 10).scale(.62, 1, .10).rotateY(.5).translate(0, .55, 0).rotateZ(i * PI * 2 / 3), BR); const m = b.mesh(chrome()); m.position.set(s * .95, -2.6, -30.9); root.add(m); return m; });
  for (const b of [h, d, c, wr]) for (const g of b.g) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), y = P.getY(i), q = clamp((z - 23) / 10.5, 0, 1.1), s = clamp((-z - 26) / 7.5, 0, 1.1); P.setZ(i, z + (y - 2.2) * .62 * q * q + (y - 1.2) * -.28 * s * s); } if (b === h) g.computeVertexNormals; }
  const H = h.mesh(steel()); const Dm = d.mesh(mat({ vc: true, kind: 'lam' }), false), Cm = c.mesh(chrome()); const Wm = wr.mesh(chrome()); root.add(H, Dm, Cm, Wm); root.userData.w = Wm;
  // the boat's real badge was a stork
  for (const s of [-1, 1]) { const k = decal(1.15, 1.15, (g, w) => stork(g, w), 384); k.position.set(s * 1.215, 3.0, 1.7); k.rotation.y = s * PI / 2 + s * .10; root.add(k); }
  root.userData = { w: Wm, screws, spin: t => screws.forEach((m, i) => { m.rotation.z = t * 9 * (i ? 1 : -1); }) }; return root;
}
function stork(g, w) { const k = w / 200; g.scale(k, k); g.lineJoin = g.lineCap = 'round'; const O = (c, l = 6) => { g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = l; g.stroke(); }; g.beginPath(); g.arc(100, 100, 92, 0, 7); O('#f3ead2', 8); g.strokeStyle = '#c8483e'; g.lineWidth = 7; for (const x of [92, 112]) { g.beginPath(); g.moveTo(x, 120); g.lineTo(x + 2, 172); g.lineTo(x + 14, 173); g.stroke(); } g.beginPath(); g.ellipse(100, 108, 42, 25, -.15, 0, 7); O('#fff'); g.beginPath(); g.moveTo(58, 106); g.quadraticCurveTo(80, 84, 116, 104); g.quadraticCurveTo(84, 132, 48, 126); g.closePath(); O('#23262f'); g.beginPath(); g.moveTo(126, 100); g.quadraticCurveTo(146, 76, 124, 58); g.quadraticCurveTo(126, 34, 146, 40); g.quadraticCurveTo(160, 48, 148, 62); g.quadraticCurveTo(160, 92, 134, 116); O('#fff'); g.beginPath(); g.moveTo(152, 48); g.lineTo(190, 66); g.lineTo(149, 60); g.closePath(); O('#e08a34', 4); g.fillStyle = INK; g.beginPath(); g.arc(143, 49, 3.6, 0, 7); g.fill(); }

// ---- the star of the film: polished bowl, wooden seat, brass plumbing
export function toilet() {
  const root = new THREE.Group(), b = new Build(), w = new Build(), br = new Build(), k = new Build();
  b.lathe([[0, 0], [.27, 0], [.28, .04], [.2, .1], [.155, .2], [.2, .3], [.3, .4], [.335, .5], [.335, .53], [.27, .53], [.25, .47], [.15, .34], [.05, .28], [0, .27]], '#dfe6e9', { s: [1, 1, 1.18], n: 44 });
  k.cyl(.2, .1, .02, '#1f6d86', { p: [0, .37, 0], s: [1, 1, 1.15], n: 30 });
  w.tor(.29, .052, '#a5622f', { p: [0, .56, 0], r: [PI / 2, 0, 0], s: [1, 1.18, .62], n: 40, m: 12 });
  w.add(new THREE.CylinderGeometry(.345, .345, .045, 40), '#b06c36', { p: [0, .95, -.42], r: [PI / 2 - .10, 0, 0], s: [1, 1, 1.13] });
  // cistern-like pressure bottle and pipes
  b.cyl(.2, .2, .62, '#dfe6e9', { p: [0, 1.52, -.70], n: 30 }); b.sph(.2, '#dfe6e9', { p: [0, 1.83, -.70], s: [1, .55, 1], n: 26 }); b.sph(.2, '#dfe6e9', { p: [0, 1.21, -.70], s: [1, .55, 1], n: 26 });
  for (const y of [1.3, 1.74]) br.tor(.205, .022, BR, { p: [0, y, -.70], r: [PI / 2, 0, 0], n: 34 });
  br.tube([[0, 1.1, -.70], [0, .7, -.70], [0, .42, -.55], [0, .3, -.3]], .058, BR, { n: 26, m: 12 }); for (const [y, z] of [[.98, -.70], [.72, -.70]]) br.tor(.066, .02, BR, { p: [0, y, z], r: [PI / 2, 0, 0] });
  br.tube([[.2, .13, -.05], [.42, .11, -.12], [.56, .11, -.45], [.58, .11, -.95]], .05, CO, { n: 26, m: 12 }); br.tube([[-.2, .13, -.05], [-.42, .11, -.12], [-.56, .11, -.45], [-.58, .11, -.95]], .05, CO, { n: 26, m: 12 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; br.sph(.022, BR, { p: [Math.cos(a) * .25, .05, Math.sin(a) * .29], n: 8, m: 6 }); }
  root.add(b.mesh(chrome({ wob: .015 })), w.mesh(enamel({ map: 'wood' })), br.mesh(chrome()), k.mesh(enamel({ met: .5, wob: .2 })));
  const lever = new THREE.Group(), l = new Build(); l.cyl(.026, .026, .42, ST, { p: [0, .21, 0], n: 12 }); l.sph(.062, '#d8433a', { p: [0, .45, 0], n: 18, m: 14 }); l.sph(.05, BR, { n: 12, m: 10 }); lever.add(l.mesh(chrome())); lever.position.set(.42, .62, -.32); const q = new Build(); q.cyl(.04, .05, .62, BR, { p: [.42, .31, -.32], n: 12 }); root.add(lever, q.mesh(chrome())); root.userData.lever = lever; return root;
}
export function torpedo() { const root = new THREE.Group(), b = new Build(), c = new Build(); b.lathe([[0, -3.4], [.12, -3.3], [.27, -2.4], [.27, 2.6], [.25, 2.9], [.16, 3.2], [0, 3.3]], '#aeb9bf', { r: [PI / 2, 0, 0], n: 30 }); c.lathe([[.272, 2.0], [.275, 2.6], [.25, 2.92], [.16, 3.22], [0, 3.33]], '#e2483a', { r: [PI / 2, 0, 0], n: 30 }); c.cyl(.035, .035, .3, BR, { p: [0, 0, 3.42], r: [PI / 2, 0, 0] }); for (const z of [-1.6, .4, 1.9]) c.tor(.275, .014, ST, { p: [0, 0, z], n: 30 }); for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(.03, .42, .6).translate(0, .3, -3).rotateZ(i * PI / 2), RED); const p = new Build(); for (let i = 0; i < 4; i++) p.add(new THREE.SphereGeometry(.16, 10, 8).scale(.6, 1, .1).rotateY(.6).translate(0, .16, 0).rotateZ(i * PI / 2), BR); const pm = p.mesh(chrome()); pm.position.z = -3.5; root.add(b.mesh(chrome({ met: .8 })), c.mesh(chrome()), pm); root.userData.p = pm; return root; }
export function bomb() { const b = new Build(), c = new Build(); b.lathe([[0, -1.0], [.1, -.95], [.34, -.2], [.36, .25], [.28, .62], [.1, .85], [0, .9]], '#77856a', { r: [PI / 2, 0, 0], n: 28 }); c.cyl(.07, .1, .16, BR, { p: [0, 0, .94], r: [PI / 2, 0, 0] }); b.cyl(.36, .36, .4, '#6a775e', { p: [0, 0, -1.25], r: [PI / 2, 0, 0], open: true, n: 28 }); for (let i = 0; i < 4; i++) b.add(new THREE.BoxGeometry(.02, .36, .7).translate(0, .19, -1.1).rotateZ(i * PI / 2), '#6a775e'); c.tor(.362, .02, '#e8c13e', { p: [0, 0, .28], n: 30 }); const r = new THREE.Group(); r.add(b.mesh(enamel({ met: .55, side: THREE.DoubleSide })), c.mesh(chrome())); return r; }
export function raft() { const b = new Build(); b.tor(.95, .26, '#e0a53a', { r: [PI / 2, 0, 0], s: [1, 1.45, 1], n: 36, m: 14 }); b.cyl(.9, .9, .06, '#8a5a2a', { p: [0, -.1, 0], s: [1, 1, 1.45] }); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; b.tor(.268, .02, '#5a3a1e', { p: [Math.cos(a) * .95, 0, Math.sin(a) * .95 * 1.45], r: [0, -a, 0], n: 16 }); } return b.mesh(enamel({ met: .15, map: 'grunge', spec: .5 })); }

// ---- sea surface
const WV = [[.22, .11, 1.0, .5], [-.17, .31, 1.3, .3], [.62, -.4, 1.9, .15], [1.1, .9, 2.6, .07]];
export const waveY = (x, z, t, A = .5) => WV.reduce((s, [a, b, c, h]) => s + h * Math.sin(a * x + b * z + c * t), 0) * A;
export function ocean(cols) {
  const S = 1200, n = 170, g = new THREE.PlaneGeometry(S, S, n, n); g.rotateX(-PI / 2); const P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i) / (S / 2), z = P.getZ(i) / (S / 2); P.setXYZ(i, Math.sign(x) * Math.abs(x) ** 2.7 * S / 2, 0, Math.sign(z) * Math.abs(z) ** 2.7 * S / 2); }
  const W = WV.map(([a, b, c, h]) => `s+=${h.toFixed(3)}*sin(${a.toFixed(3)}*p.x+${b.toFixed(3)}*p.y+${c.toFixed(3)}*uT);`).join(''), D = WV.map(([a, b, c, h]) => `d+=vec2(${a.toFixed(3)},${b.toFixed(3)})*${h.toFixed(3)}*cos(${a.toFixed(3)}*p.x+${b.toFixed(3)}*p.y+${c.toFixed(3)}*uT);`).join('');
  const U = { ...LU, map: { value: getTex('water') }, uA: { value: .5 }, uS: { value: new THREE.Vector4(0, 0, 1, 0) }, uF: { value: 1 }, dp: { value: C(cols.deep) }, sh: { value: C(cols.shal) }, uW: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: `uniform float uT,uA;varying vec3 w;varying float h;float wv(vec2 p){float s=0.;${W}return s;}void main(){w=(modelMatrix*vec4(position,1.)).xyz;h=wv(w.xz);w.y+=h*uA;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
    fragmentShader: `uniform float uT,uA,uF,uW,fogD;uniform vec3 sunD,sunC,fogC,envS,envH,dp,sh;uniform vec4 uS;uniform sampler2D map;varying vec3 w;varying float h;
    float tx(vec2 p){return texture2D(map,p).r;}
    void main(){vec2 p=w.xz;vec2 d=vec2(0.);${D}d*=uA;float ds=length(cameraPosition-w);float a=tx(p*.045+vec2(uT*.018,uT*.011)),b=tx(p.yx*.10-vec2(uT*.024,-uT*.015)),c2=tx(p*.31+vec2(-uT*.05,uT*.03));
    d+=(vec2(a,b)-.54)*.95+(vec2(c2,a)-.54)*.42*exp(-ds*.03);d*=mix(1.,.35,smoothstep(30.,220.,ds));vec3 N=normalize(vec3(-d.x,1.,-d.y)),E=normalize(cameraPosition-w),r=reflect(-E,N);r.y=abs(r.y);
    float fr=.03+.97*pow(1.-max(dot(N,E),0.),5.);vec3 sky=mix(envH*.95,envS*1.05,smoothstep(.02,.55,r.y));vec3 col=mix(dp,sh,clamp(h*.55+.35+d.x*.3,0.,1.));col=mix(col,sky,clamp(fr*1.05,0.,.9));
    float s=max(dot(r,sunD),0.);col+=sunC*(pow(s,340.)*7.+pow(s,48.)*.42);
    vec2 q=p-uS.xy;q=vec2(uS.z*q.x-uS.w*q.y,uS.w*q.x+uS.z*q.y);float kz=q.y/34.;float hw=3.0*pow(max(0.,1.-pow(abs(kz),2.6)),.6);float e=abs(q.x)-hw;float nz=tx(p*.17+uT*.03)*.6+tx(p*.43-uT*.05)*.55;
    float f=uF*(1.-smoothstep(0.,2.2,e))*step(abs(kz),1.02);float wk=uF*uW*(1.-smoothstep(1.5,3.5+max(0.,-kz-.9)*10.,abs(q.x)))*smoothstep(-.6,-1.,kz)*exp(min(0.,kz+1.)*.5);
    f=max(f,wk);f=max(f,smoothstep(.52,.95,h)*.75);f*=smoothstep(.42,.72,nz+f*.35);col=mix(col,vec3(.80,.86,.88)*(sunC*.55+.28),clamp(f,0.,.92));
    float z=ds*fogD;col=mix(fogC,col,exp(-z*z));gl_FragColor=vec4(col,1.);}` });
  const x = new THREE.Mesh(g, m); x.frustumCulled = false; x.userData.u = U; return x;
}
function coast(S, z, col, seed, h, x0 = 0) { const r = rng(seed), b = new Build(), pts = [[-170, -2]]; let y = h * .5; for (let i = 0; i <= 40; i++) { y = clamp(y + (r() - .48) * h * .34, h * .25, h); pts.push([-160 + i * 8, y]); } pts.push([170, -2]); b.ext(pts, 3, col, { p: [x0, 0, z], bev: .1 }); S.add(b.mesh(mat({ vc: true, map: 'grunge', kind: 'lam' }), false)); }

export class Sea extends Set3 {
  constructor(pre) { super('sea', pre, { R: 17 }); }
  build() {
    const g = this.P.sun === '#ffb870'; this.add(skyDome(g ? { top: '#2c3a78', mid: '#7d6098', hor: '#ffa866', cloud: '#ffe6c4', cshade: '#a5688a', n: 38, seed: 9, cy: .5 } : { top: '#2f62a0', mid: '#5f93bd', hor: '#c6dae0', cloud: '#f6f3ea', cshade: '#7d97b2', n: 20, seed: 11, cy: .5 }));
    this.sea = this.add(ocean(g ? { deep: '#0e2a45', shal: '#2f6276' } : { deep: '#0c3444', shal: '#3a7f86' }));
    this.land = new THREE.Group(); const add = this.add; this.add = o => this.land.add(o); coast(this, -230, g ? '#6b5a78' : '#6f8a86', 7, 15); coast(this, -205, g ? '#54486a' : '#55735f', 12, 9, 20); this.add = add; this.prop(this.land);
    const lh = new Build(); lh.cyl(.9, 1.5, 13, '#f3efe4', { p: [0, 6.5, 0], n: 18 }); for (const y of [3, 7.2, 11]) lh.cyl(1.2 - y * .02, 1.34 - y * .02, 1.6, '#b8413a', { p: [0, y, 0], n: 18 }); lh.cyl(1.4, 1.4, .3, DK, { p: [0, 13.1, 0] }); lh.cyl(.7, .7, 1.7, '#ffe9a8', { p: [0, 14, 0], n: 12 }); lh.lathe([[1, 0], [0, 1.2]], '#b8413a', { p: [0, 14.8, 0] }); lh.lathe([[9, -3], [7, 0], [4, 1.4], [0, 1.6]], '#5f7a5c', { p: [0, -1.2, 0], n: 14 }); this.light = this.prop(lh.mesh(dull())); 
    this.sub = this.prop(submarine()); this.bomb = this.prop(bomb()); this.planes = [0, 1, 2].map(() => { const p = reconPlane(); p.children[0].material = enamel({ met: .4 }); return this.prop(p); });
    this.rafts = [0, 1, 2].map(() => this.prop(raft()));
    this.puff = new Puffs(400); this.drop = new Puffs(700, false, 'drop'); this.spark = new Puffs(24, true, 'spark'); this.spark.mesh.renderOrder = 9; this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh);
    for (const k of ['capt', 'spec', 'sail', 'sail2', 'sail3', 'sail4']) this[k] = this.actor(k); this.crew = Array.from({ length: 12 }, (_, i) => this.actor(['sail', 'sail2', 'sail3', 'sail4'][i % 4]));

  }
  bow(x, y, z, ry, o = {}) { const v = new THREE.Vector3(0, 0, 33.5).applyEuler(new THREE.Euler(o.pitch ?? 0, ry, 0, 'YXZ')); return this.boat(x - v.x, y - v.y, z - v.z, ry, o); }
  boat(x, y, z, ry, o = {}) { const s = this.sub, u = this.sea.userData.u; s.visible = true; s.position.set(x, y, z); s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ'); u.uS.value.set(x, z, Math.cos(ry), Math.sin(ry)); u.uF.value = o.foam ?? 1; u.uW.value = o.wake ?? 0; s.updateMatrixWorld(true); return s; }
  reset() { super.reset(); this.sub.userData.w.visible = true; this.sea.userData.u.uF.value = 0; for (const p of [this.puff, this.drop, this.spark]) { p.begin(); p.end(); } }
}
export class Deep extends Set3 {
  constructor() { super('deep', 'deep', { R: 20 }); }
  build() {
    const dome = skyDome({ top: '#1d7d9a', mid: '#12627e', hor: '#0f5570', n: 0, seed: 3 }); this.add(dome);
    const caus = 'float ck=sin(vW.x*1.9+sin(vW.z*1.3+uT*.9)*1.6+uT*.7)*sin(vW.z*1.7+sin(vW.x*1.5-uT*.8)*1.5);c.rgb*=1.+max(normalize(vN).y,0.)*smoothstep(.35,.9,abs(ck))*1.1;';
    this.sub = this.prop(submarine()); this.sub.children.forEach(m => { if (m.material?.uniforms?.met) { const base = m.material; } }); this.sub.traverse(m => { if (m.isMesh && m.material.defines?.MET) m.material = (m.material.uniforms.met.value > .8 ? chrome : steel)({ fmain: caus }); });
    this.torp = this.prop(torpedo());
    // surface seen from below
    const sf = this.surf = new THREE.Mesh(new THREE.PlaneGeometry(420, 420).rotateX(PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { ...LU, map: { value: getTex('water') } }, vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}', fragmentShader: 'uniform sampler2D map;uniform float uT,fogD;varying vec3 w;void main(){float a=texture2D(map,w.xz*.03+uT*.01).r,b=texture2D(map,w.zx*.05-uT*.014).r;float k=pow(clamp(a*b*2.6,0.,1.4),2.6);float d=length(w-cameraPosition)*fogD*.8;gl_FragColor=vec4(vec3(.45,.95,1.05)*(.35+k*1.5),exp(-d*d)*.95);}' })); sf.position.y = 16; this.scene.add(sf);
    // light shafts
    this.rays = new THREE.Group(); const rm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { ...LU }, vertexShader: 'varying vec2 u;varying float s;void main(){u=uv;s=modelMatrix[3].x;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'uniform float uT;varying vec2 u;varying float s;void main(){float a=smoothstep(0.,.5,u.x)*smoothstep(1.,.5,u.x)*pow(u.y,1.4)*(.5+.5*sin(uT*.5+s*1.7));gl_FragColor=vec4(vec3(.35,.85,1.)*a*.17,1.);}' }); const r = rng(8);
    for (let i = 0; i < 16; i++) { const g = new THREE.PlaneGeometry(3 + r() * 5, 46); const P = g.attributes.position; for (let j = 0; j < 4; j++) if (P.getY(j) < 0) P.setX(j, P.getX(j) * 2.2); const m = new THREE.Mesh(g, rm); m.position.set((r() - .5) * 60, -3, -6 - r() * 40); m.rotation.z = .16 + r() * .08; m.renderOrder = 3; this.rays.add(m); } this.scene.add(this.rays);
    // sea bed
    const bed = this.bed = new THREE.Group(); bed.add(ground(240, 90, (x, z) => Math.sin(x * .13) * .7 + Math.sin(z * .17 + 1) * .6 + Math.sin(x * .5 + z * .4) * .14, (x, z) => noise1(x * .3, z * .1) > .2 ? '#7f9a90' : '#9fb09a', 'dirt', 7)); const rk = new Build(); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = 7 + r() * 40, s = .3 + r() * 1.5; rk.add(new THREE.DodecahedronGeometry(s, 1), ['#4f6a6c', '#5f7a74', '#3f5a60'][i % 3], { p: [Math.cos(a) * d, s * .2, Math.sin(a) * d - 8], s: [1.3, .7, 1] }); } bed.add(rk.mesh(mat({ vc: true, map: 'grunge', kind: 'lam' })));
    const kelp = this.kelp = new Build(); for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 5 + r() * 26, x = Math.cos(a) * d, z = Math.sin(a) * d - 6, h = 1.4 + r() * 3.4; if (z > 1 && Math.abs(x) < 4) continue; kelp.tube([[x, 0, z], [x + .2, h * .4, z], [x - .15, h * .75, z + .1], [x + .25, h, z]], .09, i % 2 ? '#3f7a52' : '#5a8a4a', { n: 8, m: 4, s: [1, 1, 1] }); } bed.add(kelp.mesh(lite({ vc: true, vmain: 'p.x+=sin(uT*.9+position.y*.7+position.x)*.09*position.y;' }))); this.prop(bed);
    this.wc = this.prop(toilet()); this.bub = new Puffs(600, false, 'bubble'); this.puff = new Puffs(260); this.mote = new Puffs(160, false, 'glow'); this.spark = new Puffs(24, true, 'spark'); this.scene.add(this.puff.mesh, this.bub.mesh, this.mote.mesh, this.spark.mesh);
    this.fish = Array.from({ length: 9 }, (_, i) => this.actor({ c: ['#f0913c', '#f0cc52', '#e8695a'][i % 3] }, { draw: drawFish, cs: false }));
  }
  reset() { super.reset(); this.rays.visible = this.surf.visible = true; for (const p of [this.puff, this.bub, this.mote, this.spark]) { p.begin(); p.end(); } }
  bow(x, y, z, ry, o = {}) { const v = new THREE.Vector3(0, 0, 33.5).applyEuler(new THREE.Euler(o.pitch ?? 0, ry, 0, 'YXZ')); return this.boat(x - v.x, y - v.y, z - v.z, ry, o); }
  boat(x, y, z, ry, o = {}) { const s = this.sub; s.visible = true; s.position.set(x, y, z); s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ'); s.updateMatrixWorld(true); return s; }
  motes(c, t) { this.mote.begin(); for (let i = 0; i < 90; i++) { const x = ((i * 7.13 + t * .3) % 16) - 8, y = ((i * 3.77 + t * .12) % 12) - 6, z = ((i * 5.31) % 14) - 9; this.mote.put(c[0] + x, c[1] + y, c[2] + z, .05 + (i % 5) * .018, '#bfeaf2', .45); } this.mote.end(); }
}
export function drawFish(g, S, P) { const col = S.c, t = P.t, w = Math.sin(t * 9 + P.id) * 9; g.save(); g.translate(0, -120); g.lineJoin = 'round'; const O = (c, l = 6) => { g.fillStyle = c; g.fill(); g.strokeStyle = INK; g.lineWidth = l; g.stroke(); }; g.beginPath(); g.moveTo(-52, 0); g.lineTo(-96, -34 + w); g.lineTo(-84, w * .5); g.lineTo(-96, 34 + w); g.closePath(); O(col); g.beginPath(); g.moveTo(-6, -36); g.quadraticCurveTo(10, -70, 34, -34); O(col); g.beginPath(); g.ellipse(0, 0, 66, 40, 0, 0, 7); O(col); g.fillStyle = 'rgba(255,255,255,.45)'; g.beginPath(); g.ellipse(-4, 16, 46, 14, 0, 0, 7); g.fill(); g.strokeStyle = INK; g.lineWidth = 4; for (const x of [-14, 4]) { g.beginPath(); g.arc(x - 18, 0, 24, -.7, .7); g.stroke(); } g.beginPath(); g.arc(36, -9, 13, 0, 7); O('#fffdf6', 4.5); g.fillStyle = INK; g.beginPath(); g.arc(36 + (P.px ?? 0) * 6, -9 + (P.py ?? 0) * 6, 5.5, 0, 7); g.fill(); g.beginPath(); g.moveTo(66, 10); g.quadraticCurveTo(54, 16, 50, 11); g.stroke(); g.restore(); }

const lampB = (S, b, k, x, y, z) => { b.sph(.09, '#fff3cf', { p: [x, y, z], n: 14 }); for (let i = 0; i < 4; i++) k.tor(.13, .011, BR, { p: [x, y, z], r: [0, i * PI / 4, 0], n: 18, m: 5 }); k.cyl(.12, .12, .05, BR, { p: [x, y + .14, z] }); glow(S.scene, x, y, z + .1, 1.5, '#ffd38a', .55); };
const plate = (w, h, s, col = '#e8c060') => decal(w, h, (g, W, H) => { g.fillStyle = col; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, H * .16); g.fill(); g.strokeStyle = INK; g.lineWidth = H * .05; g.stroke(); g.fillStyle = INK; g.textAlign = 'center'; g.textBaseline = 'middle'; let f = H * .62; g.font = `900 ${f}px Montserrat`; while (g.measureText(s).width > W * .86) { f *= .94; g.font = `900 ${f}px Montserrat`; } g.fillText(s, W / 2, H * .53); }, 320);
export const VX4 = [-1.02, -.44, .44, 1.02], VCOL = ['#d8433a', '#3f82c4', '#4fa45c', '#e6b23a'];

// ---- toilet compartment. cut=true opens the deck to show the battery room below
export class Wc extends Set3 {
  constructor(cut) { Wc.cut = cut; super('wc', 'hull', { R: 7 }); this.fk = 1.26; this.ly = .17; }
  build() {
    const cut = Wc.cut, b = new Build(), c = new Build(), l = new Build(), f = new Build(), W = 2.15, F = cut ? .75 : 4.5;
    this.pt = [{ x: .0, y: 2.75, z: .9, c: '#ffd9a0', i: 1.5, k: .28 }, { x: -1.6, y: 1.9, z: 1.6, c: '#9fd0e8', i: .55, k: .3 }];
    b.box(W * 2, 3.3, .1, '#a9b6ba', { p: [0, 1.65, -1.35] }); for (const s of [-1, 1]) { b.box(.1, 3.3, F + 1.35, '#9aa8ad', { p: [s * W, 1.65, (F - 1.35) / 2] }); for (const z of [-.6, .7]) c.box(.1, 3.3, .07, '#b9c4c9', { p: [s * (W - .07), 1.65, z] }); }
    for (const x of [-1.62, 1.62]) { c.box(.09, 3.3, .12, '#c3ccd1', { p: [x, 1.65, -1.26] }); } c.box(W * 2, .1, .12, '#c3ccd1', { p: [0, 2.62, -1.26] }); b.box(W * 2, .12, F + 1.35, '#7f8c91', { p: [0, 3.2, (F - 1.35) / 2] });
    // tread-plate floor
    const [cv, g] = canvas(512); g.fillStyle = '#b9c0c2'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate(i * 64 + 32, j * 64 + 32); g.rotate((i + j) % 2 ? .78 : -.78); g.fillStyle = '#6a7376'; g.beginPath(); g.ellipse(2, 3, 22, 7, 0, 0, 7); g.fill(); g.fillStyle = '#f2f6f7'; g.beginPath(); g.ellipse(0, 0, 21, 6, 0, 0, 7); g.fill(); g.restore(); } const tt = tex(cv, 1); this.tread = lite({ vc: true, map: tt, met: .55, wob: .03, spec: 1, shin: 60 });
    f.box(W * 2, cut ? .16 : .1, F + 1.35, '#8d989c', { p: [0, cut ? -.08 : -.05, (F - 1.35) / 2], uv: 1.3 }); this.add(f.mesh(this.tread));
    // plumbing wall
    const P = (pts, r, col) => c.tube(pts, r, col, { n: 34, m: 12 });
    VX4.forEach((x, i) => { const y = i % 3 ? 2.02 : 1.62; P([[x, 3.1, -1.16], [x, y, -1.16], [x, 1.0, -1.16], [x, .0, -1.16]], .055, i % 2 ? CO : BR); c.sph(.12, BR, { p: [x, y, -1.14] }); c.cyl(.09, .09, .22, ST, { p: [x, y, -1.05], r: [PI / 2, 0, 0], n: 16 }); for (const q of [y + .3, y - .4]) c.tor(.066, .02, ST, { p: [x, q, -1.16], r: [PI / 2, 0, 0] }); });
    P([[-2.05, 2.88, -1.1], [2.05, 2.88, -1.1]], .08, CO); P([[-2.05, 2.42, -1.18], [2.05, 2.42, -1.18]], .04, ST); for (const x of [-1.85, 1.85]) P([[x, 3.1, -1.1], [x, 0, -1.1]], .07, x < 0 ? ST : CO);
    for (let i = 0; i < 7; i++) c.tor(.09, .022, BR, { p: [-1.8 + i * .6, 2.88, -1.1], r: [0, PI / 2, 0] });
    lampB(this, l, c, -.72, 2.66, -.72); lampB(this, l, c, .72, 2.66, -.72);
    this.add(b.mesh(steel({ met: .42 }), false)); this.add(c.mesh(chrome())); this.add(l.mesh(lite({ vc: true, em: '#ffd9a0', emi: 2.2 }), false));
    this.wh = VX4.map((x, i) => { const w = wheel(.2, VCOL[i]), y = i % 3 ? 2.02 : 1.62; w.position.set(x, y, -.86); this.add(w); const p = plate(.2, .2, String(i + 1)); p.position.set(x + .27 * (x < 0 ? -1 : 1), y + .22, -1.1); p.scale.setScalar(1.05); this.add(p); return w; });
    this.gauge = dial(.27, dialFace, '#8a2f2c'); this.gauge.position.set(0, 2.33, -1.0); this.gauge.children[0].material = chrome(); this.add(this.gauge); this.gv = { v: .1 };
    this.wc = toilet(); this.wc.position.set(0, 0, -.42); this.add(this.wc);
    this.manual = this.prop(book()); this.manual.position.set(0, 1.1, .8);
    this.puff = new Puffs(420); this.drop = new Puffs(900, false, 'drop'); this.bub = new Puffs(160, false, 'bubble'); this.spark = new Puffs(24, true, 'spark'); this.spark.mesh.renderOrder = 9; this.scene.add(this.puff.mesh, this.drop.mesh, this.bub.mesh, this.spark.mesh);
    this.water = this.prop(new THREE.Mesh(new THREE.BoxGeometry(W * 2 - .1, 1, F + 1.25), lite({ color: '#2f8296', transparent: true, met: .5, wob: .16, spec: 1.6, shin: 90, dw: false, fmain: 'c.a=.62;' }))); this.water.renderOrder = 2;
    for (const k of ['capt', 'spec', 'sail', 'sail2']) this[k] = this.actor(k); this.shade = this.actor({ ...SPECS.capt, hat: 'hair', style: 'tee' }, {});
    if (cut) this.battery();
  }
  battery() {
    const b = new Build(), c = new Build(), k = new Build(), l = new Build(), Y = -2.75, W = 2.15;
    b.box(W * 2, 2.6, .1, '#8f9ca1', { p: [0, Y + 1.25, -1.35] }); for (const s of [-1, 1]) b.box(.1, 2.6, 2.1, '#87949a', { p: [s * W, Y + 1.25, -.3] }); b.box(W * 2, .5, 2.1, '#6f7c82', { p: [0, Y - .25, -.3] }); b.box(.12, 7, .5, HG, { p: [-W - .1, -.2, .72] }); b.box(.12, 7, .5, HG, { p: [W + .1, -.2, .72] });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const x = -1.72 + i * .69, z = -.86 + r * .82, h = r ? 1.0 : 1.28; k.rbox(.6, h, .66, .04, '#3a4146', { p: [x, Y + h / 2, z] }); k.box(.61, .10, .67, '#5b656b', { p: [x, Y + h - .09, z] }); for (const s of [-1, 1]) { c.cyl(.05, .06, .13, s < 0 ? BR : CO, { p: [x + s * .17, Y + h + .06, z], n: 14 }); } if (i < 5) c.rbox(.42, .045, .11, .015, CO, { p: [x + .345, Y + h + .10, z] }); c.sph(.045, ST, { p: [x, Y + h + .02, z + .15] }); }
    c.tube([[0, -.1, -.42], [0, -.7, -.42]], .09, ST, { n: 4, m: 14 }); c.tor(.1, .03, BR, { p: [0, -.62, -.42], r: [PI / 2, 0, 0] }); for (const y of [-.34, -.52]) c.tube([[-2.1, y, -1.1], [2.1, y, -1.1]], .055, y < -.4 ? CO : ST, { n: 4, m: 12 });
    lampB(this, l, c, -1.5, -.72, -.6); this.add(b.mesh(steel({ met: .42 }))); this.add(k.mesh(enamel({ met: .45 }))); this.add(c.mesh(chrome())); this.add(l.mesh(lite({ vc: true, em: '#ffb060', emi: 2.0 }), false));
    for (let i = 0; i < 6; i++) { const p = plate(.34, .17, i % 2 ? 'ACID' : 'DANGER', i % 2 ? '#e8e0c8' : '#e0b23a'); p.position.set(-1.72 + i * .69, Y + .48, .30); this.add(p); (this.tags ??= []).push([p, Y + .48]); }
    this.pt = [this.pt[0], { x: -.6, y: -1.0, z: .8, c: '#ffb46a', i: 1.35, k: .3 }];
  }
  reset() { super.reset(); this.wh.forEach((w, i) => { w.rotation.z = .3 * i; w.scale.setScalar(1); }); this.wc.userData.lever.rotation.set(0, 0, -.35); this.wc.position.set(0, 0, -.42); this.wc.rotation.set(0, 0, 0); this.wc.visible = this.gauge.visible = true; this.gv = { v: .1 }; this.sunK = 1; for (const p of [this.puff, this.drop, this.bub, this.spark]) { p.begin(); p.end(); } }
  commit(cam, t, h) { this.gauge.userData.draw({ labels: ['0', '100', '200', '300'], unit: 'FEET', t, ...this.gv }); super.commit(cam, t, h); }
}
export function book() { const r = new THREE.Group(), b = new Build(); b.rbox(1.02, 1.32, .16, .03, '#a83d38'); b.box(.98, 1.27, .13, '#f3ead2', { p: [.035, 0, 0] }); const c = new Build(); for (const [x, y] of [[-.47, .61], [.47, .61], [-.47, -.61], [.47, -.61]]) c.rbox(.12, .12, .19, .02, BR, { p: [x, y, 0] }); const d = decal(.98, 1.28, (g, w, h) => { g.fillStyle = '#a83d38'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f0c65a'; g.lineWidth = w * .02; g.strokeRect(w * .07, w * .07, w * .86, h - w * .14); g.fillStyle = '#ffe3a0'; g.textAlign = 'center'; g.font = `900 ${w * .155}px Montserrat`; g.fillText('TOILET', w / 2, h * .27); g.font = `800 ${w * .10}px Montserrat`; g.fillText('INSTRUCTIONS', w / 2, h * .37); g.font = `400 ${w * .07}px Elite`; g.fillText('Read BEFORE use', w / 2, h * .86); g.lineWidth = w * .03; g.beginPath(); g.ellipse(w / 2, h * .57, w * .17, w * .11, 0, 0, 7); g.stroke(); g.beginPath(); g.moveTo(w * .36, h * .6); g.quadraticCurveTo(w * .42, h * .72, w * .46, h * .75); g.lineTo(w * .56, h * .75); g.quadraticCurveTo(w * .6, h * .7, w * .64, h * .6); g.stroke(); }, 700, { transparent: false }); d.position.z = .092; r.add(b.mesh(enamel({ met: .2 })), c.mesh(chrome()), d); return r; }

// ---- pressure hull corridor: control room, or engine room with two diesels
export class Tube extends Set3 {
  constructor(kind) { Tube.kind = kind; super(kind, 'hull', { R: 8 }); this.fk = 1.22; this.ly = .12; }
  build() {
    const E = Tube.kind === 'eng', b = new Build(), c = new Build(), l = new Build(), f = new Build(), R = 2.35, CY = 1.25; this.kind = Tube.kind; this.pt = [{ x: 0, y: 3.1, z: .6, c: '#ffd9a0', i: 1.6, k: .22 }, { x: 0, y: 2.6, z: -5, c: E ? '#ffb060' : '#ffcf90', i: 1.4, k: .25 }];
    const sh = new THREE.CylinderGeometry(R, R, 15, 40, 12, true, 0, PI * 2).rotateX(PI / 2); { const n = sh.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i)); const ix = sh.index.array; for (let i = 0; i < ix.length; i += 3) { const q = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = q; } } b.add(sh, '#9fadb2', { p: [0, CY, -1.5] });
    for (let i = 0; i < 12; i++) c.tor(R - .05, .055, '#b6c2c7', { p: [0, CY, 4.6 - i * 1.05], n: 48, m: 8 });
    f.box(2.7, .1, 14, '#8d989c', { p: [0, -.05, -1.5], uv: 1.3 }); const T = new THREE.TorusGeometry(.62, .1, 12, 40), bz = -7.4;
    b.add(new THREE.RingGeometry(.62, R, 48), '#93a1a7', { p: [0, CY, bz] }); c.add(T, ST, { p: [0, CY, bz + .04] }); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; c.sph(.035, BR, { p: [Math.cos(a) * .84, CY + Math.sin(a) * .84, bz + .03], n: 8, m: 6 }); } l.cyl(.6, .6, .02, '#ffcf90', { p: [0, CY, bz - 1.6], r: [PI / 2, 0, 0], n: 30 });
    const P = (x, y, r, col) => c.tube([[x, y, 5], [x, y, bz]], r, col, { n: 8, m: 12 });
    P(-1.35, 2.72, .07, CO); P(-1.12, 2.93, .05, ST); P(-1.55, 2.5, .05, BR); P(1.3, 2.76, .06, BR); P(1.08, 2.98, .08, CO); P(1.52, 2.52, .05, ST); P(.0, 3.42, .09, ST);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { if (E && i > 3) continue; const z = 2.2 - i * 2; lampB(this, l, c, s * .55, 3.18, z); }
    if (!E) {
      for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const z = 2.6 - i * 1.55; wheelB(c, s * 1.86, 1.55 + (i % 2) * .5, z, .2, i % 3 === 0 ? '#d8433a' : i % 3 === 1 ? BR : '#4fa45c', { r: [0, s * -PI / 2, 0] }); c.cyl(.05, .05, .4, ST, { p: [s * 2.0, 1.55 + (i % 2) * .5, z], r: [0, 0, PI / 2] }); c.rbox(.34, .5, .62, .05, '#8e9ba1', { p: [s * 1.9, .8, z] }); c.cyl(.12, .12, .05, BR, { p: [s * 1.71, .9, z - .12], r: [0, 0, PI / 2], n: 20 }); }
      for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { c.cyl(.15, .15, .05, BR, { p: [s * 1.72, 2.12 + (i % 2) * .1, 1.7 - i * 1.4], r: [0, 0, PI / 2 - s * .3], n: 22 }); l.cyl(.12, .12, .056, '#f7ecd0', { p: [s * 1.715, 2.12 + (i % 2) * .1, 1.7 - i * 1.4], r: [0, 0, PI / 2 - s * .3], n: 22 }); }
      this.peri = new THREE.Group(); const p = new Build(); p.cyl(.13, .13, 4, ST, { p: [0, 2.0, 0], n: 28 }); p.cyl(.2, .2, .5, BR, { p: [0, 1.5, 0], n: 28 }); for (const s of [-1, 1]) { p.cyl(.03, .03, .36, ST, { p: [s * .34, 1.42, .04], r: [0, 0, PI / 2] }); p.cyl(.045, .045, .2, '#33383b', { p: [s * .5, 1.42, .04], r: [0, 0, PI / 2] }); p.cyl(.05, .06, .16, DK, { p: [s * .085, 1.62, .24], r: [PI / 2, 0, 0] }); } p.rbox(.36, .24, .2, .05, ST, { p: [0, 1.62, .13] }); this.peri.add(p.mesh(chrome())); this.prop(this.peri);
      this.gauge = dial(.44, dialFace, '#8a2f2c'); this.gauge.children[0].material = chrome(); this.prop(this.gauge); this.gv = {};
    } else {
      const RC = '#4d6a5c'; this.rk = [];
      for (const s of [-1, 1]) { b.rbox(.9, 1.15, 10, .06, RC, { p: [s * 1.62, .6, -2.2] }); for (let i = 0; i < 9; i++) { const z = 2.1 - i * 1.02; c.rbox(.6, .42, .74, .06, ST, { p: [s * 1.52, 1.36, z] }); c.cyl(.19, .19, .1, BR, { p: [s * 1.52, 1.6, z], n: 24 }); for (let k = 0; k < 6; k++) c.sph(.025, ST, { p: [s * 1.52 + Math.cos(k * 1.047) * .15, 1.665, z + Math.sin(k * 1.047) * .15], n: 8, m: 6 }); c.tube([[s * 1.2, 1.3, z + .3], [s * 1.12, 1.6, z + .3], [s * 1.3, 2.05, z + .3], [s * 1.6, 2.25, z + .3]], .05, CO, { n: 14, m: 10 }); c.cyl(.13, .13, .05, BR, { p: [s * 1.15, .78, z], r: [0, 0, PI / 2], n: 22 }); } c.tube([[s * 1.62, 2.3, 3], [s * 1.62, 2.3, -7.3]], .13, ST, { n: 6, m: 14 });
        const im = new Build(); im.cyl(.03, .03, .5, ST, { p: [0, 0, 0], n: 10 }); im.rbox(.34, .07, .1, .02, ST, { p: [-s * .06, .26, 0] }); const geo = im.geo(); for (let i = 0; i < 9; i++) { const m = new THREE.Mesh(geo, this.cm ??= chrome()); m.position.set(s * 1.28, 1.62, 2.1 - i * 1.02 - .28); m.userData.i = i + (s > 0 ? 4.5 : 0); this.add(m); this.rk.push(m); } }
    }
    this.add(b.mesh(steel({ met: .45 }), false)); this.add(c.mesh(chrome())); this.add(l.mesh(lite({ vc: true, em: '#ffd9a0', emi: 1.9 }), false)); const [cv, g] = canvas(512); g.fillStyle = '#b9c0c2'; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { g.save(); g.translate(i * 64 + 32, j * 64 + 32); g.rotate((i + j) % 2 ? .78 : -.78); g.fillStyle = '#6a7376'; g.beginPath(); g.ellipse(2, 3, 22, 7, 0, 0, 7); g.fill(); g.fillStyle = '#f2f6f7'; g.beginPath(); g.ellipse(0, 0, 21, 6, 0, 0, 7); g.fill(); g.restore(); } this.add(f.mesh(lite({ vc: true, map: tex(cv, 1), met: .55, wob: .03, spec: 1, shin: 60 })));
    this.puff = new Puffs(420); this.drop = new Puffs(300, false, 'drop'); this.spark = new Puffs(24, true, 'spark'); this.spark.mesh.renderOrder = 9; this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh); for (const k of ['capt', 'spec', 'sail', 'sail2', 'sail3', 'sail4']) this[k] = this.actor(k);
  }
  reset() { super.reset(); for (const p of [this.puff, this.drop, this.spark]) { p.begin(); p.end(); } if (this.peri) this.peri.position.set(0, 0, -2.4); }
  commit(cam, t, h) { if (this.gauge?.visible) this.gauge.userData.draw({ labels: ['0', '100', '200', '300'], unit: 'FEET', t, ...this.gv }); this.rk?.forEach(m => { m.position.y = 1.62 + Math.max(0, Math.sin(t * 15 + m.userData.i * 2.1)) * .09; }); super.commit(cam, t, h); }
}
// ---- interrogation room: green lamp, typewriter, report
export class Room extends Set3 {
  constructor() { super('room', 'room', { R: 7, pt: 1, sp: 1.0, fill: .7, env: { s: '#5a5044', h: '#ffe2a8', kh: .7, g: '#3a2a20', b: .8 } }); }
  build() {
    this.pt = [{ x: 0, y: 2.7, z: .4, c: '#ffd08a', i: 2.1, k: .35 }]; roomShell(this.scene, { w: 6.4, d: 6, h: 4, wall: '#8a9484', wains: '#5a4436', floor: ['#8a7a62', '#5e4c3e'], planks: 1 });
    poster(this.scene, 0, 2.55, -2.9, 1.5, 1.7, (g, w, h) => { g.fillStyle = '#9fc4cf'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 2; for (let i = 1; i < 6; i++) { g.beginPath(); g.moveTo(i * w / 6, 0); g.lineTo(i * w / 6, h); g.moveTo(0, i * h / 6); g.lineTo(w, i * h / 6); g.stroke(); } g.beginPath(); [[.18, .02], [.3, .06], [.26, .16], [.42, .14], [.56, .2], [.5, .3], [.64, .3], [.70, .36], [.62, .5], [.52, .62], [.6, .72], [.62, .9], [.7, 1.02], [.2, 1.02], [.26, .8], [.18, .66], [.24, .5], [.1, .36], [.18, .2]].forEach(([x, y], i) => i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h)); g.closePath(); g.fillStyle = '#e6d6a0'; g.fill(); g.strokeStyle = INK; g.lineWidth = 5; g.stroke(); g.fillStyle = INK; g.font = `900 ${w * .07}px Montserrat`; g.textAlign = 'center'; g.fillText('SCOTLAND', w * .40, h * .42); g.strokeStyle = '#c8372e'; g.lineWidth = 9; g.beginPath(); g.moveTo(w * .78, h * .30); g.lineTo(w * .87, h * .38); g.moveTo(w * .87, h * .30); g.lineTo(w * .78, h * .38); g.stroke(); }, 0);
    const b = new Build(), c = new Build(); b.rbox(2.3, .1, 1.05, .03, '#8a5a38', { p: [0, .95, .3] }); for (const s of [-1, 1]) b.box(.6, .9, .9, '#6a4530', { p: [s * .8, .45, .3] }); b.box(2.1, .55, .06, '#7a5038', { p: [0, .62, .8] }); this.desk = this.prop(b.mesh(enamel({ map: 'wood', met: .15, spec: .5 })));
    c.lathe([[0, .0], [.2, 0], [.2, .03], [.04, .07], [.03, .5]], BR, { p: [-.8, 1.0, .1], n: 28 }); c.lathe([[.05, .72], [.14, .7], [.3, .46], [.28, .46], [.12, .66]], '#3f8a62', { p: [-.8, 1.0, .1], n: 30 }); c.cyl(.045, .045, .3, BR, { p: [-.8, 1.6, .1] }); this.lamp = this.prop(c.mesh(chrome({ met: .7, side: THREE.DoubleSide })));
    for (const k of ['capt', 'brit']) this[k] = this.actor(k); this.brit2 = this.actor({ ...SPECS.brit, mus: null, star: false, style: 'jacket', glasses: true }); this.spark = new Puffs(12, true, 'spark'); this.scene.add(this.spark.mesh);
    this.doc = this.prop(new THREE.Group()); const d = decal(1.7, 2.3, (g, w, h) => { g.fillStyle = '#f4ead0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(90,60,30,.35)'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = INK; g.textAlign = 'center'; g.font = `900 ${w * .105}px Montserrat`; g.fillText('REPORT', w / 2, h * .11); g.font = `400 ${w * .062}px Elite`; g.fillText('U-1206  ·  April 1945', w / 2, h * .175); g.fillRect(w * .1, h * .205, w * .8, 4); g.textAlign = 'left'; g.font = `400 ${w * .068}px Elite`; ['I was in the', 'ENGINE ROOM,', 'helping repair', 'a diesel engine.'].forEach((s, i) => g.fillText(s, w * .13, h * (.30 + i * .072))); g.font = `400 ${w * .055}px Elite`; g.fillStyle = '#6a5a4a'; ['A leak was reported', 'from the toilet...'].forEach((s, i) => g.fillText(s, w * .13, h * (.64 + i * .06))); g.fillStyle = 'rgba(200,55,46,.85)'; g.save(); g.translate(w * .66, h * .86); g.rotate(-.12); g.strokeStyle = 'rgba(200,55,46,.85)'; g.lineWidth = 8; g.strokeRect(-w * .24, -h * .045, w * .48, h * .075); g.font = `900 ${w * .07}px Montserrat`; g.textAlign = 'center'; g.fillText('SUMMARY', 0, h * .017); g.restore(); }, 900, { transparent: false }); this.doc.add(d);
  }
  reset() { super.reset(); this.spark.begin(); this.spark.end(); }
}
