// Unsinkable Sam: new models — Bismarck, HMS Ark Royal, the ship's cat, a plank, Gibraltar rock.
import { THREE, Build, mat, lite, V, C, clamp, lerp, sm, rng, decal, canvas, tex, skyDome, Puffs } from './engine.js';
import { loft } from './sub.js';
import { SPECS, INK } from './actor.js';
const PI = Math.PI;
const steel = (o = {}) => lite({ vc: true, map: 'hull', met: .70, wob: .03, rgh: .22, spec: 1.3, shin: 70, ...o });
const dull = (o = {}) => mat({ vc: true, map: 'grunge', rough: .62, ...o });
const paint = (b, fn) => { for (const g of b.g) { const P = g.attributes.position, N = g.attributes.normal, K = g.attributes.color; for (let i = 0; i < P.count; i++) { const c = fn(P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); if (c) K.setXYZ(i, c.r, c.g, c.b); } } return b; };

// ---------------------------------------------------------------- hull helper
function hull(seed, L, B, deckY, keelY, o = {}) {
  const b = new Build();
  const g = loft(48, u => {
    const z = L / 2 - u * L, t = u;
    const w = t < .14 ? .16 + Math.pow(t / .14, .8) * (B - .16) : t < .70 ? B : B - Math.pow((t - .70) / .30, 1.35) * (B * .62);
    const deck = deckY + (t < .10 ? (.10 - t) / .10 * .9 : 0) - (t > .93 ? (t - .93) / .07 * .5 : 0);
    const keel = keelY + (t < .06 ? (.06 - t) / .06 * 1.0 : 0) + (t > .95 ? (t - .95) / .05 * .7 : 0);
    return { x: 0, y: (deck + keel) / 2, z, w, h: (deck - keel) / 2, e: 1.55 + t * 1.15 };
  }, 24);
  { const P = g.attributes.position, N = g.attributes.normal;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const d = (o.wob ?? .014) * (Math.sin(z * 1.9 + y * 3.3) * Math.sin(x * 3.9 + z * 1.1) + .55 * Math.sin(z * 5.9 - y * 2.1));
      P.setXYZ(i, x + N.getX(i) * d, y + N.getY(i) * d, z + N.getZ(i) * d);
    }
    g.computeVertexNormals(); }
  b.add(g, o.col ?? '#7e8890');
  paint(b, (x, y) => y < -.9 ? C('#6d3128') : y < -.5 ? C('#20272d') : null);
  b.box(B * 2 - .3, .16, L * .93, o.deckCol ?? '#3b444c', { p: [0, deckY + .05, 0], uv: .55 });
  for (const s of [-1, 1]) b.box(.13, .5, L * .82, o.railCol ?? '#8b959d', { p: [s * (B - .12), deckY + .34, 0] });
  // open stanchion railing above the bulwark — reads against the sea and gives the deck depth
  const RC = o.railCol ?? '#93a0a8';
  for (const s of [-1, 1]) {
    for (let z = -L * .40; z <= L * .40; z += 2.6) b.cyl(.05, .055, 1.0, RC, { p: [s * (B - .16), deckY + 1.0, z], n: 6 });
    b.box(.075, .075, L * .81, RC, { p: [s * (B - .16), deckY + 1.5, 0] });
    b.box(.05, .05, L * .81, RC, { p: [s * (B - .16), deckY + 1.22, 0] });
  }
  return { b, g };
}
const turret = (b, x, y, z, ry, col = '#808a92', big = 1) => {
  b.cyl(1.05 * big, 1.2 * big, .55 * big, col, { p: [x, y + .27 * big, z], n: 18, r: [0, ry, 0] });
  b.box(2.0 * big, .55 * big, 2.4 * big, col, { p: [x, y + .55 * big, z], r: [0, ry, 0], uv: .4 });
  b.box(2.05 * big, .12 * big, 2.44 * big, '#31393f', { p: [x, y + .84 * big, z], r: [0, ry, 0] });
  for (const s of [-.42, .42]) {
    b.cyl(.13 * big, .16 * big, 3.0 * big, '#6c757c', { p: [x + Math.cos(ry) * s * big * 1.2 + Math.sin(ry) * 1.4 * big, y + .55 * big, z - Math.cos(ry) * 1.4 * big + Math.sin(ry) * s * big * 1.2], r: [PI / 2, 0, 0], n: 10 });
  }
};

