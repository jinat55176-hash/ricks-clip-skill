// Corporal Wojtek — shots, sets, cameras (v5.1 style: 2D ink cast in outline-free PBR worlds).
import { Set3, clamp, lerp, sm, ground, walk } from './base.js';
import { THREE, Build, mat, lite, V, C, skyShader, Puffs, canvas, tex, rng } from './engine.js';
import { ocean } from './sub.js';
import { bear, crate, tent, truck, ridge, monastery, zooFence, milkTin } from './wojtek.js';
import { drawBear, blinkBear, BEAR_SPEC } from './bearface.js';
import WORDS from '../data/words.json';

const PI = Math.PI;
export const DUR = 81.4;
const w = i => WORDS[i]?.s ?? 0;
const mv = (a, b, o = {}) => (u) => ({ p: [lerp(a.p[0], b.p[0], u), lerp(a.p[1], b.p[1], u), lerp(a.p[2], b.p[2], u)], l: [lerp(a.l[0], b.l[0], u), lerp(a.l[1], b.l[1], u), lerp(a.l[2], b.l[2], u)], f: lerp(a.f, b.f, u), ...o });
const pill = (g, txt, k, y, s = 58) => {
  if (k <= 0) return; g.save(); g.globalAlpha = clamp(k); g.font = `900 ${s}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'middle';
  const tw = g.measureText(txt).width + s * 1.2, h = s * 1.55;
  g.fillStyle = '#141d33'; g.beginPath(); g.roundRect(540 - tw / 2, y - h / 2, tw, h, h / 2); g.fill();
  g.strokeStyle = '#f6c65a'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff3d6'; g.fillText(txt, 540, y + 4); g.restore();
};
const near = (t, a, d = .45) => clamp((t - a) / .16) * clamp((a + d - t) / .2);

// Polish 2nd Corps: British battledress, khaki, garrison cap, Polish eagle flash
const POL = { coat: '#9c8f63', coat2: '#7f7450', trim: '#5b5338', hat: 'garrison', hatC: '#8b7f57', legs: '#7d7150', boot: '#4a3222', style: 'jacket', hand: '#f5e9d8' };
const POL2 = { ...POL, coat: '#8e8358', hatC: '#7e734c' };
const CIV = { coat: '#6b5a48', coat2: '#554636', trim: '#3c3026', hat: 'flat', hatC: '#4a3c2c', legs: '#4a3f33', boot: '#3a2a1e', style: 'vest', hand: '#f0dcc0' };

// ------------------------------------------------------------------ sets
class Iran extends Set3 {
  constructor() { super('iran', 'day', { sun: '#ffe0ac', R: 60, fill: 1.3, sp: 4.1, expo: 1.0, sat: 1.12, blo: .3, fd: .016, con: 1.06, gnd: '#b6a077', fog: '#e6d6b0' }); }
  build() {
    this.sky = this.add(skyShader({ top: '#2b5f9a', mid: '#7aa6c4', hor: '#d9c39a', cloud: '#fff4de', shade: '#a89478', sun: '#fff0c0', cov: .52, scl: 1.3, k: .9, sunD: this.dir.toArray() }));
    this.g = this.add(ground(240, 80, (x, z) => Math.sin(x * .12) * .35 + Math.sin(z * .09 + 1) * .3, (x, z) => Math.sin(x * .2 + z * .13) > .4 ? '#d3bb92' : '#c8ae84', 'sand', 1.0));
    this.rg = this.prop(ridge({ h: 26, col: '#b09a86' })); this.rg.position.set(0, 0, -78);
    this.tp = this.prop(truck()); this.tnt = this.prop(new THREE.Group());
    const b = new Build(); tent(b, 0, -9, .2, 1.05); tent(b, 3.8, -10.6, .5, 1); tent(b, -3.6, -10, -.3, .95);
    this.tnt.add(b.mesh(mat({ vc: true, map: 'canvas', kind: 'lam', rough: .92 })));
    const r = new Build(), rn = rng(12);
    for (let i = 0; i < 26; i++) {                              // rocks + scrub so the desert is not empty
      const a = rn() * 6.283, q = 3 + rn() * 26, x = Math.cos(a) * q, z = Math.sin(a) * q - 12;
      if (Math.abs(x) < 3 && z > -18) continue;
      const s2 = .18 + rn() * .5;
      r.rbox(s2 * 2.2, s2 * 1.1, s2 * 1.8, s2 * .35, rn() > .45 ? '#b3a184' : '#8f7f66', { p: [x, s2 * .4, z], r: [0, rn() * 3, rn() * .2] });
    }
    for (let i = 0; i < 14; i++) { const a = rn() * 6.283, q = 6 + rn() * 22; r.cyl(.02, .05, .5 + rn() * .4, '#8a7a52', { p: [Math.cos(a) * q, .3, Math.sin(a) * q - 12], r: [rn() * .2, 0, rn() * .2], n: 4 }); }
    this.add(r.mesh(mat({ vc: true, map: 'sand', rough: .96, kind: 'lam' })));
    this.fig = [0, 1, 2, 3, 4, 5, 6].map(i => this.actor(i % 2 ? POL : POL2));
    this.bear = this.actor(BEAR_SPEC, { draw: drawBear, em: .04 });
    this.puff = new Puffs(260); this.scene.add(this.puff.mesh);
  }
  reset() { super.reset(); this.puff.begin(); this.puff.end(); }
}
class Port extends Set3 {
  constructor() { super('port', 'day', { R: 60, fill: 1.0, sp: 3.8, expo: 1.05, sat: 1.18, blo: .3, fd: .003, con: 1.06 }); }
  build() {
    this.sky = this.add(skyShader({ top: '#1d4d8a', mid: '#6ea0c4', hor: '#bcd4dc', cloud: '#fff6e6', shade: '#8ba3b4', sun: '#fff2cc', cov: .46, scl: 1.1, k: .9, sunD: this.dir.toArray() }));
    this.sea = this.add(ocean({ deep: '#05222e', shal: '#2c6f7c' }));
    const b = new Build();
    b.box(60, 1.2, 26, '#8d8477', { p: [0, .6, 6], uv: .3 });                 // quay
    b.box(60, .5, .6, '#6f6a5f', { p: [0, 1.4, -6.4] });                        // edge kerb
    b.box(2.2, 7.5, 3.0, '#5f6a72', { p: [9, 4.0, -13], r: [0, .08, 0] });       // ship bow
    b.cyl(1.5, 1.7, 6, '#59636b', { p: [9, 8.5, -14], n: 14 });
    this.add(b.mesh(mat({ vc: true, map: 'steel', rough: .58, metal: .25 })));
    const c = new Build(); for (let i = 0; i < 10; i++) { c.box(1.0, 1.0, 1.0, i % 2 ? '#8a6a42' : '#9a7a4c', { p: [-8 + (i % 5) * 1.2, 1.7 + (i > 4 ? 1 : 0), 3.5] }); }
    this.add(c.mesh(mat({ vc: true, map: 'wood' })));
    this.fig = [0, 1, 2].map(i => this.actor(i === 1 ? POL2 : POL));
    this.bear = this.actor(BEAR_SPEC, { draw: drawBear, em: .04 });
    this.puff = new Puffs(200); this.scene.add(this.puff.mesh);
  }
  reset() { super.reset(); this.puff.begin(); this.puff.end(); }
}
class Italy extends Set3 {
  constructor() { super('italy', 'day', { sun: '#ffe4be', R: 60, fill: 1.25, sp: 3.1, expo: 1.0, sat: 1.1, blo: .32, fd: .012, con: 1.06, gnd: '#9c9080', fog: '#c3c7c2' }); }
  build() {
    this.sky = this.add(skyShader({ top: '#27508a', mid: '#79a2c4', hor: '#cbc4ae', cloud: '#f6efe0', shade: '#8f97a4', sun: '#ffe6b4', cov: .55, scl: 1.3, k: .9, sunD: this.dir.toArray() }));
    this.g = this.add(ground(120, 50, (x, z) => Math.sin(x * .3) * .18 + Math.sin(z * .21) * .22, (x, z) => Math.sin(x * .5 + z * .4) > .2 ? '#b0a184' : '#a3937a', 'sand', 1.0));
    this.rg = this.prop(ridge({ h: 22, col: '#6d6459' })); this.rg.position.set(0, 0, -60);
    const b = new Build();
    for (let i = 0; i < 12; i++) b.box(.9, .5, .7, i % 2 ? '#8a6a42' : '#7a5c38', { p: [-5 + (i % 6) * 1.1, .3, 4 + (i > 5 ? 1.4 : 0)] });
    b.box(6, .3, 3, '#4e4536', { p: [6, .15, 2] });
    this.add(b.mesh(mat({ vc: true, map: 'wood' })));
    this.fig = [0, 1, 2, 3, 4].map(i => this.actor(i % 2 ? POL2 : POL));
    this.bear = this.actor(BEAR_SPEC, { draw: drawBear, em: .04 });
    this.puff = new Puffs(320); this.scene.add(this.puff.mesh);
  }
  reset() { super.reset(); this.puff.begin(); this.puff.end(); }
}
class Cassino extends Set3 {
  constructor() { super('cassino', 'day', { sun: '#ffe0b4', R: 70, fill: 1.25, sp: 3.3, expo: 1.0, sat: 1.12, blo: .36, fd: .012, con: 1.05, gnd: '#a29684', fog: '#c9c6bc' }); }
  build() {
    this.sky = this.add(skyShader({ top: '#24466f', mid: '#7e9cb2', hor: '#d8c1a4', cloud: '#f2e6d6', shade: '#8d94a2', sun: '#ffdca8', cov: .58, scl: 1.2, k: .86, sunD: this.dir.toArray() }));
    this.g = this.add(ground(150, 50, (x, z) => Math.sin(x * .16) * .5 + Math.sin(z * .12 + 2) * .6, (x, z) => Math.sin(x * .3 + z * .2) > .3 ? '#a99a7e' : '#9e8f74', 'sand', 1.0));
    this.mon = this.prop(monastery()); this.mon.position.set(0, 0, -34);
    this.fig = [0, 1, 2].map(i => this.actor(i ? POL2 : POL));
    this.puff = new Puffs(320); this.scene.add(this.puff.mesh);
  }
  reset() { super.reset(); this.puff.begin(); this.puff.end(); }
}
class Zoo extends Set3 {
  constructor() { super('zoo', 'day', { R: 50, fill: 1.05, sp: 3.2, expo: 1.05, sat: 1.15, blo: .3, fd: .0075, con: 1.05 }); }
  build() {
    this.sky = this.add(skyShader({ top: '#2a5f9e', mid: '#7fa8c6', hor: '#cfdcd8', cloud: '#fffaf0', shade: '#9aabb4', sun: '#fff2cc', cov: .45, scl: 1.15, k: .9, sunD: this.dir.toArray() }));
    this.g = this.add(ground(90, 40, () => 0, (x, z) => Math.sin(x * .3 + z * .2) > .3 ? '#5f7038' : '#54632f', 'grass', 1.1));
    const b = new Build();
    b.box(16, 1.1, .7, '#8a8478', { p: [0, .55, -7], uv: .4 });
    for (let i = 0; i < 9; i++) b.cyl(.16, .18, 3.2, '#6f6a5e', { p: [-7 + i * 1.75, 1.7, -7], n: 8 });
    b.box(15, .18, .18, '#6f6a5e', { p: [0, 3.2, -7] });
    this.add(b.mesh(mat({ vc: true, map: 'stone', rough: .85 })));
    this.fnc = this.prop(zooFence(9)); this.fnc.position.set(0, 0, -2.2);
    this.bear = this.actor(BEAR_SPEC, { draw: drawBear, em: .04 });
    this.fig = [this.actor(CIV)];
    this.puff = new Puffs(160); this.scene.add(this.puff.mesh);
  }
  reset() { super.reset(); this.puff.begin(); this.puff.end(); }
}
class Badge extends Set3 {
  constructor() { super('badge', 'room', { R: 12, fill: 1.7, sp: 2.4, expo: 1.06, sat: 1.08, blo: .34, fd: .003, con: 1.05 }); }
  build() {
    const b = new Build();
    b.box(6, .2, 6, '#5a4632', { p: [0, -.1, 0], uv: .4 });
    this.add(b.mesh(mat({ vc: true, map: 'wood' })));
    // embroidered cloth patch: bear carrying a shell
    const [c, g] = canvas(512); g.fillStyle = '#b3a468'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = '#c9b87a'; g.lineWidth = 18; g.strokeRect(24, 24, 464, 464);
    g.fillStyle = '#3c4a5a'; g.beginPath(); g.ellipse(256, 300, 92, 120, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(256, 150, 74, 66, 0, 0, 7); g.fill();
    g.beginPath(); g.ellipse(196, 96, 26, 24, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(316, 96, 26, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#c8a074'; g.beginPath(); g.ellipse(256, 168, 32, 24, 0, 0, 7); g.fill();
    g.fillStyle = '#7d8a4a'; g.fillRect(200, 236, 112, 54); g.fillStyle = '#5c6a34'; g.fillRect(200, 252, 112, 8);
    g.strokeStyle = '#2f3a48'; g.lineWidth = 6;
    for (let i = 0; i < 26; i++) { g.beginPath(); g.moveTo(60 + i * 15, 470); g.lineTo(60 + i * 15, 456); g.stroke(); }
    const t = tex(c); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), mat({ map: t, kind: 'lam' }));
    m.position.set(0, 1.15, 0); this.add(m);
    const bd = new Build(); bd.box(1.66, 1.66, .06, '#2c231a', { p: [0, 1.15, -.05] });
    bd.box(.1, 1.0, .1, '#2c231a', { p: [0, .5, -.08] }); bd.box(.7, .08, .5, '#2c231a', { p: [0, .04, .1] });
    this.add(bd.mesh(mat({ vc: true, map: 'wood' })));
    this.needle = this.prop(new THREE.Group());
    this.pt = [{ x: 0, y: 1.2, z: 1.2, c: '#ffe6b0', i: 1.6, k: .5 }];
  }
  reset() { super.reset(); }
}
export const sets = { iran: new Iran(), port: new Port(), italy: new Italy(), cassino: new Cassino(), zoo: new Zoo(), badge: new Badge() };

// ------------------------------------------------------------------ shots
const CAT = (S, x, y, z, o = {}) => S.bear.set(x, y, z, {
  pose: o.pose ?? 'stand', ph: o.ph ?? 0, blink: blinkBear(o.t ?? 0, o.seed ?? 0),
  lx: o.lx ?? 0, ly: o.ly ?? 0, cargo: o.cargo ?? 0,
}, { s: o.s ?? .5, flip: !!o.flip });

export const SHOTS = [
  // 1 — Iran, 1942: a column on the road
  { name: 'iran', a: 0, b: 5.40, set: 'iran',
    act(S, t, u) {
      S.rg.visible = true;
      S.tp.visible = true; S.tp.position.set(-14, 0, -26); S.tp.rotation.set(0, .4, 0); S.tp.updateMatrixWorld(true);
      for (let i = 0; i < 7; i++) {
        const ph = t * .9 + i * .4, z = -6 - i * 1.7, x = -4 + i * 1.5 + Math.sin(t * .3 + i) * .2;
        S.fig[i].set(x, 0, z, { ...walk(ph, 12), turn: .35, eyes: { o: .6 }, mouth: 'rest' }, { s: .78, fill: .04 });
      }
      CAT(S, 1.6, 0, -12.5, { pose: 'walk', ph: t * 1.6, t, s: .34, lx: .3 });
      S.puff.begin();
      for (let i = 0; i < 26; i++) { const p = (t * .18 + i / 26) % 1; S.puff.put(-16 + p * 8, .6 + p * 1.6, -16 - p * 8, 3 + p * 5, '#c8b494', .16 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'IRAN · 1942', near(t, w(0), 3.0), 300, 60); },
    cam: mv({ p: [7.4, 3.2, 7.6], l: [.2, 1.55, -12], f: 42 }, { p: [5.9, 2.9, 4.4], l: [.5, 1.5, -12.5], f: 42 }, { dof: .45, hand: .015 }) },

  // 2 — the boy and the cub
  { name: 'boy', a: 5.40, b: 12.40, set: 'iran',
    act(S, t, u) {
      S.tnt.visible = false;
      S.fig[0].set(-.55, 0, -1.6, { lean: .05, turn: -.3, L: [-30, -96], R: [-14, -104], eyes: { o: .8, py: -.4 }, brow: { r: 2 }, mouth: 'rest' }, { s: .82, fill: .05 });
      S.fig[1].set(1.35, 0, -2.4, { lean: -.04, turn: .35, L: [18, -92], R: [26, -100], eyes: { o: .7, py: -.3 }, mouth: 'rest' }, { s: .66, flip: true, fill: .05 });
      CAT(S, .55, .92, -1.9, { pose: 'cub', t, s: .30, lx: -.5, ly: -.3, seed: 1 });
      S.puff.begin();
      for (let i = 0; i < 14; i++) { const p = (t * .25 + i / 14) % 1; S.puff.put(-3 + p * 5, .4 + p * 1.2, -6 - p * 3, 2 + p * 3, '#d6c4a4', .12 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'A CUB FOR A FEW COINS', near(t, w(28), 2.6), 300, 52); },
    cam: mv({ p: [1.7, 1.55, 4.6], l: [.35, 1.05, -1.9], f: 50 }, { p: [1.45, 1.48, 3.9], l: [.4, 1.02, -1.9], f: 50 }, { dof: .55, hand: .012 }) },

  // 3 — camp: condensed milk, beer, cigarettes
  { name: 'camp', a: 12.40, b: 19.20, set: 'iran',
    act(S, t, u) {
      S.fig[0].set(-1.5, 0, -1.2, { lean: .06, turn: .3, L: [-36, -104], R: [-20, -96], eyes: { o: .8 }, mouth: 'smile' }, { s: .82, fill: .05 });
      S.fig[1].set(1.9, 0, -2.0, { lean: -.05, turn: -.32, L: [24, -100], R: [10, -92], eyes: { o: .7 }, mouth: 'smile' }, { s: .80, flip: true, fill: .05 });
      CAT(S, .15, .18, -1.1, { pose: 'sit', t, s: .34, ly: -.2, seed: 2 });
      S.puff.begin();
      for (let i = 0; i < 10; i++) { const p = (t * .3 + i / 10) % 1; S.puff.put(-2 + p * 4, .5 + p * 1.4, -4 - p * 2, 1.6 + p * 2.4, '#cbb694', .1 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'CONDENSED MILK · BEER · CIGARETTES', near(t, w(41), 2.8), 300, 46); },
    cam: mv({ p: [3.4, 1.9, 4.6], l: [.1, 1.0, -1.6], f: 46 }, { p: [2.9, 1.8, 3.8], l: [.15, .98, -1.6], f: 46 }, { dof: .5, hand: .012 }) },

  // 4 — the convoy north
  { name: 'convoy', a: 19.20, b: 24.60, set: 'iran',
    act(S, t, u) {
      S.tp.visible = true; S.tp.position.set(0, 0, -14 + Math.sin(t * .5) * .1); S.tp.rotation.set(0, .06, 0); S.tp.updateMatrixWorld(true);
      for (let i = 0; i < 4; i++) S.fig[i].set(-3 + i * 2.2, 0, -6 - i * 1.2, { ...walk(t * .8 + i, 10), turn: .3, mouth: 'rest' }, { s: .76, fill: .05 });
      CAT(S, .35, 1.65, -12.2, { pose: 'sit', t, s: .30, lx: .4, seed: 3 });
      S.puff.begin();
      for (let i = 0; i < 22; i++) { const p = (t * .3 + i / 22) % 1; S.puff.put(-4 + p * 10, .5 + p * 2.2, -8 - p * 14, 2.4 + p * 5, '#cdbb98', .15 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'PALESTINE ROAD', near(t, w(52), 2.4), 300, 56); },
    cam: mv({ p: [6.2, 2.2, 4.0], l: [0, 1.5, -13], f: 40 }, { p: [4.6, 2.0, 1.4], l: [0, 1.5, -13], f: 40 }, { dof: .45, hand: .016 }) },

  // 5 — Egypt: enlist the bear
  { name: 'port', a: 24.60, b: 31.20, set: 'port',
    act(S, t, u) {
      S.fig[0].set(-.9, 1.2, -2.2, { lean: .04, turn: .3, eyes: { o: .8 }, mouth: 'rest' }, { s: .8, fill: .05 });
      S.fig[1].set(1.5, 1.2, -3.0, { lean: -.03, turn: -.3, eyes: { o: .7 }, mouth: 'rest' }, { s: .8, flip: true, fill: .05 });
      CAT(S, .35, 1.2, -1.6, { pose: 'stand', t, s: .62, lx: .3, seed: 4 });
    },
    hud(g, t) { pill(g, 'PRIVATE WOJTEK', near(t, w(95), 2.8), 300, 58); },
    cam: mv({ p: [4.8, 2.6, 8.4], l: [0, 1.5, -4.5], f: 42 }, { p: [3.9, 2.35, 7.2], l: [.1, 1.45, -4.5], f: 42 }, { dof: .45, hand: .014 }) },

  // 6 — Italy, mud and shellfire
  { name: 'italy', a: 31.20, b: 37.80, set: 'italy',
    act(S, t, u) {
      S.rg.visible = true;
      for (let i = 0; i < 5; i++) S.fig[i].set(-4 + i * 2.0 + Math.sin(t * .4 + i) * .15, 0, -3 - i * 1.6, { ...walk(t * .8 + i * .5, 9), lean: .1, turn: .2, mouth: 'rest' }, { s: .78, fill: .06 });
      CAT(S, .2, 0, -6.5, { pose: 'carry', t, s: .58, cargo: 0, seed: 5 });
      S.puff.begin();
      for (let i = 0; i < 24; i++) { const p = (t * .5 + i / 24) % 1; S.puff.put(-8 + p * 6, 1 + p * 5, -46 - p * 8, 2 + p * 5, '#8d8f92', .14 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'ITALY · 1944', near(t, w(122), 2.4), 300, 58); },
    cam: mv({ p: [4.6, 2.2, 4.6], l: [0, 1.2, -7.5], f: 44 }, { p: [3.6, 2.0, 3.0], l: [0, 1.15, -8], f: 44 }, { dof: .45, hand: .016 }) },

  // 7 — night supply line
  { name: 'supply', a: 37.80, b: 44.20, set: 'italy',
    act(S, t, u) {
      for (let i = 0; i < 4; i++) S.fig[i].set(-3.4 + i * 1.9, 0, -2.4 - i * 1.2, { lean: .12, turn: .2, L: [-24, -104], R: [-10, -96], mouth: 'rest' }, { s: .78, fill: .07 });
      CAT(S, 1.2, 0, -4.2, { pose: 'carry', t, s: .6, cargo: 1, seed: 6 });
      S.puff.begin();
      for (let i = 0; i < 16; i++) { const p = (t * .4 + i / 16) % 1; S.puff.put(-5 + p * 8, .4 + p * 2, -8 - p * 4, 1.4 + p * 2.4, '#7f8891', .12 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'NIGHT · SHELLS UP THE SLOPE', near(t, w(150), 3.0), 300, 50); },
    cam: mv({ p: [3.2, 2.1, 4.4], l: [.2, 1.1, -4.4], f: 46 }, { p: [2.7, 1.95, 3.4], l: [.3, 1.08, -4.4], f: 46 }, { dof: .5, hand: .014 }) },

  // 8 — the hero shot: a bear carrying a shell
  { name: 'stand', a: 44.20, b: 51.20, set: 'italy',
    act(S, t, u) {
      for (let i = 0; i < 3; i++) S.fig[i].set(-2.6 + i * 2.4, 0, -6 - i * 1.4, { lean: .05, turn: .3, L: [-20, -98], R: [-6, -92], mouth: 'open', eyes: { o: .9 } }, { s: .76, fill: .06 });
      CAT(S, .1, 0, -3.2, { pose: 'carry', t, s: .86, cargo: 1, seed: 7, lx: .2 });
      S.puff.begin();
      for (let i = 0; i < 12; i++) { const p = (t * .3 + i / 12) % 1; S.puff.put(-4 + p * 6, .5 + p * 2.4, -10 - p * 4, 2 + p * 3, '#8a929a', .1 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'FORTY-FIVE KILOS', near(t, w(178), 3.2), 300, 60); },
    cam: mv({ p: [2.9, 2.0, 5.2], l: [.05, 1.3, -3.2], f: 48 }, { p: [2.4, 1.9, 4.3], l: [.08, 1.28, -3.2], f: 48 }, { dof: .45, hand: .01 }) },

  // 9 — paws and crate stack
  { name: 'paws', a: 51.20, b: 56.60, set: 'italy',
    act(S, t, u) {
      CAT(S, .4, 0, -2.4, { pose: 'carry', t, s: .9, cargo: 1, seed: 8, lx: -.3, ly: -.4 });
    },
    hud(g, t) { pill(g, 'HE NEVER DROPPED ONE', near(t, w(196), 2.6), 300, 50); },
    cam: mv({ p: [3.6, 2.3, 6.2], l: [.1, 1.15, -2.6], f: 46 }, { p: [3.0, 2.2, 5.2], l: [.1, 1.12, -2.6], f: 46 }, { dof: .5, hand: .01 }) },

  // 10 — the badge
  { name: 'badge', a: 56.60, b: 62.40, set: 'badge',
    act(S, t, u) { },
    hud(g, t) { pill(g, 'CORPORAL WOJTEK', near(t, w(219), 2.6), 300, 58); },
    cam: mv({ p: [0, 1.2, 2.5], l: [0, 1.12, 0], f: 42 }, { p: [.13, 1.18, 2.2], l: [0, 1.1, 0], f: 42 }, { dof: .44, hand: .005 }) },

  // 11 — Monte Cassino falls
  { name: 'cassino', a: 62.40, b: 70.40, set: 'cassino',
    act(S, t, u) {
      S.mon.visible = true;
      for (let i = 0; i < 3; i++) S.fig[i].set(-1.6 + i * 1.7, 3.6, -26 - i * .8, { lean: .04, turn: .2, L: [-6, -150], R: [10, -150], eyes: { o: .8 }, mouth: 'open' }, { s: .6, fill: .05 });
      S.puff.begin();
      for (let i = 0; i < 26; i++) { const p = (t * .16 + i / 26) % 1; S.puff.put(-2 + Math.cos(i * 2.1) * 5, 10 + p * 12, -32 + Math.sin(i * 1.7) * 6, 4 + p * 8, i % 3 ? '#6d7078' : '#8f9298', .3 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, '18 MAY 1944', near(t, w(238), 2.6), 300, 58); },
    cam: mv({ p: [30, 8, 30], l: [0, 13, -30], f: 42 }, { p: [24, 9.5, 24], l: [0, 13.4, -30], f: 42 }, { dof: .4, hand: .018 }) },

  // 12 — Edinburgh, and the end of the line
  { name: 'zoo', a: 70.40, b: DUR, set: 'zoo',
    act(S, t, u) {
      S.fnc.visible = true;
      CAT(S, -.6, 0, -4.2, { pose: 'sit', t, s: .78, ly: -.1, seed: 9, lx: -.3 });
      S.fig[0].set(1.5, 0, -3.4, { lean: -.02, turn: -.35, L: [12, -92], R: [22, -98], eyes: { o: .7, py: .2 }, mouth: 'smile' }, { s: .82, flip: true, fill: .04 });
      S.puff.begin();
      for (let i = 0; i < 8; i++) { const p = (t * .2 + i / 8) % 1; S.puff.put(-4 + p * 6, 1 + p * 2, -12, 2 + p * 3, '#cdd8c8', .08 * (1 - p), i); }
      S.puff.end();
    },
    hud(g, t) { pill(g, 'EDINBURGH · 1947', near(t, w(272), 3.0), 300, 56); },
    cam: mv({ p: [2.2, 1.5, 4.2], l: [-.2, 1.15, -4.4], f: 44 }, { p: [1.8, 1.42, 3.2], l: [-.15, 1.12, -4.4], f: 44 }, { dof: .45, hand: .012 }) },
];
