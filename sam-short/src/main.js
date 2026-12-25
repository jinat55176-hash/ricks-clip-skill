import { THREE, Post, clamp, lerp, sm, noise1, V } from './engine.js';
import WORDS from '../data/words.json';
import { SHOTS, DUR, sets } from './story.js';
import { overlay } from './overlay.js';
const FPS = 30; let R, post, cam, W, H, out, og, tmp, tg;
window.init = async (scale = 1, k3 = 1) => {
  W = Math.round(1080 * scale / 4) * 4; H = Math.round(1920 * scale / 4) * 4; await Promise.all(['800 40px Montserrat', '900 40px Montserrat', '600 40px Oswald', '400 40px Slab', '400 40px Elite'].map(f => document.fonts.load(f)));
  const c = document.createElement('canvas'); c.width = W; c.height = H; R = new THREE.WebGLRenderer({ canvas: c, antialias: false, preserveDrawingBuffer: true }); R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap; R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace; post = new Post(R, Math.round(W * k3 / 4) * 4, Math.round(H * k3 / 4) * 4, W, H);
  cam = new THREE.PerspectiveCamera(38, W / H, .1, 900); out = document.getElementById('out'); out.width = W; out.height = H; og = out.getContext('2d', { willReadFrequently: true }); return SHOTS.map(s => [s.name, s.a, s.b]);
};
const look = V(0, 0, 0);
function renderShot(s, t) {
  const S = sets[s.set]; S.reset(); const u = clamp((t - s.a) / (s.b - s.a)); s.act(S, t, u, t - s.a); const c = s.cam(u, t, t - s.a, S); const h = c.hand ?? .012;
  cam.position.set(c.p[0] + noise1(t * 1.1, 1) * h, c.p[1] + noise1(t * 1.3, 2) * h, c.p[2] + noise1(t * .9, 3) * h); look.set(c.l[0] + noise1(t * 1.2, 4) * h * 1.2, c.l[1] - (S.ly ?? 0) + noise1(t * 1.0, 5) * h * 1.2, c.l[2]);
  if (c.shake) { const k = c.shake; cam.position.x += Math.sin(t * 71) * k; cam.position.y += Math.sin(t * 83 + 1) * k; look.y += Math.sin(t * 77) * k; }
  let whip = [0, 0]; const wo = s.whipOut && t > s.b - .15 ? sm(s.b - .15, s.b, t) : 0, wi = s.whipIn && t < s.a + .2 ? 1 - sm(s.a, s.a + .2, t) : 0;
  cam.fov = (c.f ?? 38) * (S.fk ?? 1); cam.up.set(c.roll ?? 0, 1, 0); cam.lookAt(look); if (wo) { cam.rotateY(-s.whipOut * wo * wo * .5); whip = [.32 * wo, 0]; } if (wi) { cam.rotateY(s.whipIn * wi * wi * .5); whip = [.32 * wi, 0]; } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const f = c.sh ?? c.l; S.focus(f[0], 0, f[2]); S.commit(cam, t, H); const P = S.P; if (!S.warm) { S.warm = 1; R.setRenderTarget(post.b1); R.render(S.scene, cam); } S.lights(t); const d = c.foc ?? cam.position.distanceTo(look);
  post.render(S.scene, cam, { con: P.con ?? 1.05, sunDir: S.dir, shaft: P.shaft ?? .9, grade: c.grade ?? 1, foc: d, rng: c.rng ?? Math.max(1.6, d * .55), dof: c.dof ?? .85, expo: P.expo * (c.ex ?? 1), sat: P.sat, blo: P.blo, warm: P.warm, cool: P.cool, vig: P.vig ?? .34, whip, fade: 1 }); return S;
}
const D = 9 / FPS; // dissolve length
window.render = f => {
  const t = Math.min(f / FPS, DUR - .001); let i = SHOTS.findIndex(s => t < s.b); if (i < 0) i = SHOTS.length - 1; const s = SHOTS[i], n = SHOTS[i + 1];
  renderShot(s, t); og.globalAlpha = 1; og.drawImage(R.domElement, 0, 0);
  if (s.diss && i > 0 && t < s.a + D) { const p = SHOTS[i - 1]; renderShot(p, t); og.globalAlpha = 1 - sm(0, D, t - s.a); og.drawImage(R.domElement, 0, 0); og.globalAlpha = 1; }
  overlay(og, W, H, t, s, WORDS);
};
window.
window.draw = async (f, q) => { window.render(f); const b = await new Promise(r => out.toBlob(r, 'image/jpeg', q)); const a = new Uint8Array(await b.arrayBuffer()); let s = ''; for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768)); return btoa(s); };
