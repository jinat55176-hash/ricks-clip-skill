// world.js — the desert single-track line: painted ground, ink-lined props, tank engine, engineer.
import { Set3, ground, road } from './base.js';
import { THREE, Build, mat, lite, V, C, clamp, lerp, sm, rng, skyDome, Puffs, treeField, tufts, decal, canvas, tex, getTex } from './engine.js';
import { ink } from './ink.js';
import { loco, SAND_X, SAND_Z, TEAL, RED } from './loco.js';

const SANDC = ['#c9a678', '#bd9765', '#d3b183', '#b08a5c'];

export const LOC = { x: 0, y: 0.17, z: -7.0, yaw: 0.34 };

export class Rail extends Set3 {
  constructor() {
    super('rail', 'gold', {
      pt: 2, R: 14,
      sun: '#ffd9a4', sp: 3.5, dir: [.46, .60, .62], sky: '#b6cfe8', gnd: '#a8794e', fill: 1.45,
      fog: '#e6c79c', fd: .0042, expo: .96, sat: 1.22, blo: .34,
      warm: [1.06, 1.0, .91], cool: [.92, .97, 1.12],
    });
  }
  build() {
    const r = rng(21);
    const h = (x, z) => .07 * Math.sin(x * .21) * Math.cos(z * .17) + .04 * Math.sin(z * .6) + sm(26, 90, Math.hypot(x, z)) * 2.2;
    this.add(skyDome({ top: '#2f6fb4', mid: '#93bcdc', hor: '#f7d7a6', cloud: '#fff0d8', cshade: '#a89ab0', n: 22, seed: 11, cy: .46 }));
    this.add(ground(300, 64, h, (x, z) => '#' + C('#c69f70').lerp(C('#d8bb8f'), .5 + .5 * Math.sin(x * .17 + z * .11)).getHexString(), 'dirt', 5));

    // ---- ballast + permanent way
    const B = new Build();
    B.box(3.5, .16, 64, '#8d7a63', { p: [0, .04, -14], uv: 1.4 });
    for (let i = 0; i < 90; i++) { const z = 18 - i * .68; B.box(2.5, .12, .22, i % 2 ? '#6d5b46' : '#7d6a52', { p: [(r() - .5) * .1, .16, z], r: [0, (r() - .5) * .03, 0] }); }
    for (let i = 0; i < 900; i++) { const z = 18 - r() * 62, x = (r() - .5) * 3.6, s = .03 + r() * .05; B.box(s, s * .7, s, SANDC[r() * 4 | 0], { p: [x, .12 + r() * .04, z] }); }
    for (const s of [-1, 1]) {
      B.box(.09, .10, 64, '#5d564d', { p: [s * .72, .21, -14] });
      B.box(.12, .05, 64, '#8d8a84', { p: [s * .72, .28, -14] });
    }
    const bl = B.mesh(mat({ vc: true, map: 'dirt', rough: .9, kind: 'lam' }));
    this.add(bl); ink(bl, .012);

    // ---- the engine
    this.loco = this.add(loco());
    this.loco.position.set(LOC.x, LOC.y, LOC.z); this.loco.rotation.y = 0.34;
    this.locoYaw = LOC.yaw;

    // ---- station hut (left, mid distance)
    const H = new Build();
    H.box(3.0, 1.9, 2.4, '#e0cdac', { p: [-6.2, 1.0, -13.5] });
    H.box(3.3, .16, 2.7, '#a8392c', { p: [-6.2, 2.05, -13.5] });
    H.box(3.1, .7, 2.5, '#7d5140', { p: [-6.2, .35, -13.5] });
    H.box(.8, 1.5, .1, '#5a3728', { p: [-5.6, .85, -12.28] });
    H.box(.7, .62, .08, '#2a3a44', { p: [-7.1, 1.35, -12.28] });
    H.box(2.0, .1, .12, '#4a3a2a', { p: [-6.2, 2.05, -12.2] });
    H.box(.2, .55, .2, '#7a6a58', { p: [-6.9, 2.5, -14.2] });
    const hm = H.mesh(mat({ vc: true, map: 'plaster', rough: .8 })); this.add(hm); ink(hm, .018);
    const sign = decal(1.5, .34, (c, W, Hh) => {
      c.fillStyle = '#f2e6cb'; c.fillRect(0, 0, W, Hh); c.strokeStyle = '#6a4a2a'; c.lineWidth = 6; c.strokeRect(4, 4, W - 8, Hh - 8);
      c.fillStyle = '#241d1b'; c.font = `700 ${Hh * .56}px Georgia`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('DRY FORK', W / 2, Hh * .55);
    }, 512, { transparent: false });
    sign.position.set(-6.2, 1.55, -12.26); this.add(sign);
    const glowS = new THREE.Mesh(new THREE.PlaneGeometry(.7, .62), new THREE.MeshBasicMaterial({ color: C('#ffcf8a'), transparent: true, opacity: .92 }));
    glowS.position.set(-7.1, 1.35, -12.27); this.add(glowS);

    // ---- water tower (right, far)
    const W = new Build();
    for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) W.cyl(.12, .14, 4.0, '#6b5238', { p: [7.6 + dx * .9, 2.0, -21 + dz * .9], n: 7 });
    W.cyl(1.5, 1.5, 1.5, '#7d6a52', { p: [7.6, 4.7, -21], n: 20 });
    W.cyl(1.55, 1.55, .12, '#5a4634', { p: [7.6, 4.0, -21], n: 20 });
    for (let i = 0; i < 3; i++) W.tor(1.52, .05, '#4a3a2a', { p: [7.6, 4.15 + i * .5, -21], n: 22 });
    W.cyl(.06, .5, 1.5, '#7d6a52', { p: [7.6, 6.2, -21], n: 16 });
    W.box(1.1, .1, .1, '#6b5238', { p: [7.6, 4.1, -19.3] });
    const wm = W.mesh(mat({ vc: true, map: 'wood', rough: .85 })); this.add(wm); ink(wm, .02);