// ---------------------------------------------------------------- Bismarck
export function bismarck() {
  const root = new THREE.Group();
  const { b } = hull(911, 70, 6.4, 3.4, -2.2, { col: '#5b6670', wob: .015, deckCol: '#7c8488' });
  const D = 3.4;                                   // deck height
  b.box(6.9, .55, 38, '#6d7780', { p: [0, D + .2, 1], uv: .4 });        // armoured deck strake
  // --- four twin 38 cm turrets
  for (const [z, ry] of [[20.5, 0], [13.0, 0], [-16.0, PI], [-23.0, PI]]) {
    b.cyl(1.95, 2.05, .7, '#39424a', { p: [0, D + .35, z], n: 16 });
    turret(b, 0, D + .70, z, ry, '#5d6871', 1.45);
  }
  // --- forward superstructure / bridge tower
  b.box(5.6, 2.4, 7.4, '#57626b', { p: [0, D + 1.4, 7.2], uv: .4 });
  b.box(4.6, 2.0, 4.8, '#5d6871', { p: [0, D + 3.6, 7.9], uv: .4 });
  b.box(3.5, 1.7, 3.5, '#616c75', { p: [0, D + 5.4, 8.2], uv: .4 });
  b.box(3.54, .62, 3.54, '#141d25', { p: [0, D + 5.55, 8.2] });          // bridge windows
  b.cyl(.85, 1.15, 1.9, '#5d6871', { p: [0, D + 7.1, 8.2], n: 14 });
  b.cyl(.5, .6, .5, '#39424a', { p: [0, D + 8.3, 8.2], n: 12 });
  b.cyl(.13, .19, 4.6, '#5d6871', { p: [0, D + 10.8, 8.2], n: 8 });      // mast
  b.box(3.4, .1, .1, '#5d6871', { p: [0, D + 12.4, 8.2] });
  b.box(2.4, .09, .09, '#5d6871', { p: [0, D + 11.2, 8.2] });
  b.cyl(1.6, 1.8, .55, '#4e5962', { p: [0, D + 1.9, 11.6], n: 16 });     // rangefinder
  b.box(2.8, .8, 1.3, '#4e5962', { p: [0, D + 2.4, 11.6], uv: .4 });
  // --- two funnels with caps
  for (const z of [-1.5, -9.5]) {
    b.cyl(1.15, 1.45, 4.8, '#5a656e', { p: [0, D + 2.6, z], r: [-.05, 0, 0], n: 18 });
    b.cyl(1.12, 1.22, .6, '#1b2229', { p: [0, D + 4.9, z - .14], r: [-.05, 0, 0], n: 18 });
    b.cyl(1.5, 1.55, .35, '#4e5962', { p: [0, D + .25, z], n: 18 });
  }
  // --- secondary 15 cm mounts, AA, boats, crane
  for (const [x, z] of [[2.7, 4], [-2.7, 4], [2.7, -4], [-2.7, -4], [2.7, 10.5], [-2.7, 10.5]]) {
    b.cyl(.6, .68, .55, '#57626b', { p: [x, D + .45, z], n: 12 });
    b.box(.9, .35, 1.3, '#4e5962', { p: [x, D + .8, z], r: [0, x > 0 ? -.3 : .3, 0] });
  }
  for (let i = 0; i < 10; i++) b.cyl(.13, .15, .55, '#4e5962', { p: [(i % 2 ? 1 : -1) * 2.2, D + .45, 15 + (i >> 1) * 2.4], n: 8 });
  for (const sx of [-1, 1]) b.rbox(1.6, .6, 4.4, .22, '#b6b0a2', { p: [sx * 3.2, D + .7, -3] });
  b.cyl(.1, .12, 4.6, '#57626b', { p: [2.5, D + 2.6, -13.5], n: 6 });
  b.box(.13, .13, 5.6, '#57626b', { p: [2.5, D + 4.9, -15.8], r: [.45, 0, 0] });
  root.add(b.mesh(mat({ vc: true, map: 'steel', rough: .52, metal: .34 })));
  root.userData.yOff = 0;
  return root;
}

