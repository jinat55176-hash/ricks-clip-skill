// The Willie D: 19 shots over the 192-word narration. Beats are word numbers of data/words.json.
import { THREE, clamp, lerp, sm, back } from './engine.js';
import { w, e, DUR, W } from './clock.js';
export { DUR };
import { walk, L2, DL, DR } from './base.js';
import { pill } from './overlay.js';
import { Sea, Harbor, Deck, Cabin, waveY } from './sub.js';
const F = {}; export const sets = new Proxy(F, { get: (t, k) => t[k] ??= MK[k]() });
const MK = { sea: () => new Sea('sea'), dusk: () => new Sea('dusk'), harbor: () => new Harbor(), deck: () => new Deck(), cabin: () => new Cabin() };

// ---- helpers
const mixc = (a, b, k) => ({ p: a.p.map((v, i) => lerp(v, b.p[i], k)), l: a.l.map((v, i) => lerp(v, b.l[i], k)), f: lerp(a.f ?? 38, b.f ?? 38, k) });
const mv = (a, b, o = {}) => (u, t, dt) => ({ ...mixc(a, b, o.lin ? u : sm(0, 1, u)), ...o, ...(o.fn ? o.fn(u, t, dt) : {}) });
const near = (t, a, d = .3) => (t - a) / d, R1 = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); }, TAU = Math.PI * 2;
const lab = (g, t, a, s, o = {}) => pill(g, o.x ?? 540, o.y ?? 415, s, near(t, a), { s: o.s ?? 78, r: o.r ?? -.03 });
const INK = '#1b1517';
const title = (g, lines, k, y = 400, s = 132, col = '#ffd98a') => { k = back(clamp(k)); if (k <= 0) return; g.save(); g.translate(540, y); g.scale(k, k); g.rotate(-.03); g.font = `900 ${s}px Montserrat`; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round'; g.lineWidth = s * .2; g.strokeStyle = '#17120f'; lines.forEach((l, i) => g.strokeText(l, 0, i * s * .93)); const q = g.createLinearGradient(0, -s * .8, 0, s * .1); q.addColorStop(0, '#fffdf4'); q.addColorStop(.48, col); q.addColorStop(.52, '#c98a34'); q.addColorStop(1, '#ffe9b0'); g.fillStyle = q; lines.forEach((l, i) => { g.save(); g.translate(0, i * s * .93); g.fillText(l, 0, 0); g.restore(); }); g.restore(); };
const pb = (...p) => p.forEach(q => q?.begin()), pe = (...p) => p.forEach(q => q?.end());
const glints = (S, t, L) => { S.spark.begin(); for (const [x, y, z, t0, s = 1] of L) { const u = (t - t0) / .55; if (u > 0 && u < 1) { const k = Math.sin(u * Math.PI); S.spark.put(x, y, z, s * k, '#fff6dc', k, u * .9); } } S.spark.end(); };
const camOf = (A, dx, dy, dz, fovy = 40, aim = .95) => ({ p: [A.x + dx, A.y + dy, A.z + dz], l: [A.x, A.y + aim, A.z], f: fovy });
const on = (o, x, y, z) => { const v = o.localToWorld(new THREE.Vector3(x, y, z)); return [v.x, v.y, v.z]; };
const swell = (S, t, k = .5) => ({ y: waveY(0, 0, t) * .35 * k, pitch: Math.sin(t * .8) * .012 * k, roll: Math.sin(t * .65 + 1) * .03 * k });
const deckPos = (S, a, x, z, pose, o = {}) => { const p = on(S.des, x, o.ly ?? 2.13, z); a.set(p[0], p[1], p[2], pose, o); };
// a tall burst of water out of (x,y,z)
const gush = (S, x, y, z, t, a, o = {}) => { const d = t - a; if (d < 0) return; const n = Math.round((o.n ?? 520)), H = o.h ?? 1.5, sz = o.s ?? 1, g = clamp(d * 3.2);
  for (let i = 0; i < 70; i++) { const u = (d * 2.6 + i / 70) % 1, w0 = .07 + u * .16 * (o.sp ?? .85); if (u > g) continue; S.puff.put(x + Math.sin(i * 2.4 + d * 9) * w0 * .6, y + H * u * .98, z + Math.cos(i * 1.7) * w0 * .5, (.20 + u * .42) * Math.min(1.3, .4 + H * .4) * (.7 + sz * .3), ['#ffffff', '#d3eef7', '#a5d8e8'][i % 3], .85 * (1 - u * .55), i * 1.3); }
  for (let i = 0; i < n; i++) { const L = .75 + R1(i) * .35, q = d - R1(i + 900) * L; if (q < 0) continue; const u = (q % L) / L, an = R1(i + 40) * TAU, sp = (.08 + R1(i + 80) * (o.sp ?? .85)) * u, hh = H * (.7 + R1(i + 11) * .5), vy = Math.abs(4 * (1 - 2 * u)); S.drop.put(x + Math.cos(an) * sp, y + hh * 4 * u * (1 - u) - u * u * (o.fall ?? .5), z + Math.sin(an) * sp * .8, (.022 + R1(i + 5) * .05) * sz, ['#ffffff', '#cfeef8', '#86cbe0'][i % 3], .95, Math.cos(an) * sp * .5, 1.1 + vy * .55); } };
// explosion: flash -> fireball -> water column -> falling spray -> shockwave -> smoke
const boom = (S, x, y, z, k) => {
  if (k < 0 || k > 8) return;
  pb(S.drop);
  for (let i = 0; i < 120; i++) { const a = i / 120 * TAU, r = 1.2 + k * 7.5; if (k > 2.4) break;
    S.drop.put(x + Math.cos(a) * r, y + .16, z + Math.sin(a) * r, .4 + 1.3 * Math.max(0, 1 - k / 2.4), '#f2fbff', .8 * Math.max(0, 1 - k / 2.4), 0, 1.2); }
  pe(S.drop);
  gush(S, x, y, z, k, 0, { n: 1200, h: 17, s: 7.0, sp: 2.2, fall: 2.2 });
  pb(S.spark, S.puff);
  if (k < .55) S.spark.put(x, y + 2.2, z, 16 * Math.pow(1 - k / .55, 1.6), '#fff6d6', 1);
  const fb = clamp(k / .35);
  if (k < 4.2) for (let i = 0; i < 74; i++) {
    const u2 = k / 4.2, a = R1(i) * TAU, r = (.4 + u2 * 6.6) * (.45 + R1(i + 3));
    S.puff.put(x + Math.cos(a) * r, y + 1.2 + u2 * 5.5 + R1(i + 8) * 1.4, z + Math.sin(a) * r, (1.3 + u2 * 3.4) * fb, i % 4 === 0 ? '#ffe1a0' : i % 3 === 0 ? '#ff9142' : '#e8562c', (1 - u2 * .55) * .98, a);
  }
  for (let i = 0; i < 110; i++) {
    const u2 = (k * .34 + R1(i)) % 1, a = R1(i + 7) * TAU, r = (.6 + u2 * 6.5);
    S.puff.put(x + Math.cos(a) * r * .7, y + 1.6 + u2 * 9, z + Math.sin(a) * r * .7, u2 < .55 ? (1.4 + u2 * 4.0) : (2.2 + u2 * 5.4), u2 < .5 ? '#4c4d55' : i % 3 ? '#767780' : '#93949c', (1 - u2 * .55) * .5 * clamp((k - .5) / .9) * clamp(3.2 - k * .18), a * .7);
  }
  pe(S.spark, S.puff);
};
// FDR lip-sync from the phonemes of line 7
const VM = { AA: 'AA', AO: 'AA', AH: 'AA', AE: 'AA', AY: 'AA', AW: 'AA', OW: 'OO', UW: 'OO', UH: 'OO', OY: 'OO', W: 'OO', R: 'OO', M: 'rest', B: 'rest', P: 'rest' };
const talk = (t, ln) => { for (const q of W) if (q.l === ln && t >= q.s && t < q.e) { const p = q.p.find(p => t < p[2]) ?? q.p[q.p.length - 1]; const m = VM[p[0]] ?? 'EE'; return { mouth: m, mo: m === 'EE' ? .35 : .85 }; } return { mouth: 'rest' }; };

export const SHOTS = [
  // ---------------------------------------------------------------- 1. the hook
  { name: 'hook', a: 0, b: w(11), set: 'sea',
    act(S, t, u) {
      const q = swell(S, t, .6);
      S.desAt(0, q.y, -6 + u * 8, .55, { ...q, foam: 1, wake: 1 });
      const k = t - (w(4) + .15);
      if (k > 0) {
        const m = on(S.des, 6.7, 2.9, 3);
        pb(S.spark, S.puff);
        if (k < .4) { S.spark.put(m[0], m[1], m[2], 3.4 * (1 - k / .4), '#ffe9b0', 1); S.puff.put(m[0] + .6, m[1], m[2], 1.5 * (1 - k / .4) + .4, '#dfe6ea', .8); }
        pe(S.spark, S.puff);
        const d = k - .3;
        if (d > 0) gush(S, m[0] + 1.5, -.2, m[2], d, 0, { n: 320, h: 3.4, s: 1.2, sp: 1.1 });
      }
      glints(S, t, [[...on(S.des, 0, 7.7, 13.4), w(6), 4.5], [...on(S.des, -3.2, 2.5, -8), w(8), 4]]);
    },
    hud() {},
    cam: mv({ p: [-15, 3.4, 24], l: [-1, 3.6, -2], f: 36 }, { p: [-12, 4.2, 20], l: [-1, 3.8, -1], f: 36 }, { dof: .3 }) },
  { name: 'race', a: w(11), b: w(19), set: 'sea', diss: 1,
    act(S, t, u) {
      const tz = -14 + (t - w(11)) * 13, tx = 2;
      S.torp.visible = true; S.torp.position.set(tx, -.03, tz); S.torp.rotation.set(0, 0, 0); S.torp.userData.p.rotation.z = t * 30;
      const sv = S.sea.userData.u; sv.uS.value.set(tx, tz, 1, 0); sv.uF.value = 1; sv.uW.value = .8;
      pb(S.drop);
      for (let i = 0; i < 26; i++) { const f = i / 26; S.drop.put(tx + (R1(i) - .5) * .5, .12, tz - f * 26, .45 + f * 1.7, '#eef8fa', .8 * (1 - f), 0, 2.4); }
      pe(S.drop);
      gush(S, tx, .1, tz + 3.2, (t - w(11)) * 2.2 % 1, 0, { n: 44, h: .9, s: .55, sp: .85 });
      S.iowaAt(0, 170, 0);
      S.desAt(-10, 0, -70, .12, { foam: 1, wake: 1 });
      glints(S, t, [[tx, .4, tz + 2, w(15), 2.5]]);
    },
    hud() {},
    cam: (u, t) => { const tz = -14 + (t - w(11)) * 13; return { p: [3.5, 1.0, tz - 9], l: [2, .3, tz + 14], f: 42, dof: .3, hand: .009 }; } },
  // ---------------------------------------------------------------- 2. meet the ship
  { name: 'meet', a: w(19), b: w(25), set: 'sea', diss: 1,
    act(S, t, u) {
      const q = swell(S, t, .6);
      S.desAt(0, q.y, 0, .35, { ...q, foam: 1, wake: 1 });
      const wa = Math.abs(Math.sin(t * 3.2)), wb = Math.abs(Math.sin(t * 3.2 + 2));
      deckPos(S, S.surv[0], -1.5, 8, { L: L2(DL, [-70, -185], wa), R: L2(DR, [70, -185], wa), eyes: { o: .9, px: .4 }, mouth: 'smile', lean: .03 });
      deckPos(S, S.surv[1], 1.5, 6.5, { L: L2(DL, [-60, -175], wb), R: L2(DR, [60, -175], wb), eyes: { o: .8, px: -.3 }, mouth: 'grin' });
      glints(S, t, [[...on(S.des, 0, 7.7, 13.4), w(21), 5], [...on(S.des, -3.2, 2.5, -8), w(26), 4.5]]);
    },
    hud(g, t) { lab(g, t, w(20), 'USS WILLIAM D. PORTER', { y: 330, s: 64 }); lab(g, t, w(23), 'DD-579', { y: 445, s: 54 }); },
    cam: mv({ p: [-30, 12, 46], l: [0, 3.9, 5], f: 38 }, { p: [-24, 11, 37], l: [0, 4.0, 4], f: 38 }, { dof: .25, lin: 1 }) },
  { name: 'crew', a: w(25), b: w(30), set: 'sea',
    act(S, t, u) {
      const q = swell(S, t, .6);
      S.desAt(0, q.y, 0, .35, { ...q, foam: 1, wake: 1 });
      const wa = Math.abs(Math.sin(t * 3.4)), wb = Math.abs(Math.sin(t * 3.1 + 2));
      deckPos(S, S.surv[0], -1.5, 18, { L: L2(DL, [30, -150], wa * .5), R: L2(DR, [-40, -196], wa), turn: .2, eyes: { o: 1, px: .4, py: -.2 }, brow: { r: 6, a: .12 }, mouth: 'grin', blush: .5, hy: 1 });
      deckPos(S, S.surv[1], 1.6, 15.4, { L: L2(DL, [-30, -150], wb * .5), R: L2(DR, [40, -196], wb), turn: -.25, eyes: { o: .95, px: -.4 }, brow: { r: 5 }, mouth: 'smile', blush: .4 });
      glints(S, t, [[...on(S.des, 0, 7.7, 13.4), w(26), 5]]);
    },
    hud() {},
    cam: (u, t, dt, S) => { const A = S.surv[0].root.position; return { ...camOf(A, -0.7, 2.0, 9.4, 38, 1.45), dof: .5, hand: .01 }; } },
  // ---------------------------------------------------------------- 3. leaving harbour
  { name: 'back', a: w(30), b: w(39), set: 'harbor', diss: 1,
    act(S, t, u) {
      S.sis.visible = true; S.sis.position.set(9, 0, 26); S.sis.rotation.set(0, .12, 0); S.sis.updateMatrixWorld(true);
      S.desAt(-14, 0, -2 - u * 13, 0, { foam: .4, wake: .3 });
      pb(S.drop);
      const st = on(S.des, 0, .2, -30);
      for (let i = 0; i < 60; i++) { const p = (t * 1.2 + R1(i)) % 1, s = R1(i + 9) - .5; S.drop.put(st[0] + s * 5 * p, .1, st[2] - p * 6, .3 + p * 1.4, '#e8f4f6', .7 * (1 - p), 0, 2); }
      pe(S.drop);
      glints(S, t, [[...on(S.des, 0, 7.6, 13.4), w(33), 4.5]]);
    },
    hud(g, t) { lab(g, t, w(31), 'NORFOLK · NOV 1943', { y: 360, s: 56 }); },
    cam: mv({ p: [1, 15, 42], l: [-13, 2, 2], f: 40 }, { p: [0, 14, 36], l: [-13, 2, -1], f: 40 }, { dof: .3 }) },
  { name: 'anchor', a: w(39), b: w(47), set: 'harbor',
    act(S, t, u) {
      S.sis.visible = true; S.sis.position.set(9, 0, 26); S.sis.rotation.set(0, .12, 0); S.sis.updateMatrixWorld(true);
      S.desAt(-14, 0, -15 - u * 4, 0, { foam: .3, wake: .2 });
      const sw = Math.sin(t * 2.6) * .34 + .3;
      const hs = on(S.des, 1.9, 2.5, 29.0);
      const bp = hs;
      S.anc.visible = true; S.anc.position.set(bp[0], bp[1], bp[2]); S.anc.rotation.set(0, .4, sw); S.anc.updateMatrixWorld(true);
      { const d = 3.6, ch = S.chain; ch.visible = true; ch.position.set(hs[0], hs[1] - d, hs[2] + .05); ch.rotation.set(0, 0, 0); ch.scale.set(1, d, 1); ch.updateMatrixWorld(true); }
      const ct = t - w(43);
      if (ct > 0 && ct < 1.6) {
        const tip = on(S.anc, 1.7, -1.7, 0);
        pb(S.spark, S.puff);
        for (let i = 0; i < 14; i++) S.spark.put(tip[0] + (R1(i) - .5) * .8, tip[1] + .45 + (R1(i + 3) - .5) * .8, tip[2] + (R1(i + 7) - .5) * .8, .5 + R1(i + 11) * .7, '#ffd257', Math.max(0, 1 - ct / 1.6));
        S.puff.put(tip[0], tip[1] + .4, tip[2], 1.6 * Math.min(1, ct * 4) * (1 - ct / 1.6) + .3, '#cfd6da', .7 * (1 - ct / 1.6));
        for (let i = 0; i < 16; i++) { const a = R1(i) * 6.28, sp = .8 + R1(i + 5) * 2.2; S.puff.put(tip[0] + Math.cos(a) * sp * ct, tip[1] + .3 + R1(i + 9) * 1.4, tip[2] + Math.sin(a) * sp * ct, .12 + R1(i + 2) * .1, i % 2 ? '#d9c8a8' : '#b9a888', Math.max(0, 1 - ct / 1.4)); }
        pe(S.spark, S.puff);
        glints(S, t, [[tip[0], tip[1] + .45, tip[2], w(43), 3]]);
      }
      glints(S, t, [[...on(S.des, 0, 7.6, 13.4), w(41), 4]]);
    },
    hud() {},
    cam: mv({ p: [-6.5, 9, 44], l: [-10.5, 2.4, 14], f: 40 }, { p: [-6.2, 8, 37], l: [-10.5, 2.2, 13], f: 40 }, { dof: .4 }) },
  // ---------------------------------------------------------------- 4. the drill
  { name: 'primer', a: w(47), b: w(58), set: 'deck', diss: 1,
    act(S, t, u) {
      const k = sm(w(49), w(50), t);
      S.ens.set(-3.4, 0, 4.6, { L: [-60, -105], R: L2([60, -105], [48, -175], k), turn: .2, eyes: { o: .9, px: .35, py: .15 }, brow: { r: 3 * k }, mouth: k > .5 ? 'smile' : 'rest', lean: .04 * k, armsTop: 1, top: g => { g.beginPath(); g.arc(0, -112, 7, 0, 7); g.fillStyle = '#d9a441'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } });
      S.crew[0].set(4.2, 0, 2.6, { L: [-55, -110], R: L2([55, -110], [95, -150], sm(w(56), w(57), t)), turn: -.5, eyes: { o: .7, px: .5 }, mouth: 'rest', lean: .1, armsTop: 1 });
      S.crew[1].set(3.0, 0, 4.6, { L: [-50, -100], R: [50, -100], turn: -.35, eyes: { o: .6, px: .4 }, mouth: 'rest' });
      S.crate.visible = true; S.crate.position.set(-3.6, 0, 1.2); S.crate.rotation.y = .3;
      glints(S, t, [[-1.1, 1.7, 3.3, w(51), 2.2]]);
    },
    hud() {},
    cam: (u, t, dt, S) => { const A = S.ens.root.position; return { ...camOf(A, -2.6, 1.6, 7.4, 40, 1.05), dof: .55, hand: .01 }; } },
  { name: 'fire12', a: w(58), b: w(65), set: 'deck',
    act(S, t, u) {
      const p1 = sm(w(58), w(59), t), p2 = sm(w(61), w(62), t), pull = Math.max(p1, p2);
      S.ens.set(2.4, 0, 7.0, { L: [-60, -105], R: L2([48, -175], [95, -130], pull), turn: .45, eyes: { o: .95, px: .35 }, brow: { a: p2 > .5 ? -.3 : .1, r: 4 }, mouth: p2 > .5 ? 'frown' : 'AA', mo: .6, lean: .05, armsTop: 1, top: g => { g.beginPath(); g.arc(0, -112, 7, 0, 7); g.fillStyle = '#d9a441'; g.fill(); g.strokeStyle = INK; g.lineWidth = 3; g.stroke(); } });
      S.crew[0].set(2.6, 0, 16.4, { L: [-55, -110], R: L2([55, -110], [95, -150], pull), turn: .35, eyes: { o: .7, px: .5 }, mouth: pull > .6 ? 'OO' : 'AA', mo: .7, lean: .12 * pull, armsTop: 1 });
      S.crew[1].set(0.6, 0, 17.4, { L: [-50, -100], R: [50, -100], turn: .2, eyes: { o: .6, px: .4 }, mouth: 'rest', brow: { a: p2 > .5 ? -.25 : 0, r: 2 } });
      S.crate.visible = true; S.crate.position.set(-3.6, 0, 1.2); S.crate.rotation.y = .3;
    },
    hud(g, t) { lab(g, t, w(58), 'FIRE ONE', { y: 300, s: 76 }); lab(g, t, w(61), 'FIRE TWO', { y: 430, s: 76 }); },
    cam: (u, t, dt, S) => { const A = S.ens.root.position; return { ...camOf(A, -1.7 + u * .2, 1.55, 7.9 - u * .35, 40, 1.15), dof: .5, hand: .01 }; } },
  { name: 'fire3', a: w(65), b: w(72), set: 'deck', whipIn: 1,
    act(S, t, u) {
      const k = t - (w(65) + .25);
      S.ens.set(-1.6, 0, 3.5, { L: [-60, -105], R: [95, -175], turn: .3, eyes: { k: 'shut', o: 1 }, brow: { a: -.4, r: 5 }, mouth: 'scream', lean: -.15, hy: -4, armsTop: 1 });
      S.crew[0].set(4.2, 0, 2.6, { L: [-55, -110], R: [95, -150], turn: -.5, eyes: { k: 'shut' }, mouth: 'scream', lean: .2, hy: -3, armsTop: 1 });
      S.crew[1].set(3.0, 0, 4.6, { L: [-50, -100], R: [50, -100], turn: -.35, eyes: { k: 'shut' }, mouth: 'OO', lean: -.1 });
      S.crate.visible = true; S.crate.position.set(-3.6, 0, 1.2); S.crate.rotation.y = .3;
      S.tube.position.x = 6.5 - (k > 0 && k < .35 ? (1 - k / .35) * .5 : 0);
      if (k > 0) {
        const m = [11.6, 2.5, 2];
        pb(S.spark, S.puff, S.drop);
        if (k < .5) {
          const f = 1 - k / .5;
          S.spark.put(m[0], m[1], m[2], 4.5 * f, '#ffe9b0', 1);
          S.puff.put(m[0] + .8 + k * 3, m[1], m[2], 1.2 + k * 4, '#e8e2d4', .75 * f);
          for (let i = 0; i < 30; i++) S.spark.put(m[0] + k * 14 * (.5 + R1(i)), m[1] + (R1(i + 3) - .5) * 1.2, m[2] + (R1(i + 7) - .5) * 1.2, .4 + R1(i + 9) * .6, '#ffd257', f);
        }
        const tx = 8.2 + Math.min(k, .95) * 19, ty = 2.5 - Math.max(0, k - .15) * (k - .15) * 9;
        if (ty > -1.9 && k < .86) { S.torp.visible = true; S.torp.position.set(tx, ty, 2); S.torp.rotation.set(0, Math.PI / 2, Math.min(.5, k * .8)); S.torp.userData.p.rotation.z = t * 30; } else S.torp.visible = false;
        const hit = k - .857;
        if (hit > 0) { gush(S, 26.4, -1.9, 2.2, hit, 0, { n: 420, h: 4.2, s: 1.5, sp: 1.2 }); if (hit > .15) S.torp.visible = false; }
        pe(S.spark, S.puff, S.drop);
      }
    },
    hud() {},
    cam: (u, t) => { const k = Math.max(0, t - (w(65) + .25)); const sh = k > 0 && k < .6 ? (1 - k / .6) * .05 : 0; return { p: [0.2, 2.7, 1.0], l: [22, 2.3, 2.2], f: 40, dof: .4, shake: sh, hand: .008 }; } },
  // ---------------------------------------------------------------- 5. the run
  { name: 'run', a: w(72), b: w(83), set: 'sea', diss: 1,
    act(S, t, u) {
      const tz = -6 + (t - w(72)) * 14, tx = 4;
      S.torp.visible = true; S.torp.position.set(tx, -.05, tz); S.torp.rotation.set(0, 0, 0); S.torp.userData.p.rotation.z = t * 30;
      const sv = S.sea.userData.u; sv.uS.value.set(tx, tz, 1, 0); sv.uF.value = 1; sv.uW.value = .9;
      pb(S.drop);
      for (let i = 0; i < 30; i++) { const f = i / 30; S.drop.put(tx + (R1(i) - .5) * .6, .12, tz - f * 30, .5 + f * 1.9, '#eef8fa', .8 * (1 - f), 0, 2.4); }
      pe(S.drop);
      gush(S, tx, .1, tz + 3.2, (t - w(72)) * 2.4 % 1, 0, { n: 46, h: .9, s: .55, sp: .85 });
      S.iowaAt(0, 170, 0);
      S.desAt(-10, 0, -75, .12, { foam: 1, wake: 1 });
      glints(S, t, [[tx, .4, tz + 2, w(76), 3]]);
    },
    hud(g, t) { lab(g, t, w(74), 'LIVE TORPEDO', { y: 300, s: 72 }); },
    cam: (u, t) => { const tz = -6 + (t - w(72)) * 14; return { p: [6, 1.1, tz - 8], l: [4, .4, tz + 16], f: 42, dof: .3, hand: .009 }; } },
  // ---------------------------------------------------------------- 6. Iowa turns
  { name: 'turn', a: w(83), b: w(97), set: 'sea',
    act(S, t, u) {
      const k = sm(w(85), w(89), t);
      const ry = k * .55;
      S.iowaAt(-6, 120, ry, { roll: k * .055, pitch: k * .012 });
      const T = S.iowa.userData.turrets;
      if (T) { T[0].rotation.y = -k * .3; T[1].rotation.y = -k * .25; T[2].rotation.y = -k * .5; }
      const sv = S.sea.userData.u; sv.uS.value.set(-6, 120, Math.cos(ry), Math.sin(ry)); sv.uF.value = 1; sv.uW.value = 1.2 * k + .3;
      pb(S.drop);
      const bwp = on(S.iowa, 0, .3, 66);
      for (let i = 0; i < 70; i++) { const p = (t * 1.4 + R1(i)) % 1, s = R1(i + 5) - .5; S.drop.put(bwp[0] + s * 9 * (.3 + p), .2 + p * .8 * R1(i + 8), bwp[2] + s * 9 * (.3 + p) - p * 4, .6 + p * 2, '#eef8fa', .75 * (1 - p), 0, 2); }
      pe(S.drop);
      glints(S, t, [[...on(S.iowa, 0, 14, 16), w(87), 6]]);
    },
    hud(g, t) { lab(g, t, w(84), 'USS IOWA', { y: 300, s: 74 }); },
    cam: mv({ p: [42, 15, 96], l: [-5, 7, 150], f: 38 }, { p: [38, 14, 104], l: [-5, 7, 148], f: 38 }, { dof: .35 }) },
  { name: 'boom', a: w(97), b: w(112), set: 'sea',
    act(S, t, u) {
      S.iowaAt(-6, 120, 0, { roll: .04 });
      const T = S.iowa.userData.turrets;
      if (T) { T[0].rotation.y = -.3; T[1].rotation.y = -.25; T[2].rotation.y = -.5; }
      const k = t - (w(98) + .3);
      const ep = on(S.iowa, 0, 0, -115);
      if (k > 0) boom(S, ep[0], 0, ep[2], k);
      const sv = S.sea.userData.u; sv.uS.value.set(ep[0], ep[2], 0, 1); sv.uF.value = clamp(1.2 - k * .15); sv.uW.value = .8;
      glints(S, t, [[...on(S.iowa, 0, 14, 16), w(100), 5]]);
    },
    hud(g, t) { lab(g, t, w(99), '3,000 YARDS', { y: 300, s: 74 }); },
    cam: (u, t, dt, S) => { const e = on(S.iowa, 0, 0, -115); const k = t - (w(98) + .3); const sh = k > 0 && k < .8 ? (1 - k / .8) * .05 : 0; return { p: [e[0] + 25 - u * 3, 9.5, e[2] - 34 + u * 4], l: [e[0], 5.0, e[2]], f: 38, dof: .4, hand: .012, shake: sh }; } },
  // ---------------------------------------------------------------- 7. under arrest
  { name: 'arrest', a: w(112), b: w(124), set: 'deck', diss: 1,
    act(S, t, u) {
      for (let i = 0; i < 6; i++) {
        S.crew[i].set(-5.6 + i * 2.24, 0, -12.6 + (i % 2) * 1.1, { L: [-62, -108], R: [62, -108], turn: (i % 2 ? .1 : -.1), eyes: { o: .55 + .2 * R1(i), py: .2 }, brow: { a: -.25, r: 2 }, mouth: ['frown', 'wob', 'rest'][i % 3], lean: (i % 2 ? .03 : -.03) });
      }
      S.ens.set(-6.6, 0, -10.4, { L: [-60, -105], R: [60, -105], turn: .3, eyes: { o: .7, py: .3 }, brow: { a: -.3, r: 3 }, mouth: 'frown' });
      const mx = lerp(-9, 9, sm(w(113), w(121), t));
      S.mp.set(mx, 0, -8.5, { ...walk(t * 7.5, 16), L: [-60, -100], R: L2([-60, -100], [95, -130], sm(w(117), w(119), t)), turn: 0, eyes: { o: .9, px: mx > 0 ? .5 : -.5 }, brow: { a: .15, r: 3 }, mouth: 'rest' });
      
    },
    hud() {},
    cam: mv({ p: [3.5, 2.4, 4], l: [-2, 1.6, -12], f: 40 }, { p: [-2.5, 2.2, 3], l: [-1, 1.5, -12], f: 40 }, { dof: .5 }) },
  // ---------------------------------------------------------------- 8. the President
  { name: 'fdrA', a: w(124), b: w(130), set: 'cabin', diss: 1,
    act(S, t, u) {
      const k = sm(w(126), w(128), t);
      S.fdr.set(0, 1.0, -4.0, { noLegs: 1, L: [-75, -118], R: L2([75, -118], [92, -165], k), lean: .05, eyes: { o: .95, px: .15, py: .1 }, brow: { r: 2 }, mouth: k > .5 ? 'AA' : 'rest', mo: .6, hy: -2 });
      S.capt.set(2.8, 0, -.6, { L: DL, R: L2(DR, [98, -178], k), turn: -.55, eyes: { o: .9, px: -.3 }, brow: { r: 3, a: .1 }, mouth: 'rest' });
      
    },
    hud() {},
    cam: mv({ p: [-2.2, 2.05, 3.6], l: [.2, 1.75, -3.6], f: 38 }, { p: [-2.0, 2.0, 3.0], l: [.1, 1.72, -3.8], f: 38 }, { dof: .55 }) },
  { name: 'fdrB', a: w(130), b: w(139), set: 'cabin',
    act(S, t, u) {
      const sp = talk(t, 7);
      S.fdr.set(0, 1.0, -4.0, { noLegs: 1, L: [-75, -118], R: L2([75, -118], [88, -172], sm(w(131), w(133), t)), lean: .04 + .03 * Math.sin(t * 1.4), eyes: { o: 1, px: .1 }, brow: { r: 3, a: -.1 }, ...sp, hy: -1 });
      S.capt.set(2.8, 0, -.6, { L: L2([98, -178], DL, sm(w(134), w(136), t)), R: DR, turn: -.55, eyes: { o: .9, px: -.3 }, mouth: 'rest' });
      
    },
    hud() {},
    cam: mv({ p: [-1.9, 1.95, 2.9], l: [.1, 1.72, -3.8], f: 38 }, { p: [-1.7, 1.9, 2.4], l: [.05, 1.72, -3.9], f: 38 }, { dof: .65 }) },
  // ---------------------------------------------------------------- 9. Okinawa
  { name: 'dive', a: w(139), b: w(152), set: 'sea', diss: 1,
    act(S, t, u) {
      const q = swell(S, t, .7);
      const k = sm(w(143), w(149), t);
      S.desAt(-4, q.y, -10 + u * 6, -.4 - k * .5, { ...q, foam: 1, wake: 1, roll: k * .05 });
      const p0 = [95, 70, 130], p1 = [-14, 6, 18];
      const f = sm(w(141), w(151), t);
      const px = lerp(p0[0], p1[0], f), py = lerp(p0[1], p1[1], f), pz = lerp(p0[2], p1[2], f);
      const dx = p1[0] - p0[0], dz = p1[2] - p0[2];
      S.valAt(px, py, pz, Math.atan2(dx, dz), { pitch: .62, roll: -.25 * Math.sin(f * Math.PI) });
      if (S.val.userData.prop) S.val.userData.prop.rotation.z = t * 40;
      glints(S, t, [[...on(S.des, 0, 7.6, 13.4), w(145), 4.5]]);
    },
    hud(g, t) { lab(g, t, w(141), 'OKINAWA · 1945', { y: 310, s: 64 }); },
    cam: (u, t) => { const f = sm(w(141), w(151), t); const px = lerp(95, -14, f), py = lerp(70, 6, f), pz = lerp(130, 18, f);
      return { p: [px - 13 - u * 3, py * .6 + 2, pz + 17 - u * 3], l: [px, py, pz], f: 40, dof: .35, hand: .008 }; } },
  { name: 'crash', a: w(152), b: w(163), set: 'sea', whipIn: 1,
    act(S, t, u) {
      const q = swell(S, t, .7);
      S.desAt(-4, q.y, -4, -.9 + sm(w(156), w(162), t) * .3, { ...q, foam: 1, wake: 1, roll: .04 });
      const k = t - (w(152) + .35);
      if (k >= 0) {
        const f = clamp(k / 1.9);
        const px = lerp(34, 6, f), pz = lerp(46, 16, f), py = lerp(13, .3, f * f);
        if (py > .4) { S.valAt(px, py, pz, Math.atan2(-28, -30), { pitch: .48 + f * .5, roll: .26 }); S.val.visible = true; }
        else {
          S.val.visible = false;
          const ik = t - (w(152) + .35 + 1.9);
          if (ik >= 0 && ik < 1.6) { gush(S, px, 0, pz, ik, 0, { n: 900, h: 8, s: 5.0, sp: 2.0 }); if (ik < .2) { pb(S.spark); S.spark.put(px, 1.2, pz, 9 * (1 - ik / .2), '#fff0c4', 1); pe(S.spark); } }
        }
        if (S.val.userData.prop) S.val.userData.prop.rotation.z = t * 40;
        const ek = t - (w(161) + .2);
        if (ek > 0) { boom(S, -7, -1.2, 3, ek); if (ek > .1) S.des.position.y += Math.sin(Math.min(1, ek * 1.4) * Math.PI) * 1.1; }
      }
      glints(S, t, [[...on(S.des, 0, 7.6, 13.4), w(157), 4]]);
    },
    hud() {},
    cam: (u, t) => { const e2 = t - (w(161) + .2); const sh = e2 > 0 && e2 < .9 ? (1 - e2 / .9) * .06 : 0; return { p: [12, 2.6, 28], l: [-6, 5, 6], f: 32, dof: .4, shake: sh, hand: .01 }; } },
  // ---------------------------------------------------------------- 10. she goes down
  { name: 'sink', a: w(163), b: w(170), set: 'sea',
    act(S, t, u) {
      const k = sm(w(164), w(169), t);
      S.desAt(-4, -3.2 * k, -2, -.15, { pitch: -.32 * k, roll: .06 * k, foam: .6, wake: 0 });
      pb(S.drop);
      const c = on(S.des, 0, 0, 0);
      for (let i = 0; i < 90; i++) { const a = i / 90 * TAU + t * .3, r = 24 + R1(i) * 9; S.drop.put(c[0] + Math.cos(a) * r * .5, .08, c[2] + Math.sin(a) * r, .07 + R1(i + 4) * .16, '#eef8fa', .5 * k, 0, 2); }
      pe(S.drop);
      glints(S, t, [[...on(S.des, 0, 5, 8), w(166), 4]]);
    },
    hud() {},
    cam: mv({ p: [30, 6, 44], l: [-6, 1, 0], f: 46 }, { p: [26, 5, 38], l: [-5, 0, -2], f: 46 }, { dof: .35 }) },
  { name: 'rafts', a: w(170), b: w(184), set: 'sea',
    act(S, t, u) {
      const k = sm(w(171), w(177), t);
      S.desAt(-30, -8 - k * 8, -60, -.15, { pitch: -.5, foam: .3, wake: 0 });
      const spots = [[2, 5, 0], [-7, 16, 2.6]];
      spots.forEach(([x, z, ry], i) => {
        const r = S.rafts[i]; r.visible = true; r.position.set(x, waveY(x, z, t) * .5 + .1, z); r.rotation.set(Math.sin(t * .9 + i) * .06, ry, Math.sin(t * 1.1 + i * 2) * .07); r.updateMatrixWorld(true);
        for (let j = 0; j < 3; j++) {
          const a = S.surv[i * 3 + j], an = j / 3 * TAU + ry;
          a.set(x + Math.cos(an) * .55, waveY(x, z, t) * .5 + .1, z + Math.sin(an) * .75, {
            L: L2([-60, -105], [-70, -160], Math.abs(Math.sin(t * 2.4 + j + i))), R: L2([60, -105], [70, -160], Math.abs(Math.sin(t * 2.4 + j + i + 1.5))),
            eyes: { o: .95, k: j === 1 ? 'happy' : 0, px: 0 }, brow: { r: 4 }, mouth: j === 2 ? 'grin' : 'smile', hy: Math.sin(t * 3 + j) * 2, lean: .04 * Math.sin(t * 2 + j),
          }, { s: .8 });
        }
      });
      pb(S.drop);
      for (let i = 0; i < 26; i++) { const p = (t * .8 + R1(i)) % 1; S.drop.put(2 + (R1(i + 2) - .5) * 3.4, .06, 5 + (R1(i + 5) - .5) * 4.2, .05 + p * .16, '#eef8fa', .42 * (1 - p), 0, 2); }
      pe(S.drop);
      
    },
    hud(g, t) { lab(g, t, w(180), '0 LOST', { y: 330, s: 88 }); },
    cam: mv({ p: [8.4, 2.2, 13.5], l: [1.2, 1.35, 4.6], f: 38 }, { p: [7.2, 2.1, 11.8], l: [1.0, 1.3, 4.4], f: 38 }, { dof: .55 }) },
  // ---------------------------------------------------------------- 11. remember
  { name: 'end', a: w(184), b: 1e9, set: 'dusk', diss: 1,
    act(S, t, u) {
      const r = S.rafts[0]; r.visible = true; r.position.set(-40, waveY(-40, -70, t) * .5, -70); r.rotation.y = .4; r.updateMatrixWorld(true);
      glints(S, t, [[-40, 1.2, -70, w(187), 4]]);
    },
    hud(g, t) {
      title(g, ['REMEMBER', 'THE WILLIE DEE'], near(t, w(185), .4), 660, 118);
      lab(g, t, w(188), 'TAKE OUT THE PRIMER', { y: 1030, s: 62 });
      const a = sm(w(191) + .4, DUR - .1, t);
      if (a > 0) { g.fillStyle = '#000'; g.globalAlpha = a; g.fillRect(0, 0, 1080, 1920); g.globalAlpha = 1; }
    },
    cam: mv({ p: [8, 2.6, 30], l: [-6, 3.4, -60], f: 44 }, { p: [5, 3.2, 24], l: [-6, 4.2, -60], f: 44 }, { dof: .4, lin: 1 }) },
];
for (const s of SHOTS) if (s.b > 1e8) s.b = DUR;

for (const s of SHOTS) { const c0 = s.cam; s.cam = (u, t, dt, S) => { const r = c0(u, t, dt, S); r.ex = (r.ex ?? 1) * 1.02; return r; }; }
