// Corporal Wojtek: models — the bear, tents, crates, trucks, the ridge, the monastery, the zoo.
import { THREE, Build, mat, lite, V, C, clamp, lerp, sm, rng, decal, canvas, tex, skyDome, Puffs } from './engine.js';
import { loft } from './sub.js';
import { SPECS, INK } from './actor.js';

const PI = Math.PI;
const dull = (o = {}) => mat({ vc: true, map: 'grunge', rough: .66, ...o });
const fur = (o = {}) => mat({ vc: true, map: 'canvas', rough: .95, ...o });

// ------------------------------------------------------------------ the bear
// kind: 'cub' | 'adult'  pose: 'walk' | 'sit' | 'up'
export function bear(o = {}) {
  const root = new THREE.Group();
  const kind = o.kind ?? 'adult', pose = o.pose ?? 'walk';
  const F = o.fur ?? '#7d5636', D = o.dark ?? '#5f402a', L = o.light ?? '#a8804f', NOSE = '#241a14';
  const k = kind === 'cub' ? .55 : 1;                     // size multiplier
  const up = pose === 'up', sit = pose === 'sit';
  const body = new Build(), dark = new Build(), light = new Build(), eye = new Build();

  // torso — barrel chest, heavier at the shoulders
  const cy = up ? .86 : sit ? .62 : .60;
  body.sph(.40, F, { p: [0, cy, 0], s: [1.02, up ? 1.18 : 1.0, up ? .92 : 1.42], n: 22 });
  if (!up) body.sph(.30, F, { p: [0, cy - .04, .30], s: [1.05, 1.02, .95], n: 18 });   // shoulders
  body.sph(.30, F, { p: [0, cy - .02, -.36], s: [1.06, 1.05, .95], n: 18 });           // haunches
  light.sph(.28, L, { p: [0, cy - .06, up ? .18 : .10], s: [.82, up ? 1.05 : .9, up ? .55 : .92], n: 16 }); // belly

  // head
  const hy = up ? 1.58 : cy + .38, hz = up ? .06 : .52;
  body.sph(.30, F, { p: [0, hy, hz], s: [1.0, .98, .94], n: 22 });
  for (const s of [-1, 1]) body.sph(.115, F, { p: [s * .20, hy + .24, hz - .05], s: [1, 1, .62], n: 14 });   // ears
  for (const s of [-1, 1]) dark.sph(.062, D, { p: [s * .20, hy + .245, hz - .02], s: [1, 1, .4], n: 10 });   // ear cups
  light.sph(.145, L, { p: [0, hy - .10, hz + .24], s: [1.18, .92, .92], n: 16 });                            // muzzle
  body.sph(.075, F, { p: [0, hy - .005, hz + .30], s: [1.5, .8, .9], n: 12 });                               // bridge
  dark.sph(.055, NOSE, { p: [0, hy - .045, hz + .385], s: [1.35, .95, .8], n: 12 });                         // nose
  dark.cyl(.006, .006, .10, '#2a1f18', { p: [0, hy - .14, hz + .35], r: [PI / 2, 0, 0], n: 6 });            // mouth
  for (const s of [-1, 1]) {
    eye.sph(.048, '#f6f0e4', { p: [s * .125, hy + .045, hz + .245], s: [1, 1.05, .5], n: 12 });
    eye.sph(.030, '#20160f', { p: [s * .128, hy + .045, hz + .278], s: [1, 1.1, .5], n: 10 });
    eye.sph(.010, '#ffffff', { p: [s * .117, hy + .064, hz + .292], n: 6 });
    body.sph(.055, D, { p: [s * .135, hy + .115, hz + .235], s: [1.25, .34, .3], n: 8 });                  // brow
  }

  // legs
  const front = up ? -1 : 1;
  if (up) {
    for (const s of [-1, 1]) {
      body.cyl(.115, .135, .40, F, { p: [s * .30, cy + .30, .18], r: [-.55, 0, s * .18], n: 12 });
      body.sph(.135, D, { p: [s * .335, cy + .56, .34], s: [1, 1, 1], n: 12 });                             // paw
    }
    for (const s of [-1, 1]) {
      body.cyl(.135, .16, .40, F, { p: [s * .19, .34, 0], n: 12 });
      dark.sph(.16, D, { p: [s * .19, .13, .02], s: [1, .85, 1.15], n: 12 });
    }
  } else if (sit) {
    for (const s of [-1, 1]) {
      body.cyl(.12, .14, .34, F, { p: [s * .22, .30, .28], r: [.3, 0, 0], n: 12 });
      dark.sph(.145, D, { p: [s * .22, .11, .40], s: [1, .8, 1.2], n: 12 });
      body.cyl(.15, .17, .26, F, { p: [s * .26, .22, -.22], r: [-.2, 0, 0], n: 12 });
      dark.sph(.17, D, { p: [s * .27, .10, -.05], s: [1, .75, 1.3], n: 12 });
    }
  } else {
    for (const s of [-1, 1]) for (const [z, r] of [[.30, .1], [-.30, -.1]]) {
      body.cyl(.095, .115, .30, F, { p: [s * .21, .28, z], r: [r, 0, 0], n: 10 });
      dark.sph(.115, D, { p: [s * .21, .11, z + .02], s: [1, .82, 1.15], n: 10 });
    }
  }
  // tail
  body.sph(.075, F, { p: [0, cy + .02, -.52], n: 10 });

  root.add(body.mesh(fur()), dark.mesh(fur()), light.mesh(fur()), eye.mesh(dull({ rough: .32 })));
  root.scale.setScalar((o.s ?? 1) * k);
  root.userData = { head: [0, hy, hz], pose };
  return root;
}

