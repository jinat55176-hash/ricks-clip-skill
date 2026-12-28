import { THREE, Post, clamp, lerp, sm, noise1, V } from './engine.js';
import { Rail } from './world.js';
import { SHOT, DUR, FPS } from './hook.js';

let R, post, cam, W, H, out, og, S;
window.init = async (scale = 1, k3 = 1) => {
  W = Math.round(1080 * scale / 4) * 4; H = Math.round(1920 * scale / 4) * 4;
  await Promise.all(['900 40px Montserrat', '800 40px Montserrat', '600 40px Oswald'].map(f => document.fonts.load(f)));
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  R = new THREE.WebGLRenderer({ canvas: c, antialias: false, preserveDrawingBuffer: true });
  R.setSize(W, H, false); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFShadowMap;
  R.toneMapping = THREE.NoToneMapping; R.outputColorSpace = THREE.LinearSRGBColorSpace;
  post = new Post(R, Math.round(W * k3 / 4) * 4, Math.round(H * k3 / 4) * 4, W, H);
  cam = new THREE.PerspectiveCamera(36, W / H, .1, 900);
  out = document.getElementById('out'); out.width = W; out.height = H; og = out.getContext('2d', { willReadFrequently: true });
  S = new Rail();
  return [[SHOT.name, 0, DUR]];
};

const look = V(0, 0, 0);
window.render = f => {
  const t = Math.min(f / FPS, DUR - .001), u = clamp(t / DUR);
  S.reset(); SHOT.act(S, t, u, t);
  const c = SHOT.cam(u, t), h = c.hand ?? .01;
  cam.position.set(c.p[0] + noise1(t * 1.1, 1) * h, c.p[1] + noise1(t * 1.3, 2) * h, c.p[2] + noise1(t * .9, 3) * h);
  look.set(c.l[0] + noise1(t * 1.2, 4) * h * 1.2, c.l[1] + noise1(t * 1.0, 5) * h * 1.2, c.l[2]);
  cam.fov = c.f ?? 36; cam.updateProjectionMatrix();
  cam.lookAt(look); cam.rotateZ(c.roll ?? 0); cam.updateMatrixWorld();
  S.focus(c.l[0], 0, c.l[2]); S.commit(cam, t, H); const P = S.P;
  if (!S.warm) { S.warm = 1; R.setRenderTarget(post.b1); R.render(S.scene, cam); }
  S.lights(t);
  post.render(S.scene, cam, {
    foc: c.foc ?? 7.4, rng: c.rng ?? 6.2, dof: c.dof ?? .72,
    expo: P.expo * (c.ex ?? 1), sat: P.sat, blo: P.blo, warm: P.warm, cool: P.cool,
    vig: .30, whip: [0, 0], fade: 1,
  });
  og.globalAlpha = 1; og.drawImage(R.domElement, 0, 0);
  captions(og, t);
};

