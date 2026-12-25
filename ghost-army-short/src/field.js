import { Set3, ground, road } from './base.js';
import { THREE, Build, mat, V, C, clamp, lerp, sm, rng, skyDome, Puffs, treeField, tufts, decal, canvas, tex, getTex } from './engine.js';
import * as M from './models.js';
import { SPECS } from './actor.js'; import { lite } from './engine.js'; const giS = SPECS.gi;
export function trackMarks(L, W = 2.3) { // two tread ruts revealed up to uP metres
  const [c, g] = canvas(128, 128); g.clearRect(0, 0, 128, 128); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(58,38,24,.92)'; g.fillRect(6, i * 32 + 3, 116, 20); g.fillStyle = 'rgba(150,116,80,.8)'; g.fillRect(6, i * 32 + 23, 116, 5); } const t = tex(c, 1); const u = { uP: { value: 0 } }; const grp = new THREE.Group();
  for (const s of [-1, 1]) { const q = new THREE.PlaneGeometry(.55, L, 1, 60); q.rotateX(-Math.PI / 2); q.translate(s * W / 2 * .74, .05, -L / 2); const U = q.attributes.uv; for (let i = 0; i < U.count; i++) U.setY(i, U.getY(i) * L / .9); const m = new THREE.Mesh(q, lite({ map: t, transparent: true, dw: false, po: -3, u, fpars: 'uniform float uP;', fmain: `if(vU.y*.9>uP)discard;` })); m.frustumCulled = false; grp.add(m); } grp.userData.u = u.uP; return grp; }