// ------------------------------------------------------------------ gear
export function crate(w = .8, h = .5, d = .5, col = '#8a6a42') {
  const b = new Build();
  b.box(w, h, d, col, { p: [0, 0, 0], uv: .5 });
  for (const s of [-1, 1]) b.box(w + .04, .06, d + .04, '#6a4e2e', { p: [0, s * h / 2 * .72, 0] });
  b.box(.10, h + .02, d + .04, '#6a4e2e', { p: [0, 0, 0] });
  return b.mesh(dull({ map: 'wood', rough: .8 }));
}

export function tent(b, x, z, ry = 0, sc = 1) {
  const X = (dx, dz) => [x + Math.cos(ry) * dx + Math.sin(ry) * dz, z - Math.sin(ry) * dx + Math.cos(ry) * dz];
  // canvas ridge tent
  b.lathe([[2.1, 0], [1.4, 1.1], [.55, 1.95], [.2, 2.2], [0, 2.24]], '#b7a887', { p: [x, 0, z], n: 4, r: [0, ry + .78, 0], sx: 1, sz: 1.25 });
  b.box(2.2, .06, .06, '#6a5a40', { p: [x, 2.22, z], r: [0, ry + .78, 0] });
  b.box(.7, .9, .08, '#2a231b', { p: [x + Math.sin(ry) * .9, .55, z + Math.cos(ry) * .9], r: [0, ry, 0] });
}

export function truck(o = {}) {
  const b = new Build(), col = o.col ?? '#5d6340';
  b.box(2.0, 1.0, 4.6, col, { p: [0, 1.05, .2], uv: .4 });                     // bed
  b.box(2.02, .55, 1.6, col, { p: [0, 1.15, 2.5], uv: .4 });                    // cab
  b.box(1.7, .5, .1, '#20262a', { p: [0, 1.35, 3.32] });                        // windscreen
  b.box(2.1, .12, 1.0, '#3a4034', { p: [0, .55, 3.5] });                        // bonnet lip
  b.rbox(1.9, .5, 4.0, .1, '#8e8a6a', { p: [0, 1.72, .1] });                    // tilt
  for (const s of [-1, 1]) for (const z of [2.6, -.6, 1.9]) b.cyl(.44, .44, .3, '#22201d', { p: [s * 1.0, .44, z], r: [0, 0, PI / 2], n: 14 });
  b.cyl(.10, .10, .5, '#3a3a34', { p: [-.75, 1.5, 3.1], n: 8 });
  return b.mesh(dull({ rough: .55, metal: .25 }));
}

