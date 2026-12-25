// Unsinkable Sam — shot list, sets, cameras.
import { Set3, clamp, lerp, sm, L2 } from './base.js';
import { THREE, Build, mat, lite, V, C, skyDome, Puffs, decal, canvas, tex, rng, lerp as L } from './engine.js';
import { destroyer, ocean } from './sub.js';
import { roomShell, glow } from './sets.js';
import { bismarck, carrier, cat, plank, gibraltar } from './sam.js';
import WORDS from '../data/words.json';

const PI = Math.PI, TAU = PI * 2;
export const DUR = 90.2;
const w = i => WORDS[i]?.s ?? 0;
const e_ = i => WORDS[i]?.e ?? 0;
const mv = (a, b, o = {}) => (u) => ({ p: [L(a.p[0], b.p[0], u), L(a.p[1], b.p[1], u), L(a.p[2], b.p[2], u)], l: [L(a.l[0], b.l[0], u), L(a.l[1], b.l[1], u), L(a.l[2], b.l[2], u)], f: L(a.f ?? 38, b.f ?? a.f ?? 38, u), ...o });
const SKY = { top: '#1e4c86', mid: '#4d80ad', hor: '#a8c4d2', cloud: '#f3f1e8', cshade: '#6d88a4', n: 22, seed: 14, cy: .5 };
const SKY_G = { top: '#2570b0', mid: '#79aecf', hor: '#dfe3dc', cloud: '#fff8ea', cshade: '#a9b0ad', n: 16, seed: 21, cy: .52 };
const SKY_D = { top: '#243a5e', mid: '#6d7f9c', hor: '#d8b394', cloud: '#f0e2d2', cshade: '#8a7f92', n: 20, seed: 31, cy: .5 };