// ---------------------------------------------------------------- HMS Ark Royal (carrier)
export function carrier() {
  const root = new THREE.Group();
  const { b } = hull(313, 62, 7.2, 3.9, -2.3, { col: '#5f6a73', deckCol: '#353d44' });
  const D = 3.9;
  // flight deck: wide slab overhanging bow and stern
  b.box(9.6, .38, 68, '#4d545b', { p: [0, D + .42, 0], uv: .35 });
  b.box(9.8, .12, 68.4, '#454c52', { p: [0, D + .62, 0] });
  for (const sx of [-1, 1]) b.box(.12, .42, 66, '#8b959d', { p: [sx * 4.85, D + .78, 0] });
  for (let z = -30; z < 32; z += 8) b.box(.55, .03, 4.6, '#e8e4d8', { p: [0, D + .70, z] });
  b.box(2.7, .03, 66, '#3a4045', { p: [0, D + .69, 0] });
  // island (starboard), funnel, mast
  b.box(2.7, 3.2, 13, '#5c666e', { p: [3.0, D + 2.1, 6], uv: .4 });
  b.box(2.3, 1.7, 6.4, '#616b73', { p: [3.0, D + 4.5, 8], uv: .4 });
  b.box(2.34, .62, 6.44, '#151e25', { p: [3.0, D + 4.7, 8] });
  b.cyl(.6, .75, 2.8, '#5c666e', { p: [3.0, D + 6.6, 7], n: 12 });
  b.cyl(.58, .62, .45, '#1b2229', { p: [3.0, D + 8.2, 7], n: 12 });
  b.cyl(.11, .14, 5.6, '#5c666e', { p: [3.0, D + 10.4, 6.6], n: 8 });
  b.box(3.4, .09, .09, '#5c666e', { p: [3.0, D + 12.6, 6.6] });
  for (const z of [-6, 2]) b.box(9.44, 1.5, 3.4, '#22282e', { p: [0, D + .55, z] });
  for (const [x, z, ry] of [[-1.4, -20, .2], [1.6, -26, -.15], [-1.0, -32, .35]]) plane(b, x, D + .72, z, ry);
  root.add(b.mesh(mat({ vc: true, map: 'steel', rough: .52, metal: .34 })));
  root.userData.yOff = 0;
  return root;
}
function plane(b, x, y, z, ry) {
  b.rbox(1.1, .8, 3.4, .35, '#6d7a80', { p: [x, y + .55, z], r: [0, ry, 0] });
  b.box(8.2, .1, 1.5, '#78858c', { p: [x, y + 1.0, z], r: [0, ry, 0] });
  b.box(3.0, .09, .9, '#78858c', { p: [x, y + .6, z], r: [0, ry, 0] });
  b.box(.12, 1.3, .75, '#78858c', { p: [x, y + .95, z], r: [0, ry, 0] });
}

// ---------------------------------------------------------------- the cat (tuxedo)
export function cat(o = {}) {
  const root = new THREE.Group();
  const BK = o.body ?? '#2b2a30', WH = o.white ?? '#f2ece0', PK = '#d98f8f';
  const b = new Build(), w = new Build(), p = new Build();
  // body + haunches
  b.sph(.30, BK, { p: [0, .34, -.02], s: [1, .96, 1.55], n: 22 });
  b.sph(.19, BK, { p: [0, .30, -.30], s: [1.15, 1, 1], n: 18 });
  b.sph(.26, BK, { p: [0, .60, .24], s: [1, .94, .96], n: 22 });         // head
  b.sph(.16, BK, { p: [0, .52, .40], s: [1.12, .95, .8], n: 16 });       // cheeks
  // tuxedo
  w.sph(.22, WH, { p: [0, .30, .20], s: [.92, 1.05, 1.0], n: 20 });      // chest
  w.sph(.13, WH, { p: [0, .50, .48], s: [1.25, .92, .9], n: 18 });       // muzzle
  for (const s of [-1, 1]) w.sph(.085, WH, { p: [s * .115, .12, .22], s: [1, .72, 1.25], n: 12 }); // front paws
  for (const s of [-1, 1]) w.sph(.09, WH, { p: [s * .125, .12, -.24], s: [1, .7, 1.2], n: 12 });   // rear paws
  // legs
  for (const s of [-1, 1]) for (const z of [.2, -.26]) b.cyl(.055, .07, .2, WH, { p: [s * .12, .12, z], n: 10 });
  // ears
  const ears = [];
  for (const s of [-1, 1]) {
    b.cyl(.004, .105, .19, BK, { p: [s * .135, .80, .22], r: [0, 0, s * .28], n: 8 });
    p.cyl(.003, .062, .12, PK, { p: [s * .135, .79, .245], r: [0, 0, s * .28], n: 7 });
    ears.push([s * .135, .80, .22]);
  }
  // eyes: white almond + amber iris + pupil + highlight
  for (const s of [-1, 1]) {
    w.sph(.055, WH, { p: [s * .088, .645, .435], s: [1, 1.15, .55], n: 14 });
    p.sph(.036, '#e0a53a', { p: [s * .088, .643, .468], s: [1, 1.12, .5], n: 12 });
    p.sph(.022, '#16151a', { p: [s * .088, .643, .487], s: [1, 1.25, .45], n: 10 });
    w.sph(.008, '#ffffff', { p: [s * .078, .662, .500], n: 6 });
  }
  // nose, mouth line, whiskers
  p.sph(.028, PK, { p: [0, .555, .525], s: [1.1, .85, .7], n: 10 });
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++)
    b.cyl(.004, .004, .16, '#efe9dd', { p: [s * .16, .50 + i * .018, .49], r: [0, s * .35, s * (1.42 - i * .1)], n: 4 });
  // tail
  const tail = new THREE.Group();
  const tb = new Build();
  tb.tube([[0, 0, 0], [0, .12, -.16], [0, .34, -.22], [0, .52, -.14], [0, .60, .02]], .038, BK, { n: 10 });
  tb.sph(.04, BK, { p: [0, .60, .02], n: 8 });
  tail.add(tb.mesh(dull({ map: 'canvas', rough: .96 }))); tail.position.set(0, .40, -.42); root.add(tail);
  const m = dull({ map: 'canvas', rough: .96 });
  root.add(b.mesh(m), w.mesh(m), p.mesh(dull({ rough: .5 })));
  root.userData = { tail, ears, head: null };
  root.scale.setScalar(o.s ?? 1);
  root.userData.tail0 = tail.rotation.clone();
  return root;
}