    // ---- telegraph poles + wires
    const P = new Build();
    const poleZ = [10, 0, -10, -20, -30, -40];
    for (const z of poleZ) {
      P.cyl(.10, .13, 7.0, '#6a5238', { p: [-4.6, 3.5, z], n: 7 });
      P.box(1.5, .08, .08, '#6a5238', { p: [-4.6, 6.5, z] });
      P.box(1.0, .08, .08, '#6a5238', { p: [-4.6, 6.0, z] });
      for (const s of [-1, 1]) P.cyl(.035, .035, .12, '#8fa8b0', { p: [-4.6 + s * .6, 6.62, z], r: [0, 0, 0], n: 6 });
    }
    for (let i = 0; i < poleZ.length - 1; i++) for (const s of [-1, 1]) {
      const z0 = poleZ[i], z1 = poleZ[i + 1];
      P.tube([[-4.6 + s * .6, 6.6, z0], [-4.6 + s * .6, 6.1, (z0 + z1) / 2], [-4.6 + s * .6, 6.6, z1]], .014, '#3a3a38', { n: 12, m: 4 });
    }
    const pm = P.mesh(mat({ vc: true, map: 'wood', rough: .85 })); this.add(pm); ink(pm, .015);

    // ---- distant hills (painted, layered)
    const hb = new Build();
    for (let i = 0; i < 16; i++) {
      const a = -2.6 + i * .34, d = 66 + r() * 60, x = Math.cos(a) * d, z = Math.sin(a) * d - 20;
      hb.sph(16 + r() * 12, ['#b98f6a', '#a8805f', '#c49a72'][i % 3], { p: [x, -6 - r() * 4, z], s: [1.5, .55 + r() * .2, 1.2], n: 14, m: 10 });
    }
    const hm2 = hb.mesh(mat({ vc: true, map: 'dirt', rough: .95, kind: 'lam' })); this.add(hm2);

    // ---- scrub + trees
    const T = [];
    for (let i = 0; i < 26; i++) { const a = r() * 6.28, d = 22 + r() * 40, x = Math.cos(a) * d, z = Math.sin(a) * d - 14; if (Math.abs(x) < 5) continue; T.push({ x, y: h(x, z), z, s: .8 + r() * .7, cols: ['#6e7a3a', '#7d8a44', '#5d6a30'], shape: 'poplar', n: 40 }); }
    this.add(treeField(T, { seed: 4, shake: .02 }));
    const pts = []; for (let i = 0; i < 1500; i++) { const a = r() * 6.28, d = Math.pow(r(), .55) * 26, x = Math.cos(a) * d, z = Math.sin(a) * d - 8; if (Math.abs(x) < 2.2 && z > -20) continue; pts.push([x, h(x, z), z]); }
    this.add(tufts(pts, ['#9a9a58', '#8a8a4a', '#b0a468'], 6, .3));