// ---- kinetic captions -------------------------------------------------------
const CAPS = [
  { s: .30, e: 2.85, a: 'WHY DO TRAINS', b: 'CARRY SAND?' },
  { s: 3.02, e: 5.55, a: 'STEEL ON STEEL', b: 'LOSES GRIP.' },
  { s: 5.72, e: 7.85, a: 'SPRINKLE SAND', b: 'ON THE RAIL.' },
  { s: 8.02, e: 9.95, a: 'IT GRIPS. IT PULLS.', b: 'EVERY TIME.' },
];
const ACC = '#ffd45e';
function wrap(g, txt, maxw) {
  const words = txt.split(' '), lines = []; let cur = '';
  for (const w of words) { const q = cur ? cur + ' ' + w : cur + w; if (g.measureText(q).width > maxw && cur) { lines.push(cur); cur = w; } else cur = q; }
  if (cur) lines.push(cur); return lines;
}
function captions(g, t) {
  for (const C of CAPS) {
    if (t < C.s || t > C.e) continue;
    const kin = sm(C.s, C.s + .30, t), kout = 1 - sm(C.e - .30, C.e, t), k = Math.min(kin, kout);
    if (k <= .001) continue;
    const rise = (1 - kin) * 30 + (1 - kout) * -10;
    const gr = g.createLinearGradient(0, H * .46, 0, H);
    gr.addColorStop(0, 'rgba(10,8,14,0)'); gr.addColorStop(.55, `rgba(10,8,14,${.30 * k})`); gr.addColorStop(1, `rgba(10,8,14,${.60 * k})`);
    g.fillStyle = gr; g.fillRect(0, H * .46, W, H * .54);
    g.save(); g.globalAlpha = k; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    g.font = `900 ${Math.round(W * .080)}px Montserrat`;
    g.letterSpacing = `${Math.round(W * .003)}px`;
    let y = H * .755 + rise;
    for (const ln of wrap(g, C.a, W * .84)) {
      g.lineWidth = Math.round(W * .013); g.strokeStyle = 'rgba(12,10,16,.62)'; g.lineJoin = 'round';
      g.strokeText(ln, W / 2, y); g.fillStyle = '#fffdf7'; g.fillText(ln, W / 2, y); y += W * .098;
    }
    g.font = `900 ${Math.round(W * .096)}px Montserrat`;
    for (const ln of wrap(g, C.b, W * .84)) {
      g.lineWidth = Math.round(W * .015); g.strokeStyle = 'rgba(12,10,16,.62)';
      g.strokeText(ln, W / 2, y + W * .012); g.fillStyle = ACC; g.fillText(ln, W / 2, y + W * .012);
      y += W * .112;
    }
    g.restore();
  }
  const kk = sm(.35, 1.1, t) * (1 - sm(8.8, 9.6, t));
  if (kk > .01) {
    g.save(); g.globalAlpha = .86 * kk; g.font = `600 ${Math.round(W * .031)}px Oswald`;
    g.letterSpacing = `${Math.round(W * .011)}px`; g.fillStyle = 'rgba(255,246,228,.94)';
    g.textAlign = 'left'; g.fillText('SEGMENT ZERO · SAND', W * .075, H * .068); g.restore();
  }
}

window.DBG = () => ({ R, post, THREE, cam, S });

// camera test harness: render one frame with an explicit camera override
window.drawCam = async (f, q, o) => {
  const t = Math.min(f / FPS, DUR - .001), u = clamp(t / DUR);
  S.reset(); SHOT.act(S, t, u, t);
  cam.position.set(...o.p); look.set(...o.l);
  cam.fov = o.f ?? 34; cam.updateProjectionMatrix();
  cam.lookAt(look); cam.rotateZ(o.roll ?? 0); cam.updateMatrixWorld();
  S.focus(o.l[0], 0, o.l[2]); S.commit(cam, t, H); const P = S.P;
  if (!S.warm) { S.warm = 1; R.setRenderTarget(post.b1); R.render(S.scene, cam); }
  S.lights(t);
  post.render(S.scene, cam, {
    foc: o.foc ?? 8, rng: o.rng ?? 6.5, dof: o.dof ?? .7,
    expo: P.expo * (o.ex ?? 1), sat: P.sat, blo: P.blo, warm: P.warm, cool: P.cool,
    vig: .30, whip: [0, 0], fade: 1,
  });
  og.globalAlpha = 1; og.drawImage(R.domElement, 0, 0);
  captions(og, t);
  const b = await new Promise(r => out.toBlob(r, 'image/jpeg', q));
  const a = new Uint8Array(await b.arrayBuffer()); let s2 = '';
  for (let i = 0; i < a.length; i += 32768) s2 += String.fromCharCode.apply(null, a.subarray(i, i + 32768));
  return btoa(s2);
};
window.draw = async (f, q) => {
  window.render(f);
  const b = await new Promise(r => out.toBlob(r, 'image/jpeg', q));
  const a = new Uint8Array(await b.arrayBuffer()); let s = '';
  for (let i = 0; i < a.length; i += 32768) s += String.fromCharCode.apply(null, a.subarray(i, i + 32768));
  return btoa(s);
};