export function ridge(o = {}) {
  // a low mountain range silhouette for the horizon
  const b = new Build(), r = rng(o.seed ?? 31), N = o.n ?? 9, len = o.len ?? 260;
  for (let i = 0; i < N; i++) {
    const x = -len / 2 + (i + .5) * len / N + (r() - .5) * 12;
    const h = (o.h ?? 46) * (.55 + r() * .75), w = (o.w ?? 46) * (.7 + r() * .6);
    b.lathe([[w * .5, 0], [w * .34, h * .38], [w * .16, h * .78], [w * .04, h * .97], [0, h]], o.col ?? '#9a8f7c', { p: [x, 0, (o.z ?? -150) + (r() - .5) * 40], n: 9, r: [0, r() * 6, 0], sx: 1.25, sz: 1 });
  }
  return b.mesh(mat({ vc: true, map: 'stone', rough: .95, kind: 'lam' }));
}

export function monastery() {
  const root = new THREE.Group(), b = new Build(), r = rng(88);
  // hill
  b.lathe([[26, 0], [20, 4], [14, 9], [9, 13], [6, 15]], '#8b7a5f', { p: [0, 0, 0], n: 12, sx: 1.1 });
  // broken walls
  const walls = [[-6, 15.4, 0, 12, 4.2, 1.2], [4, 15.4, 0, 7, 3.0, 1.2], [1.4, 15.4, 5, 1.2, 5.6, 1.2], [1.4, 15.4, -5, 1.2, 4.4, 1.2]];
  for (const [x, y, z, w, h, d] of walls) b.box(w, h, d, '#c3b391', { p: [x, y + h / 2, z], uv: .3 });
  for (let i = 0; i < 12; i++) {                                              // rubble
    const a = r() * 6.28, q = 8 + r() * 8;
    b.rbox(.5 + r() * 1.4, .3 + r() * .5, .5 + r(), .12, '#b3a488', { p: [Math.cos(a) * q, 14.6 + r() * .6, Math.sin(a) * q], r: [0, r() * 3, 0] });
  }
  // bell tower stump
  b.box(1.9, 7.5, 1.9, '#c9b996', { p: [-6, 18.6, 0], uv: .3 });
  b.box(2.2, .4, 2.2, '#a8977a', { p: [-6, 22.5, 0] });
  root.add(b.mesh(mat({ vc: true, map: 'stone', rough: .9, kind: 'lam' })));
  root.userData.yOff = 0;
  return root;
}

export function zooFence(len = 14) {
  const b = new Build();
  for (let i = 0; i <= len; i++) b.cyl(.045, .05, 1.5, '#3a3a36', { p: [-len / 2 + i, .75, 0], n: 6 });
  for (const y of [.35, .95, 1.45]) b.box(len, .05, .05, '#3a3a36', { p: [0, y, 0] });
  b.box(len + 1.2, .18, .18, '#4a4438', { p: [0, 1.62, 0] });
  return b.mesh(dull({ metal: .4, rough: .5 }));
}

export function milkTin() {
  const b = new Build();
  b.cyl(.045, .045, .11, '#d9d2c0', { p: [0, .055, 0], n: 14 });
  b.cyl(.046, .046, .012, '#8a8578', { p: [0, .115, 0], n: 14 });
  b.cyl(.012, .012, .06, '#c9c2b0', { p: [0, .15, .012], n: 6 });
  return b.mesh(dull({ metal: .3, rough: .4 }));
}

export const BEAR_SPECS = { SPECS };
