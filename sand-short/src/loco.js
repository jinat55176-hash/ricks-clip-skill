// loco.js — painted miniature tank engine (teal boiler, brass bands, oxide-red smokebox door)
import { THREE, Build, mat, decal, V, C } from './engine.js';
import { ink } from './ink.js';

export const TEAL = '#1d7f8e', TEAL2 = '#15646f', BRASS = '#d8a23f', BRASS2 = '#a8762a',
  RED = '#b0392c', RED2 = '#7d241b', INKC = '#241d1b', CREAM = '#f0e2c2', STEEL = '#4c4741';

export const SAND_X = 0.66, SAND_Z = 1.45;   // where the sand pipe meets the rail (local)

export function loco() {
  const g = new THREE.Group();
  const P = new Build();   // painted bodywork
  const Mt = new Build();  // brass / steel
  const Wd = new Build();  // deck, sleepers-ish wood, cab floor
  const RZ = Math.PI / 2;  // cylinder axis along Z

  // ---- frame + decks
  Wd.box(1.72, 0.16, 6.0, '#4a3a2e', { p: [0, 1.0, -0.1], uv: .8 });
  P.box(1.9, 0.30, 0.20, RED, { p: [0, 0.94, 2.78] });                       // buffer beam
  Mt.cyl(0.13, 0.13, 0.22, BRASS, { p: [0.62, 0.92, 2.92], r: [RZ, 0, 0], n: 14 });
  Mt.cyl(0.13, 0.13, 0.22, BRASS, { p: [-0.62, 0.92, 2.92], r: [RZ, 0, 0], n: 14 });
  for (let i = -2; i <= 2; i++) P.box(0.10, 0.42, 0.16, INKC, { p: [i * 0.22, 0.52, 2.86], r: [-0.5, 0, 0] }); // pilot bars

  // ---- smokebox + door
  P.cyl(0.63, 0.63, 0.66, '#2c2523', { p: [0, 1.80, 2.24], r: [RZ, 0, 0], n: 26 });
  P.cyl(0.56, 0.56, 0.07, RED, { p: [0, 1.80, 2.60], r: [RZ, 0, 0], n: 26 });
  Mt.tor(0.545, 0.030, BRASS, { p: [0, 1.80, 2.60], r: [RZ, 0, 0], n: 30 });
  Mt.box(0.46, 0.055, 0.06, BRASS, { p: [0, 1.80, 2.645] });
  Mt.box(0.055, 0.42, 0.06, BRASS2, { p: [0, 1.80, 2.645] });
  Mt.cyl(0.055, 0.055, 0.09, BRASS, { p: [0, 1.80, 2.68], r: [RZ, 0, 0], n: 12 });
  for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832; Mt.cyl(0.013, 0.013, 0.03, BRASS2, { p: [Math.cos(a) * 0.50, 1.80 + Math.sin(a) * 0.50, 2.645], r: [RZ, 0, 0], n: 6 }); }

  // ---- stack
  P.cyl(0.30, 0.26, 0.16, '#2c2523', { p: [0, 2.46, 2.24] });
  P.cyl(0.155, 0.145, 0.66, '#2c2523', { p: [0, 2.86, 2.24], n: 18 });
  Mt.tor(0.165, 0.028, BRASS, { p: [0, 3.18, 2.24], n: 20 });
  Mt.cyl(0.20, 0.155, 0.08, BRASS2, { p: [0, 3.24, 2.24], n: 20 });

  // ---- boiler
  P.cyl(0.62, 0.62, 3.05, TEAL, { p: [0, 1.80, 0.42], r: [RZ, 0, 0], n: 30 });
  for (const z of [1.55, 0.42, -0.66]) Mt.tor(0.632, 0.036, BRASS, { p: [0, 1.80, z], r: [RZ, 0, 0], n: 34 });
  for (const z of [1.86, -1.0]) Mt.tor(0.624, 0.012, CREAM, { p: [0, 1.80, z], r: [RZ, 0, 0], n: 34 });
  for (const s of [-1, 1]) {
    Mt.cyl(0.020, 0.020, 2.9, BRASS2, { p: [s * 0.655, 2.10, 0.42], r: [RZ, 0, 0], n: 8 });   // handrail
    for (let i = 0; i < 5; i++) Mt.cyl(0.026, 0.026, 0.07, BRASS2, { p: [s * 0.638, 2.10, -0.9 + i * 0.66], r: [0, 0, RZ], n: 8 });
    // side tank
    P.box(0.26, 0.62, 1.55, TEAL2, { p: [s * 0.80, 1.62, -0.30] });
    Mt.box(0.28, 0.05, 1.58, BRASS2, { p: [s * 0.80, 1.94, -0.30] });
  }
  // steam dome + sand dome + whistle + valves
  Mt.cyl(0.32, 0.32, 0.10, BRASS2, { p: [0, 2.42, 0.95], n: 22 });
  Mt.sph(0.30, BRASS, { p: [0, 2.52, 0.95], s: [1, 0.92, 1], n: 24, m: 16 });
  Mt.cyl(0.055, 0.055, 0.10, BRASS2, { p: [0, 2.80, 0.95], n: 10 });
  P.cyl(0.28, 0.28, 0.10, RED2, { p: [0, 2.44, 0.10], n: 20 });
  P.cyl(0.25, 0.24, 0.28, RED, { p: [0, 2.62, 0.10], n: 20 });
  P.sph(0.25, RED, { p: [0, 2.78, 0.10], s: [1, 0.55, 1], n: 20, m: 14 });
  Mt.cyl(0.09, 0.09, 0.06, BRASS, { p: [0, 2.88, 0.10], n: 12 });
  Mt.cyl(0.045, 0.045, 0.26, BRASS, { p: [0.16, 2.62, -0.55], n: 10 });
  Mt.tor(0.05, 0.016, BRASS2, { p: [0.16, 2.74, -0.55], n: 10 });
  for (const s of [-1, 1]) { Mt.cyl(0.07, 0.07, 0.22, STEEL, { p: [s * 0.14, 2.60, -0.80], n: 12 }); Mt.cyl(0.088, 0.088, 0.05, BRASS2, { p: [s * 0.14, 2.72, -0.80], n: 12 }); }

  // ---- sand pipe: dome -> front driver -> rail  (the story prop, camera side)
  Mt.cyl(0.045, 0.045, 0.55, BRASS2, { p: [0.44, 2.24, 0.44], r: [0.42, 0, 0], n: 10 });
  Mt.cyl(0.040, 0.040, 0.72, BRASS2, { p: [SAND_X, 1.72, 0.95], r: [0.18, 0, 0], n: 10 });
  Mt.cyl(0.055, 0.045, 0.42, BRASS, { p: [SAND_X, 1.20, 1.28], r: [0.12, 0, 0], n: 10 });
  Mt.cyl(0.075, 0.075, 0.09, BRASS2, { p: [SAND_X, 0.92, 1.36], n: 12 });

  // ---- cab
  P.box(1.68, 1.30, 1.36, TEAL, { p: [0, 1.96, -1.62] });
  P.box(1.84, 0.10, 1.52, '#2c2523', { p: [0, 2.66, -1.62] });
  Mt.box(1.88, 0.045, 1.56, BRASS2, { p: [0, 2.60, -1.62] });
  for (const s of [-1, 1]) {
    P.box(0.05, 0.44, 0.46, '#191617', { p: [s * 0.85, 2.24, -1.42] });
    P.box(0.04, 0.52, 0.54, CREAM, { p: [s * 0.87, 2.24, -1.42] });
    P.box(0.05, 0.40, 0.44, '#191617', { p: [s * 0.85, 2.24, -1.42] });
    Mt.cyl(0.05, 0.05, 0.06, BRASS, { p: [s * 0.89, 2.24, -1.16], r: [0, RZ, 0], n: 10 });
  }
  P.box(1.60, 0.34, 0.08, '#191617', { p: [0, 2.24, -0.94] });               // spectacle plate gap
  Wd.box(1.62, 0.06, 1.30, '#5a4433', { p: [0, 1.36, -1.62] });
  Mt.cyl(0.03, 0.03, 0.40, BRASS2, { p: [0.30, 1.62, -1.15], r: [0, 0, 0.6], n: 8 }); // regulator

  // ---- running boards + steps
  for (const s of [-1, 1]) {
    P.box(0.36, 0.05, 4.20, TEAL2, { p: [s * 0.86, 1.32, -0.30] });
    Mt.box(0.38, 0.02, 4.22, BRASS2, { p: [s * 0.86, 1.35, -0.30] });
    Wd.box(0.16, 0.04, 0.62, '#4a3a2e', { p: [s * 0.98, 0.86, 1.55] });
    P.box(0.14, 0.34, 0.06, INKC, { p: [s * 0.98, 1.02, 1.24] });
  }

  // ---- cylinders, crossheads, rods
  for (const s of [-1, 1]) {
    P.box(0.30, 0.44, 0.60, '#2c2523', { p: [s * 0.78, 0.80, 1.86] });
    P.cyl(0.16, 0.16, 0.09, RED, { p: [s * 0.78, 0.80, 2.17], r: [RZ, 0, 0], n: 18 });
    Mt.cyl(0.075, 0.075, 0.58, BRASS2, { p: [s * 0.62, 1.34, 2.02], r: [0.35, 0, 0], n: 10 });
    Mt.box(0.05, 0.07, 2.3, BRASS2, { p: [s * 0.72, 0.52, 0.42] });          // coupling rod
    Mt.box(0.045, 0.06, 1.3, BRASS, { p: [s * 0.72, 0.40, 1.30] });          // main rod
  }

  // ---- wheels (red disc, brass spokes)
  const wheel = (s, z, r, disc) => {
    Mt.cyl(r, 0.15, 0.15, INKC, { p: [s * 0.62, r, z], r: [0, 0, RZ], n: 26 });
    P.cyl(r * 0.86, r * 0.86, 0.17, disc, { p: [s * 0.62, r, z], r: [0, 0, RZ], n: 26 });
    for (let i = 0; i < 8; i++) { const a = i / 8 * 6.2832; Mt.box(0.06, r * 1.5, 0.055, BRASS2, { p: [s * 0.62, r, z], r: [a, 0, 0] }); }
    Mt.cyl(r * 0.22, r * 0.22, 0.24, BRASS, { p: [s * 0.62, r, z], r: [0, 0, RZ], n: 14 });
  };
  for (const s of [-1, 1]) {
    for (const z of [1.45, 0.30, -0.85]) wheel(s, z, 0.46, RED);
    for (const z of [2.30, 2.72]) wheel(s, z, 0.26, TEAL2);
  }

  // ---- front lamp (warm practical)
  Mt.cyl(0.10, 0.10, 0.16, BRASS, { p: [0, 2.30, 2.62], r: [RZ, 0, 0], n: 14 });
  const lampMat = new THREE.MeshBasicMaterial({ color: C('#ffe6b4') });
  const lamp = new THREE.Mesh(new THREE.CircleGeometry(0.085, 18), lampMat);
  lamp.position.set(0, 2.30, 2.71); g.add(lamp);

  const mp = mat({ vc: true, map: 'plaster', rough: .62, spec: .3 });
  const mm = mat({ vc: true, map: 'grunge', rough: .42, spec: .5 });
  const mw = mat({ vc: true, map: 'wood', rough: .82, kind: 'lam' });
  const body = P.mesh(mp), metal = Mt.mesh(mm), wood = Wd.mesh(mw);
  g.add(body, metal, wood);
  ink(body, 0.020); ink(metal, 0.016); ink(wood, 0.018);

  // nameplate + number (canvas decals)
  const plate = decal(1.15, 0.24, (c, W, H) => {
    c.fillStyle = '#f3e6c8'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#8f6522'; c.lineWidth = H * 0.07; c.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
    c.fillStyle = '#241d1b'; c.font = `700 ${H * 0.52}px Georgia`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('SAND LINE No.7', W / 2, H * 0.54);
  }, 512, { transparent: false });
  plate.position.set(0.628, 1.86, 0.42); plate.rotation.y = Math.PI / 2; g.add(plate);
  const plate2 = plate.clone(); plate2.position.set(-0.628, 1.86, 0.42); plate2.rotation.y = -Math.PI / 2; g.add(plate2);

  g.userData.lamp = lamp;
  return g;
}