    // ---- sand heap + shovel in the near foreground
    const SH = new Build();
    SH.sph(.42, '#c9a678', { p: [2.1, .04, -2.4], s: [1.5, .5, 1.2], n: 16, m: 12 });
    SH.sph(.30, '#d8bb8f', { p: [1.85, .02, -2.15], s: [1.3, .45, 1.1], n: 14, m: 10 });
    SH.cyl(.022, .022, 1.15, '#7d5a38', { p: [2.15, .55, -2.35], r: [.35, 0, .5], n: 8 });
    SH.box(.16, .03, .22, '#9a9a96', { p: [1.86, .12, -2.5], r: [.3, .5, .2] });
    const shm = SH.mesh(mat({ vc: true, map: 'dirt', rough: .9 })); this.add(shm); ink(shm, .012);

    // ---- crate platform beside the track
    const CR = new Build();
    CR.box(.92, .55, .92, '#9a7a52', { p: [2.05, .28, -3.55], r: [0, .12, 0], uv: 1 });
    CR.box(.98, .06, .98, '#6d5436', { p: [2.05, .57, -3.55], r: [0, .12, 0] });
    for (const q of [-.2, .2]) CR.box(.96, .06, .05, '#6d5436', { p: [2.05, .28 + q, -3.55], r: [0, .12, 0] });
    CR.box(.62, .48, .62, '#8a6c48', { p: [2.30, .24, -4.55], r: [0, -.3, 0], uv: 1 });
    const cm = this.add(CR.mesh(mat({ vc: true, map: 'wood', rough: .85 }))); ink(cm, .014);

    // shovel driven into the ballast
    const SV = new Build();
    SV.cyl(.022, .022, .78, '#8a6a44', { p: [0, .39, 0], n: 8 });
    SV.box(.16, .02, .24, '#8d9391', { p: [0, -.03, .01], r: [.35, 0, 0] });
    SV.box(.13, .03, .07, '#7b807e', { p: [0, .76, 0], r: [0, 0, .1] });
    const sv = this.add(SV.mesh(mat({ vc: true, rough: .7, spec: .3 })));
    sv.position.set(1.16, .18, -3.34); sv.rotation.set(.10, .5, -.22); ink(sv, .010);


    // ---- actor + sand FX
    this.eng = this.actor({
      coat: '#2f7f8a', coat2: '#26707a', trim: '#1b1517', hat: 'flat', hatC: '#2f7f8a',
      legs: '#3b3a36', boot: '#5a3521', style: 'jacket', hand: '#fbf4e8', strap: true, collar: '#f0e2c2',
    }, { em: .12 });
    // the sand bucket the engineer tips over
    const BK = new Build();
    BK.cyl(.15, .11, .26, '#8a6a46', { p: [0, .13, 0], n: 16 });
    BK.cyl(.135, .135, .02, '#2a211b', { p: [0, .25, 0], n: 16 });
    BK.tor(.145, .012, '#4a3a2a', { p: [0, .19, 0], r: [Math.PI / 2, 0, 0], n: 16 });
    BK.sph(.12, '#d8bb8f', { p: [0, .24, 0], s: [1, .35, 1], n: 12, m: 8 });
    const bk = this.bucket = this.add(BK.mesh(mat({ vc: true, map: 'wood', rough: .85 })));
    ink(bk, .012);

    // brass sand spout on the front of the running board (with a small valve wheel)
    const SP = new Build();
    SP.cyl(.055, .045, .30, '#c08f36', { p: [0, -.15, 0], n: 12 });
    SP.cyl(.07, .07, .05, '#8f6522', { p: [0, 0, 0], r: [0, 0, 0], n: 12 });
    SP.tor(.07, .014, '#8f6522', { p: [0, .02, 0], r: [Math.PI / 2, 0, 0], n: 12 });
    const sp = this.spout = this.add(SP.mesh(mat({ vc: true, map: 'grunge', rough: .45, spec: .4 })));
    sp.position.set(1.14, 1.26, -4.05); ink(sp, .010);

    this.sand = new Puffs(220, false, 'puff'); this.add(this.sand.mesh);
    this.dust = new Puffs(90, false, 'puff'); this.add(this.dust.mesh);
    const heap = new THREE.Mesh(new THREE.SphereGeometry(.26, 14, 10), mat({ map: 'dirt', rough: .95, kind: 'lam', color: '#c9a678' }));
    heap.scale.set(1.5, .5, 1.3); heap.receiveShadow = true; this.add(heap); this.heap = heap;
    heap.position.set(0.95, .21, -3.88);

    // steam at the stack
    this.steam = new Puffs(120, false, 'puff'); this.add(this.steam.mesh);

    this.pt = [
      { x: .2, y: 2.6, z: -4.2, c: '#ffcf8a', i: 1.4, k: .55 },
      { x: -7.1, y: 1.4, z: -12.2, c: '#ffb45e', i: 1.1, k: .5 },
    ];
  }
}