// ---------------------------------------------------------------- plank / driftwood
export function plank(o = {}) {
  const b = new Build();
  b.box(1.9, .13, .58, '#7a6144', { p: [0, 0, 0], r: [0, .1, .02] });
  b.box(1.7, .05, .42, '#8b7150', { p: [.05, .07, 0], r: [0, .1, .02] });
  b.box(.34, .09, .5, '#5e4a33', { p: [-.8, .02, .02], r: [0, .1, -.05] });
  b.cyl(.02, .02, .1, '#4a3a28', { p: [.6, .09, .1], n: 6 });
  b.ao(0, .06, .4);
  return b.mesh(mat({ vc: true, map: 'wood', rough: .92 }));
}

// ---------------------------------------------------------------- Rock of Gibraltar + town
export function gibraltar() {
  const root = new THREE.Group(), b = new Build(), r = rng(77);
  // rock mass: stacked lofted slabs, jagged top
  const N = 26, P = [], I = [];
  for (let i = 0; i <= N; i++) {
    const u = i / N, y = u * 26;
    const rad = 17 * Math.pow(1 - u, .55) + 2.5;
    const seg = 22;
    for (let j = 0; j < seg; j++) {
      const a = j / seg * PI * 2;
      const jag = 1 + .16 * Math.sin(a * 5 + u * 9) + .1 * Math.sin(a * 11 - u * 6) + .07 * r();
      P.push(Math.cos(a) * rad * jag * .8, y, Math.sin(a) * rad * jag);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < 22; j++) {
    const a = i * 22 + j, c = i * 22 + (j + 1) % 22; I.push(a, c, a + 22, c, c + 22, a + 22);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  b.add(g, '#9d9689');
  // town strip along the base
  for (let i = 0; i < 26; i++) {
    const x = -14 + i * 1.15, h = 1.6 + r() * 2.4, z = 8 + r() * 2;
    b.box(1.0, h, 1.4, ['#e6dcc6', '#d9cdb4', '#cbbfa6'][i % 3], { p: [x, h / 2, z], r: [0, r() * .2, 0], uv: .35 });
    b.box(1.04, .12, 1.44, '#8a6b4a', { p: [x, h, z], r: [0, r() * .2, 0] });
  }
  // lighthouse at the tip
  b.cyl(.5, .8, 4.4, '#f0ece0', { p: [6.5, 2.2, 6], n: 12 });
  b.cyl(.55, .55, .5, '#5a5f66', { p: [6.5, 4.6, 6], n: 12 });
  b.sph(.42, '#ffe9a8', { p: [6.5, 4.75, 6], n: 12 });
  root.add(b.mesh(mat({ vc: true, map: 'stone', kind: 'lam', rough: .95 })));
  return root;
}

// ---------------------------------------------------------------- drifting smoke / fire helper
export function fire(S, x, y, z, k, n = 40) {
  S.puff.begin();
  for (let i = 0; i < n; i++) {
    const u = (k * .5 + i / n) % 1, a = (i * 2.399) % (PI * 2), rr = .4 + u * 3.2;
    const col = i % 3 ? '#ff8a3c' : '#ffd27a';
    S.puff.put(x + Math.cos(a) * rr * .5, y + u * 5.5, z + Math.sin(a) * rr * .5, .9 + u * 2.2, col, (1 - u) * .8, a);
  }
  S.puff.end();
}