const G = ['#6f7f35', '#86923f', '#5d6f31', '#97993f'], A = ['#c98a2e', '#d9a53a', '#b8692c', '#a8963a'], R = ['#b8452a', '#cf6a2c', '#d98a34'];
export const fh = (x, z) => { const d = Math.hypot(x, z + 10); return .16 * Math.sin(x * .21) * Math.cos(z * .17) * sm(16, 30, d) + sm(55, 190, d) * (13 + 9 * Math.sin(x * .021 + 1) * Math.cos(z * .017)) ; };
export class Field extends Set3 {
  constructor(p = 'day', o = {}) { super('field', p, o); }
  build() {
    const s = this.scene, r = rng(12), day = this.P.sun === '#ffe3b4';
    this.sky = this.add(day ? skyDome({ top: '#3f7fbe', mid: '#86b4da', hor: '#dfe3d6', cloud: '#fff4e0', cshade: '#a9b7cf', n: 34, seed: 8 }) : skyDome({ top: '#5a5f94', mid: '#c98a86', hor: '#ffcf8a', cloud: '#ffc890', cshade: '#8d6f92', n: 38, seed: 8, cy: .54 }));
    this.add(ground(620, 120, fh, (x, z) => { const n = .5 + .5 * Math.sin(x * .13 + Math.sin(z * .11) * 2), m = .5 + .5 * Math.sin(z * .23 + x * .07); const far = sm(40, 120, Math.hypot(x, z)); return '#' + C('#c9cf86').lerp(C('#e6c878'), n * .55).lerp(C('#a3b866'), m * .4).lerp(C(['#cdb568', '#9fb560', '#dcc67a', '#8aa657'][Math.floor(Math.abs(x * .03 + 7) + Math.abs(z * .04)) % 4]), far * .8).getHexString(); }));
    this.add(road([[14, -140], [10, -70], [7.2, -34], [7.4, -12], [7.0, 6], [5.5, 26], [3, 60]], 3.6, fh, 'dirt', '#e8d6b4'));
    const T = [], tr = (x, z, s, cols, k = {}) => T.push({ x, y: fh(x, z) - .1, z, s, cols, ...k });
    for (const [x, z, sz, c] of [[-7.5, -13, 1.7, G], [-10.5, -11, 1.5, A], [-5.6, -17, 1.8, G], [13.5, -15, 2.1, A], [16, -11, 1.6, G], [12.5, -22, 1.9, G], [-19, -10, 1.9, G], [-23, -18, 2.2, A], [3.2, -30, 1.9, G], [-1, -33, 2.0, A], [-16, 8, 2, G], [18, 4, 2, A]]) tr(x, z, sz, c, { n: 90 });
    for (let i = 0; i < 9; i++) tr(11.2 + i * .35, -36 - i * 7, 1.6, G, { shape: 'poplar', n: 54 });
    for (let i = 0; i < 95; i++) { const a = r() * 6.28, d = 46 + r() * 95, x = Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - 11) < 6) continue; tr(x, z, 2 + r() * 1.8, r() < .62 ? G : r() < .7 ? A : R, { n: 22 }); }
    this.trees = this.add(treeField(T, { seed: 4, shake: .035 }));
    const fhse = M.farmhouse(); fhse.position.set(-6, 0, -25); fhse.rotation.y = .35; this.add(fhse); const h2 = M.farmhouse(); h2.position.set(17, 0, -33); h2.rotation.y = -.7; h2.scale.setScalar(.9); this.add(h2);
    const ch = M.church(); ch.position.set(-2.5, fh(-2, -88), -88); ch.scale.setScalar(1.25); this.add(ch); for (let i = 0; i < 6; i++) { const h = h2.clone(); h.position.set(-20 + i * 7.5, fh(-20 + i * 7.5, -80), -78 - (i % 3) * 5); h.rotation.y = i; h.scale.setScalar(1); this.add(h); }
    this.add(M.hay([[10.4, 0, -4.2, .4], [11.9, 0, -5, 1.2], [-9.5, 0, -6.5, .8], [-11.2, 0, -7.2, .2], [-10.3, 1.3, -6.9, .5, .95]]));
    this.add(M.fence([[4.6, -34], [4.7, -30], [4.6, -26], [4.7, -22], [4.5, -18], [4.7, -15], [4.6, -12]])); this.add(M.fence([[9.6, -9], [9.7, -12], [9.8, -15], [9.7, -18], [9.8, -22], [9.9, -27]]));
    const sp = M.signpost(['STE-MÈRE-ÉGLISE', 'CHERBOURG 38 KM']); sp.position.set(5.0, 0, -6.6); sp.rotation.y = -.15; this.add(sp);
    const b = new Build(); M.crate(b, -4.6, 0, -3.4, 1, .3); M.crate(b, -5.5, 0, -2.7, .9, -.2); M.crate(b, -4.9, .7, -3.2, .75, .6); M.jerry(b, -4.0, 0, -2.5, .4); M.jerry(b, -3.6, 0, -2.7, -.3); M.jerry(b, -5.0, 0, -1.9, .1); for (let i = 0; i < 60; i++) { const x = (r() - .5) * 34, z = (r() - .5) * 34 - 4, q = .05 + r() * .13; b.sph(q, ['#a89c88', '#8d8272', '#b9ad98'][i % 3], { p: [x, q * .3, z], s: [1.2, .7, 1], n: 7, m: 5 }); } this.add(b.mesh(mat({ vc: true, map: 'wood', kind: 'lam' })));
    const tn = M.tent(); tn.position.set(-8.6, 0, -1.5); tn.rotation.y = .5; this.add(tn); const t2 = M.tent('#9a9468'); t2.position.set(-13, 0, 1.4); t2.rotation.y = .9; this.add(t2);
    const tk = M.truck(); tk.position.set(-3.6, 0, -9.5); tk.rotation.y = .65; this.truck = this.add(tk);
    const pt = []; for (let i = 0; i < 5200; i++) { const a = r() * 6.28, d = Math.pow(r(), .62) * 34, x = Math.cos(a) * d + 1, z = Math.sin(a) * d - 6; if (Math.abs(x - 7.2) < 1.9) continue; pt.push([x, fh(x, z) - .02, z]); } this.add(tufts(pt, ['#c9cd72', '#aebd5c', '#e0cf82', '#8ea64c', '#d9b968'], 3, .36));
    const fl = new Build(); for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = 4 + r() * 18, x = Math.cos(a) * d, z = Math.sin(a) * d - 3; if (Math.abs(x - 7.2) < 2) continue; fl.sph(.045, ['#d9402c', '#f3ead6', '#e2b63e'][i % 3], { p: [x, .2 + r() * .14, z], n: 6, m: 4 }); } this.add(fl.mesh(mat({ vc: true, kind: 'lam' }), false));
    // movable hero props
    this.tank = new M.Tank({ num: 'U.S.A. 3070' }); this.prop(this.tank.root); this.tank2 = new M.Tank({ num: 'U.S.A. 1944' }); this.prop(this.tank2.root);
    this.bk = [M.bicycle('#3f7f8c'), M.bicycle('#a83d38')]; this.bk.forEach(b => this.prop(b));
    this.puff = new Puffs(160); this.add(this.puff.mesh); this.straw = new Puffs(200, false, 'tuft'); this.add(this.straw.mesh);
    for (const k of ['guard', 'french', 'french2', 'painter', 'thesp', 'nerd', 'vet', 'kid']) this[k] = this.actor(k); this.gi = [0, 1, 2, 3, 4, 5, 6, 7].map(i => this.actor(i % 3 === 2 ? { ...giS, hatC: '#6a6d48' } : giS));
    // --- extra props used by later beats
    this.comp = this.prop(M.compressor()); this.doz = this.prop(M.bulldozer()); this.plane = this.prop(M.reconPlane()); this.dial = this.prop(M.dial(.62, M.dialFace));
    { const b = new Build(); b.rbox(3.6, .16, 6.4, .05, '#6a4a30', { p: [0, .1, 0] }); for (const z of [-3, 3]) b.box(3.6, .2, .12, '#8a2f2c', { p: [0, .1, z] }); b.cyl(.09, .09, 2.6, '#8a2f2c', { p: [2.15, 1.3, 2.9] }); b.rbox(.9, .14, .5, .04, '#6a4a30', { p: [2.0, .1, 2.9] }); this.scale = this.prop(b.mesh(mat({ vc: true, map: 'wood' }))); }
    this.div = this.prop(M.tankInstanced(40)); this.tracks = this.prop(trackMarks(26));
    { const c = new THREE.CatmullRomCurve3([V(0, .4, 0), V(.5, .1, .4), V(1.2, .06, .1), V(1.9, .06, .6), V(2.6, .3, .2)]); const m = new THREE.Mesh(new THREE.TubeGeometry(c, 40, .05, 8), mat({ color: '#2c2927', rough: .5 })); m.castShadow = true; this.hose = this.prop(m); }
    const [tc, tg] = canvas(1024, 768), tt = tex(tc); this.tally = this.prop(M.board(2.5, 1.85, g => { }, '#5a3d28')); const face = this.tally.children[this.tally.children.length - 1]; face.material.uniforms.map.value = tt;
    this.drawTally = n => { const g = tg; g.fillStyle = '#26332c'; g.fillRect(0, 0, 1024, 768); g.fillStyle = 'rgba(255,255,255,.05)'; for (let i = 0; i < 30; i++) g.fillRect((i * 137) % 900, (i * 91) % 700, 160, 18); g.fillStyle = '#f3ead6'; g.font = '900 84px Montserrat'; g.textAlign = 'center'; g.fillText('MISSIONS', 512, 128); g.strokeStyle = '#f3ead6'; g.lineCap = 'round'; for (let i = 0; i < Math.floor(n); i++) { const k = Math.floor(i / 5), j = i % 5, x = 130 + (k % 3) * 290, y = 230 + Math.floor(k / 3) * 270; g.lineWidth = 17; g.strokeStyle = j === 4 ? '#e2694f' : '#f3ead6'; g.beginPath(); if (j < 4) { g.moveTo(x + j * 48 + 4, y); g.lineTo(x + j * 48 - 4, y + 190); } else { g.moveTo(x - 34, y + 160); g.lineTo(x + 180, y + 30); } g.stroke(); } tt.needsUpdate = true; };
    this.extra && this.extra();
  }
}