// ------------------------------------------------------------------ labels
const pill = (g, txt, k, y, s = 64) => {
  if (k <= 0) return; g.save(); g.globalAlpha = clamp(k); g.font = `900 ${s}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(txt).width + s * 1.2, h = s * 1.55;
  g.fillStyle = '#141d33'; g.beginPath(); g.roundRect(540 - tw / 2, y - h / 2, tw, h, h / 2); g.fill();
  g.strokeStyle = '#f6c65a'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff3d6'; g.fillText(txt, 540, y + 4); g.restore();
};
const near = (t, a, d = .45) => clamp((t - a) / .18) * clamp((a + d - t) / .2);

// ------------------------------------------------------------------ Atlantic set
class Atl extends Set3 {
  constructor() { super('atl', 'sea', { R: 110 }); }
  build() {
    this.add(skyDome(SKY));
    this.sea = this.add(ocean({ deep: '#0b3044', shal: '#3b7f88' }));
    this.bis = this.prop(bismarck());
    this.des = this.prop(destroyer());
    this.car = this.prop(carrier());
    this.plk = this.prop(plank());
    this.kit = this.prop(cat({ s: 1 }));
    this.cat2 = this.prop(cat({ s: 1 }));
    this.puff = new Puffs(700); this.drop = new Puffs(700, false, 'drop'); this.spark = new Puffs(40, true, 'spark');
    this.scene.add(this.puff.mesh, this.drop.mesh, this.spark.mesh);
    this.sail = [0, 1, 2, 3].map(i => this.actor(['sail', 'sail2', 'sail3', 'sail4'][i]));
  }
  place(s, x, y, z, ry, o = {}) {
    s.visible = true; s.position.set(x, y + (s.userData.yOff ?? 0), z);
    s.rotation.set(o.pitch ?? 0, ry, o.roll ?? 0, 'YXZ'); s.updateMatrixWorld(true); return s;
  }
  sea_(x, z, ry, o = {}) { const u = this.sea.userData.u; u.uS.value.set(x, z, Math.cos(ry), Math.sin(ry)); u.uF.value = o.foam ?? 1; u.uW.value = o.wake ?? 1; }
  reset() { super.reset(); const u = this.sea.userData.u; u.uF.value = 0; u.uW.value = 0; for (const p of [this.puff, this.drop, this.spark]) { p.begin(); p.end(); } }
}

// ------------------------------------------------------------------ Gibraltar
class Gib extends Set3 {
  constructor() { super('gib', 'gold', { R: 70 }); }
  build() {
    this.add(skyDome(SKY_G));
    this.sea = this.add(ocean({ deep: '#14586a', shal: '#4f9aa0' }));
    this.rock = this.add(gibraltar()); this.rock.position.set(-4, 0, -44); this.rock.scale.setScalar(1.25);
    const q = new Build();
    q.box(46, 4.0, 40, '#cfc4ae', { p: [0, 1.4, 14], uv: .4 });          // quay, top y 3.4
    q.box(46.6, .5, 40.6, '#b8ab92', { p: [0, 3.65, 14] });
    for (let i = 0; i < 8; i++) q.cyl(.26, .32, .8, '#3c4248', { p: [-18 + i * 5, 4.0, 32], n: 10 });
    // town at the foot of the rock
    for (let i = 0; i < 7; i++) {
      const w = 3.4 + (i % 3) * .7, h = 4.2 + (i % 4) * 1.4, x = 7.5 + i * 3.6;
      q.box(w, h, 4.2, ['#efe6d2', '#e6dcc6', '#d9cdb4'][i % 3], { p: [x, 3.9 + h / 2, 9], uv: .35 });
      q.box(w + .4, .5, 4.6, '#a8794f', { p: [x, 3.9 + h + .2, 9] });
      for (let j = 0; j < 3; j++) q.box(.9, 1.3, .12, '#3d4a52', { p: [x - 1 + j, 3.9 + h * .55, 11.2] });
    }
    q.box(6.0, 5.4, 6.2, '#f4ecda', { p: [14, 6.1, 6], uv: .3 });         // lighthouse keepers' block
    q.cyl(.5, .7, 5.0, '#f0ece0', { p: [17.5, 5.9, 6], n: 12 });
    q.sph(.42, '#ffe9a8', { p: [17.5, 8.7, 6], n: 12 });
    this.add(q.mesh(mat({ vc: true, map: 'plaster', kind: 'lam' })));
    for (let i = 0; i < 5; i++) { const b = new Build(); b.cyl(.42, .52, 1.1, '#8a6a48', { p: [0, .55, 0], n: 12 }); const m = b.mesh(mat({ vc: true, map: 'wood' })); m.position.set(-8 + i * 4.6, 3.9, 24); this.add(m); }
    this.kit = this.prop(cat({ s: 1 }));
    this.puff = new Puffs(200); this.scene.add(this.puff.mesh);
  }
  reset() { super.reset(); this.puff.begin(); this.puff.end(); }
}

// ------------------------------------------------------------------ interiors: navy office, Belfast home, archive desk
class Room extends Set3 {
  constructor() { super('room', 'room', { R: 16 }); }
  build() {
    const S = this.scene;
    roomShell(S, { w: 9, d: 8, h: 4.6, wall: '#b9a58a', wains: '#4e3a2a', planks: 1, floor: ['#8a6a4a', '#6a4e36'], tile: .9 });
    // window with cold daylight
    const win = new Build();
    win.box(3.2, 2.4, .16, '#2a2a2e', { p: [0, 2.9, -7.6] });
    win.box(2.9, 2.1, .06, '#cfe4f0', { p: [0, 2.9, -7.6], em: '#cfe4f0', emi: .9 });
    for (const x of [-1.05, 0, 1.05]) win.box(.08, 2.1, .1, '#2a2a2e', { p: [x, 2.9, -7.55] });
    win.box(3.2, 2.4, .16, '#2a2a2e', { p: [0, 2.9, 7.6] });
    this.add(win.mesh(lite ? mat({ vc: true, map: 'wood', kind: 'lam' }) : mat({})));
    // desk
    const d = new Build();
    d.box(3.4, .12, 1.9, '#5a4432', { p: [0, 1.5, 2.2] });
    for (const s of [-1, 1]) for (const z of [1.4, 3.0]) d.box(.14, 1.5, .14, '#4a3826', { p: [s * 1.55, .75, z] });
    d.box(1.2, .05, .8, '#d9d2c2', { p: [-.5, 1.58, 2.1], r: [0, .12, 0] });   // papers
    d.box(1.1, .04, .7, '#e6dfcf', { p: [-.42, 1.64, 2.05], r: [0, .06, 0] });
    d.cyl(.06, .07, .36, '#2a3a52', { p: [.9, 1.7, 2.3], n: 8 });              // pen
    d.cyl(.34, .34, .1, '#8a6a3a', { p: [1.2, 1.62, 1.7], n: 16 });             // cup
    d.box(1.5, .5, 1.1, '#6a5a48', { p: [-3.2, .25, 1.2] });                    // crate
    d.box(.46, .6, .05, '#3a2c20', { p: [-.95, 1.88, 2.6], r: [-.2, -.3, 0] }); // framed photo
    d.box(.36, .5, .015, '#e8e0cc', { p: [-.95, 1.88, 2.63], r: [-.2, -.3, 0] });
    d.box(.2, .22, .01, '#6a6157', { p: [-.95, 1.83, 2.65], r: [-.2, -.3, 0] });
    this.desk = this.add(d.mesh(mat({ vc: true, map: 'wood', kind: 'lam' }))); this.desk.position.x = 2.1;
    // armchair (Belfast)
    const a = new Build();
    a.rbox(1.9, .9, 1.7, .18, '#7a4a3a', { p: [0, .55, 1.4] });
    a.rbox(1.9, 1.5, .35, .16, '#7a4a3a', { p: [0, 1.1, .62], r: [-.12, 0, 0] });
    for (const s of [-1, 1]) a.rbox(.3, .75, 1.6, .12, '#6a4032', { p: [s * .86, .95, 1.4] });
    a.rbox(.7, .18, .7, .1, '#8a5a48', { p: [0, .52, 1.3] });
    this.add(a.mesh(mat({ vc: true, map: 'canvas', kind: 'lam', rough: .9 })));
    // lamp on the desk
    const l = new Build();
    l.cyl(.22, .26, .08, '#2a2a2e', { p: [-1.6, 1.58, 1.5], n: 14 });
    l.cyl(.03, .03, .9, '#2a2a2e', { p: [-1.6, 2.06, 1.5], n: 8 });
    l.cyl(.34, .18, .34, '#3f6a52', { p: [-1.6, 2.56, 1.5], n: 16, r: [PI, 0, 0] });
    const lm = this.add(l.mesh(mat({ vc: true, map: 'grunge', rough: .4, metal: .3 }))); lm.position.x = 2.1;
    this.glow = glow(S, .5, 2.42, 1.5, 2.6, '#ffd08a', .5);
    this.kit = this.prop(cat({ s: 1 }));
    this.old = this.actor('fdr');
    this.officer = this.actor('capt');
  }
  reset() { super.reset(); }
}

export const sets = { atl: new Atl(), gib: new Gib(), room: new Room() };

// ------------------------------------------------------------------ shots
export const SHOTS = [
  // 1 — Bismarck in the fog
  { name: 'wide', a: 0, b: 7.30, set: 'atl',
    act(S, t, u) {
      S.place(S.bis, 0, 0, -70, .06, { roll: .02 });
      S.sea_(0, -70, .06, { foam: .55, wake: .9 });
      S.puff.begin();
      for (let i = 0; i < 26; i++) { const p = (t * .12 + i / 26) % 1; S.puff.put(-26 + i * 2.1, 1.6 + p * 5, -60 + (i % 3) * 9, 6 + p * 7, '#d3dae0', .13 * (1 - p), 0); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'MAY 1941', near(t, w(0), 3.4), 300, 62); },
    cam: (u) => ({ p: [78 - u * 4, 56 - u * 4, -18 - u * 6], l: [-1, 3, -84], f: 31, dof: .35, hand: .02 }) },

  // 2 — the cat on deck
  { name: 'deck', a: 7.30, b: 14.27, set: 'atl',
    act(S, t, u) {
      S.place(S.bis, 0, 0, -70, .06, { roll: .02 });
      S.sea_(0, -70, .06, { foam: .5, wake: .8 });
      S.kit.visible = true;
      const K = S.kit;
      K.position.set(0.25, 3.42, -70 + 26); K.rotation.set(0, -.45, 0);
      K.userData.tail.rotation.z = Math.sin(t * 2.6) * .35; K.userData.tail.rotation.x = Math.sin(t * 1.7) * .25;
      K.userData.ears.forEach(([x, y, z], i) => { });
      K.updateMatrixWorld(true);
    },
    hud(g, t) { pill(g, '2,200 MEN', near(t, w(16), 2.0), 300, 58); },
    cam: mv({ p: [1.9, 5.1, -37.8], l: [0.25, 3.95, -44.0], f: 34 }, { p: [1.6, 5.0, -38.4], l: [0.25, 3.9, -44.0], f: 34 }, { dof: .55, hand: .012 }) },

  // 3 — the battle
  { name: 'battle', a: 14.27, b: 20.17, set: 'atl',
    act(S, t, u) {
      const k = t - 14.27;
      S.place(S.bis, -6, 0, -52, .1, { roll: .05 + Math.sin(t * .8) * .02 });
      S.sea_(-6, -52, .1, { foam: .8, wake: 1 });
      S.puff.begin(); S.drop.begin();
      for (let i = 0; i < 90; i++) {                       // shell splashes around her
        const j = i % 9, a = j / 9 * TAU, r0 = 12 + (i % 5) * 3;
        const x = -6 + Math.cos(a) * r0, z = -52 + Math.sin(a) * r0;
        const ph = (t * .8 + i * .37) % 1; if (ph < .55) {
          S.drop.put(x, 1.2 + ph * 7, z, .8 + ph * 2.4, '#eef7fb', (1 - ph / .55) * .9, 0, 1.3);
          if (ph > .5) S.puff.put(x, 1.5 + ph * 4, z, 1.6 + ph * 2, '#c9d2d8', (ph - .5) * .7, a);
        }
      }
      for (let i = 0; i < 24; i++) { const p = (t * .3 + i / 24) % 1; S.puff.put(-6 + 6 * Math.cos(i) + p * 4, 8 + p * 9, -52 + 5 * Math.sin(i * 1.7) - p * 6, 5 + p * 9, i % 3 ? '#4a4c52' : '#7a7c82', .3 * (1 - p), i); }
      S.puff.end(); S.drop.end();
    },
    hud(g, t) { pill(g, '27 MAY 1941', near(t, w(26), 2.4), 300, 58); },
    cam: (u, t) => ({ p: [42 - u * 5, 16, -10 + u * 4], l: [-6, 8, -55], f: 33, dof: .4, hand: .02, shake: .022 * Math.max(0, Math.sin(t * 9)) * (1 - u) }) },

  // 4 — she goes down
  { name: 'sink', a: 20.17, b: 26.40, set: 'atl',
    act(S, t, u) {
      const k = sm(20.17, 26.4, t);
      S.place(S.bis, -4, 0, -46, .1, { roll: .06 + k * .34, pitch: -.03 - k * .12 });
      S.sea_(-4, -46, .1, { foam: .7, wake: .8 });
      S.puff.begin();
      for (let i = 0; i < 60; i++) { const p = (t * .22 + i / 60) % 1; S.puff.put(-4 + Math.cos(i * 2.3) * 7 + p * 5, 6 + p * 12 + k * 3, -46 + Math.sin(i * 1.9) * 8, 6 + p * 10, i % 4 ? '#43454b' : '#6f7178', .28 * (1 - p), i * .3); }
      S.puff.end();
    },
    hud(g, t) { pill(g, '115 SURVIVE', near(t, w(34), 2.6), 300, 58); },
    cam: mv({ p: [42, 15, -12], l: [-4, 7, -46], f: 33 }, { p: [34, 11, -20], l: [-4, 3.5, -46], f: 33 }, { dof: .4, hand: .018 }) },

  // 5 — one cat on a plank
  { name: 'plank', a: 26.40, b: 30.60, set: 'atl',
    act(S, t, u) {
      const y = Math.sin(t * 1.1) * .09;
      S.sea_(3, 10, 0, { foam: .0, wake: 0 });
      S.plk.visible = true; S.plk.position.set(3, .12 + y, 10); S.plk.rotation.set(0, .2 + Math.sin(t * .5) * .05, Math.sin(t * .9) * .04); S.plk.updateMatrixWorld(true);
      S.kit.visible = true; const K = S.kit;
      K.position.set(3.1, .28 + y, 10.1); K.rotation.set(0, .72, 0); K.scale.setScalar(1);
      K.userData.tail.rotation.z = Math.sin(t * 1.4) * .18;
      K.updateMatrixWorld(true);
      S.drop.begin();
      for (let i = 0; i < 16; i++) { const p = (t * .5 + i / 16) % 1; S.drop.put(3 + Math.cos(i * 2.1) * 1.6, .1 + p * .1, 10 + Math.sin(i * 1.7) * 1.6, .12 + p * .1, '#eef8fa', .3 * (1 - p), 0, 1.6); }
      S.drop.end();
    },
    hud(g, t) { pill(g, 'HMS COSSACK', near(t, w(50), 2.4), 300, 58); },
    cam: mv({ p: [5.4, 1.55, 13.6], l: [3.05, .42, 10.1], f: 44 }, { p: [4.9, 1.35, 12.7], l: [3.05, .4, 10.1], f: 44 }, { dof: .55, hand: .014 }) },

  // 6 — Cossack broken in half
  { name: 'broken', a: 30.60, b: 37.40, set: 'atl',
    act(S, t, u) {
      const k = sm(30.6, 34, t);
      S.place(S.des, 8, 0, -34, 1.9, { roll: .1 + k * .5, pitch: -.04 - k * .1 });
      S.sea_(8, -34, 1.9, { foam: .9, wake: .7 });
      S.puff.begin(); S.spark.begin();
      for (let i = 0; i < 46; i++) {
        const p = (t * .35 + i / 46) % 1, a = i * 2.1;
        S.puff.put(8 + Math.cos(a) * 3.4 + p * 3, 2 + p * 7, -34 + Math.sin(a) * 12, 2.4 + p * 4, i % 3 ? '#3a3c42' : '#ff9a4a', .34 * (1 - p), a);
      }
      for (let i = 0; i < 30; i++) { const p = (t * .8 + i / 30) % 1; S.spark.put(8 + Math.cos(i * 3) * 3, 1.5 + p * 6, -34 + Math.sin(i * 2) * 10, .3 + p * .5, '#ffd9a0', (1 - p) * .9, 0); }
      S.puff.end(); S.spark.end();
    },
    hud(g, t) { pill(g, 'U-563', near(t, 32.4, 2.0), 300, 58); },
    cam: (u, t) => ({ p: [62 - u * 6, 22 + Math.sin(t * .7) * .3, -30 + u * 2], l: [8, 4.0, -34], f: 31, dof: .45, hand: .02, shake: .014 }) },

  // 7 — Gibraltar, and a new name
  { name: 'gib', a: 37.40, b: 43.20, set: 'gib',
    act(S, t, u) {
      S.kit.visible = true; const K = S.kit;
      K.position.set(0.5, 3.92, 31.5); K.rotation.set(0, .18, 0);
      K.userData.tail.rotation.z = Math.sin(t * 1.9) * .3;
      K.updateMatrixWorld(true);
    },
    hud(g, t) { pill(g, 'UNSINKABLE SAM', near(t, w(97), 2.4), 300, 60); },
    cam: mv({ p: [2.3, 5.15, 37.2], l: [0.55, 4.35, 31.6], f: 34 }, { p: [2.6, 5.05, 36.3], l: [0.6, 4.32, 31.6], f: 34 }, { dof: .45, hand: .014 }) },

  // 8 — Ark Royal
  { name: 'ark', a: 43.20, b: 48.90, set: 'atl',
    act(S, t, u) {
      S.place(S.car, -4, 0, -40, .08, { roll: .015 });
      S.sea_(-4, -40, .08, { foam: .6, wake: 1 });
    },
    hud() { },
    cam: mv({ p: [92, 30, -46], l: [-4, 6.5, -40], f: 31 }, { p: [80, 34, -56], l: [-4, 7, -40], f: 31 }, { dof: .35, hand: .018 }) },

  // 9 — the torpedo
  { name: 'hit', a: 48.90, b: 55.20, set: 'atl',
    act(S, t, u) {
      const k = t - 48.9;
      const roll = .02 + sm(0, 4, k) * .16;
      S.place(S.car, -2, 0, -38, .08, { roll, pitch: -sm(0, 4, k) * .04 });
      S.sea_(-2, -38, .08, { foam: .8, wake: .8 });
      S.puff.begin(); S.drop.begin();
      if (k > .9) {
        const p = clamp((k - .9) / 3);
        for (let i = 0; i < 70; i++) { const a = i / 70 * TAU; S.drop.put(-2 + Math.cos(a) * (2 + p * 6), 1 + p * 9 * (.6 + .4 * Math.sin(i)), -38 + Math.sin(a) * (2 + p * 6), 1 + p * 2.4, '#f0f8fc', (1 - p) * .85, 0, 1.4); }
        for (let i = 0; i < 26; i++) { const q = (t * .2 + i / 26) % 1; S.puff.put(-2 + (i - 13) * .5, 8 + q * 10, -38 + (i % 4), 3 + q * 5, '#4a4c52', .3 * (1 - q), i); }
      }
      S.puff.end(); S.drop.end();
    },
    hud(g, t) { pill(g, 'U-81', near(t, 50.6, 2.0), 300, 58); },
    cam: (u, t) => ({ p: [74 - u * 8, 24 + u * 6, -46 + u * 4], l: [-2, 5, -38], f: 31, dof: .4, hand: .02, shake: .022 * (t > 49.8 && t < 50.6 ? 1 : 0) }) },

  // 10 — in the water again
  { name: 'plank2', a: 55.20, b: 60.60, set: 'atl',
    act(S, t, u) {
      const y = Math.sin(t * 1.3 + 1) * .1;
      S.sea_(1, 8, 0, { foam: .0, wake: 0 });
      S.plk.visible = true; S.plk.position.set(1, .12 + y, 8); S.plk.rotation.set(0, -.4 + Math.sin(t * .6) * .06, Math.sin(t * 1.1) * .05); S.plk.updateMatrixWorld(true);
      S.kit.visible = true; const K = S.kit;
      K.position.set(1.05, .3 + y, 8.1); K.rotation.set(0, .1, 0);
      K.userData.tail.rotation.z = Math.sin(t * 2.2) * .2;
      K.updateMatrixWorld(true);
      S.drop.begin();
      for (let i = 0; i < 20; i++) { const p = (t * .6 + i / 20) % 1; S.drop.put(1 + Math.cos(i * 2.1) * 1.9, .1 + p * .08, 8 + Math.sin(i * 1.7) * 1.9, .1 + p * .12, '#eef8fa', .32 * (1 - p), 0, 1.7); }
      S.drop.end();
    },
    hud() { },
    cam: mv({ p: [3.6, 1.2, 11.4], l: [1.05, .4, 8.1], f: 46 }, { p: [3.1, 1.05, 10.6], l: [1.05, .38, 8.1], f: 46 }, { dof: .55, hand: .014 }) },

  // 11 — no more ships: office, three files on the desk
  { name: 'office', a: 60.60, b: 68.80, set: 'room',
    act(S, t, u) {
      S.kit.visible = true; const K = S.kit;
      K.position.set(1.6, 1.62, 2.45); K.rotation.set(0, .12, 0); K.scale.setScalar(1.15);
      K.userData.tail.rotation.z = Math.sin(t * 1.6) * .3;
      K.updateMatrixWorld(true);
      S.officer.root.visible = true; S.officer.set(.35, 0, 3.15, { L: [-58, -96], R: [-46, -84], turn: .32, eyes: { o: .9, px: -.2 }, brow: { r: 3 }, mouth: 'rest', lean: .04 });
    },
    hud(g, t) { pill(g, 'THREE SHIPS', near(t, w(137), 2.2), 300, 58); },
    cam: mv({ p: [1.95, 2.15, 6.1], l: [1.68, 1.68, 2.35], f: 38 }, { p: [2.2, 2.05, 5.6], l: [1.68, 1.64, 2.35], f: 38 }, { dof: .5, hand: .012 }) },

  // 12 — Belfast, 1955
  { name: 'belfast', a: 68.80, b: 76.00, set: 'room',
    act(S, t, u) {
      S.kit.visible = true; const K = S.kit;
      K.position.set(-.1, .66, 1.45); K.rotation.set(0, -.34, 0); K.scale.setScalar(1.06);
      const br = Math.sin(t * .8);
      K.userData.tail.rotation.z = .5 + br * .06; K.updateMatrixWorld(true);
      S.old.root.visible = false;
    },
    hud(g, t) { pill(g, 'BELFAST · 1955', near(t, w(172), 2.6), 300, 56); },
    cam: mv({ p: [-1.55, 2.3, 5.0], l: [-.1, 1.0, 1.45], f: 36 }, { p: [-1.2, 2.2, 4.55], l: [-.1, .98, 1.45], f: 36 }, { dof: .55, hand: .01 }) },

  // 13 — the honest warning: the file
  { name: 'file', a: 76.00, b: 82.00, set: 'room',
    act(S, t, u) {
      S.kit.visible = false;
      S.officer.root.visible = false; S.old.root.visible = false;
    },
    hud(g, t) { pill(g, 'NOT PROVEN', near(t, w(185), 2.0), 300, 58); },
    cam: mv({ p: [1.5, 2.6, 4.9], l: [1.16, 1.9, 2.62], f: 36 }, { p: [1.62, 2.5, 4.5], l: [1.16, 1.88, 2.62], f: 36 }, { dof: .62, hand: .008 }) },

  // 14 — dawn, and the line
  { name: 'end', a: 82.00, b: DUR, set: 'atl',
    act(S, t, u) {
      const y = Math.sin(t * .9) * .08;
      S.place(S.des, 30, 0, -16, 2.35, { roll: .02 });
      S.sea_(30, -16, 2.35, { foam: .5, wake: .6 });
      S.plk.visible = true; S.plk.position.set(2, .12 + y, 6); S.plk.rotation.set(0, .1, 0); S.plk.updateMatrixWorld(true);
      S.kit.visible = true; const K = S.kit;
      K.position.set(2, .3 + y, 6.05); K.rotation.set(0, .26, 0);
      K.userData.tail.rotation.z = Math.sin(t * 1.2) * .2; K.updateMatrixWorld(true);
    },
    hud(g, t) { pill(g, '0 LOST · 3 SHIPS', near(t, 86.4, 1.4), 300, 56); },
    cam: mv({ p: [3.5, 1.15, 10.6], l: [2.0, .62, 6.0], f: 45 }, { p: [3.2, 1.05, 9.9], l: [2.0, .6, 6.0], f: 45 }, { dof: .5, hand: .014 }) },
];
