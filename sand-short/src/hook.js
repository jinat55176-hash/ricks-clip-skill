// hook.js — "Why do trains carry sand?" — one 10 s shot on the desert line.
import { clamp, lerp, sm, noise1 } from './engine.js';

export const DUR = 10, FPS = 30;

const ENG = [2.05, 0.58, -3.55];          // engineer up on the crate beside the buffer beam
const PIPE = [1.14, 1.12, -4.02];         // spout on the front of the buffer beam
const RAIL = 0.26;                        // rail head height
const BUCKET = [1.19, 1.14, -4.52];

export const SHOT = {
  name: 'sand',
  cam: (u, t) => {
    const k = 1 - Math.pow(1 - clamp(u / .88), 2.2);         // ease-out push, then hold
    return {
      p: [lerp(5.20, 4.85, k), lerp(1.82, 1.94, k), lerp(0.10, -0.35, k)],
      l: [lerp(1.52, 1.46, k), lerp(1.10, 1.18, k), -4.30],
      f: lerp(35, 33.5, k),
      roll: lerp(-0.030, -0.012, k),
      hand: .008, foc: 4.6, rng: 4.4, dof: .68,
    };
  },
  act(S, t, u, dt) {
    // ---- the engineer: tips the sand bucket onto the rail
    const point = sm(.30, .90, dt) * (1 - sm(3.2, 3.9, dt));
    const pour = sm(2.2, 2.9, dt) * (1 - sm(7.0, 7.9, dt));
    const open = sm(2.0, 2.8, dt) * (1 - sm(7.2, 8.2, dt));
    const br = Math.sin(t * 1.9);
    S.eng.set(ENG[0], ENG[1], ENG[2], {
      L: [lerp(-96, -120, pour), lerp(-74, -96, pour)],
      R: [lerp(42, 40, pour), lerp(-62, -66, pour)],
      eyes: { o: .16, px: -.62, py: .42 }, brow: { a: .34, r: -1 },
      mouth: pour > .45 ? 'talk' : 'rest', turn: -.14, tilt: -.06,
      sq: .015 * br, bob: 1.4 * br, lean: .03,
      fl: [-14, 0], fr: [14, 0],
    }, { s: .36 });

    // ---- sand leaving the pipe (grains loop down the chute)
    S.sand.begin();
    if (open > .02) {
      for (let i = 0; i < 300; i++) {
        const uu = ((i / 300) + t * 1.5 + i * .009) % 1;
        const spread = .014 + uu * .07;
        const x = PIPE[0] - uu * .24 + Math.sin(i * 2.3) * spread;
        const z = PIPE[2] + uu * .14 + Math.cos(i * 1.7) * spread;
        const y = PIPE[1] - (PIPE[1] - RAIL) * Math.pow(uu, .55);
        S.sand.put(x, y, z, .016 + uu * .034, uu > .70 ? '#f6e7c8' : '#e2c69c', (1 - uu * .22) * open);
      }
    }
    S.sand.end();

    // ---- dust kicked up where the sand lands + the heap growing under the pipe
    S.dust.begin();
    for (let i = 0; i < 26; i++) {
      const ph = (t * .55 + i * .137) % 1;
      S.dust.put(PIPE[0] + Math.sin(i * 3.1) * .16 * ph + .04, RAIL + .06 + ph * .34,
        PIPE[2] + Math.cos(i * 2.4) * .16 * ph, .16 + ph * .42, '#d8c3a2', .3 * (1 - ph) * open);
    }
    S.dust.end();
    const gk = .55 + .65 * sm(2.2, 7.6, dt);
    S.heap.scale.set(1.4 * gk, .45 * gk, 1.2 * gk);
    S.heap.position.set(0.95, .21, -3.88);

    // ---- stack steam
    S.steam.begin();
    for (let i = 0; i < 34; i++) {
      const ph = (t * .32 + i * .11) % 1;
      S.steam.put(0.45 + Math.sin(i * 1.7 + t * .5) * .5 * ph, 3.42 + ph * 2.6,
        2.2 + Math.cos(i * 1.1 + t * .4) * .45 * ph - 7, .5 + ph * 1.9, '#f6efe0', .34 * (1 - ph));
    }
    S.steam.end();

    // ---- the tipped bucket follows the hands
    if (S.bucket) { S.bucket.visible = false; }
    if (S.spout) { S.spout.rotation.z = -.15 - .25 * open; }
  },
};
