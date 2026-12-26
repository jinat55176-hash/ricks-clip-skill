// Core: math, seeded RNG, procedural painted textures, geometry builder, post stack
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export { THREE, mergeGeometries, RoundedBoxGeometry };

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const sm = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
export const eo = t => 1 - Math.pow(1 - clamp(t), 3);
export const back = t => { t = clamp(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const spring = (t, f = 9, d = 5) => t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * t);
export function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
export const noise1 = (t, s = 0) => (Math.sin(t * 1.7 + s * 5.1) + Math.sin(t * 2.9 + s * 2.3) * .6 + Math.sin(t * 5.3 + s * 7.7) * .3) / 1.9;
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = h => new THREE.Color(h);

export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function tex(c, rep = null, srgb = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); }
  t.anisotropy = 1; return t;
}
function wrapDraw(g, S, x, y, r, fn) { for (const dx of [-S, 0, S]) for (const dy of [-S, 0, S]) if (x + dx > -r && x + dx < S + r && y + dy > -r && y + dy < S + r) { g.save(); g.translate(x + dx, y + dy); fn(); g.restore(); } }
// painterly tile made of thousands of strokes
export function strokes(S, base, cols, n, len, wid, seed, ang = null, alpha = .5) {
  const [c, g] = canvas(S), r = rng(seed); g.fillStyle = base; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = r() * S, y = r() * S, a = ang == null ? r() * 6.28 : ang + (r() - .5) * .7, l = len * (.4 + r()), w = wid * (.4 + r());
    const col = cols[r() * cols.length | 0]; const al = alpha * (.4 + r() * .6);
    wrapDraw(g, S, x, y, l + w, () => { g.globalAlpha = al; g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(Math.cos(a + .3) * l * .5, Math.sin(a + .3) * l * .5, Math.cos(a) * l, Math.sin(a) * l); g.stroke(); });
  }
  return c;
}
const T = {};
export function getTex(n) {
  if (T[n]) return T[n];
  let c, g, r = rng(n.length * 77 + n.charCodeAt(0));
  switch (n) {
    case 'grass': c = strokes(1024, '#77803a', ['#5f6d2c', '#8d9544', '#a5a552', '#4d5c28', '#b8ad5c', '#6e7a34'], 9000, 26, 5, 3, -1.57, .55); break;
    case 'dirt': c = strokes(1024, '#8d6e4c', ['#7a5c3e', '#a28460', '#6a4e36', '#b3956f', '#8a6a49'], 5000, 22, 8, 5, 0, .4);
      g = c.getContext('2d'); for (let i = 0; i < 900; i++) { const x = r() * 1024, y = r() * 1024, s = 1.5 + r() * r() * 9; wrapDraw(g, 1024, x, y, 20, () => { g.globalAlpha = .8; g.fillStyle = '#4b3727'; g.beginPath(); g.ellipse(1.5, 2, s, s * .7, 0, 0, 7); g.fill(); g.fillStyle = ['#a78e70', '#8f7860', '#bca585'][i % 3]; g.beginPath(); g.ellipse(0, 0, s, s * .7, r() * 3, 0, 7); g.fill(); }); } break;
    case 'sand': c = strokes(1024, '#e0d4bb', ['#efe6d2', '#d3c5a7', '#c8b894', '#f3ecdc', '#d9ccae'], 5200, 26, 9, 13, 0, .34);
      g = c.getContext('2d'); for (let i = 0; i < 620; i++) { const x = r() * 1024, y = r() * 1024; g.globalAlpha = .3; g.strokeStyle = r() > .5 ? '#c0b08c' : '#f6efdd'; g.lineWidth = 1 + r(); g.beginPath(); g.moveTo(x - 60, y); g.bezierCurveTo(x - 20, y - 7, x + 20, y + 7, x + 60, y); g.stroke(); }
      for (let i = 0; i < 2400; i++) { g.globalAlpha = .35; g.fillStyle = r() > .5 ? '#8f7f60' : '#ffeacb'; g.fillRect(r() * 1024, r() * 1024, 1.6, 1.6); } break;
    case 'grunge': c = strokes(512, '#dedede', ['#ffffff', '#c6c6c6', '#b4b4b4', '#eeeeee', '#d2cfc8'], 2600, 30, 9, 9, .2, .28);
      g = c.getContext('2d'); for (let i = 0; i < 260; i++) { g.globalAlpha = .35; g.fillStyle = r() > .5 ? '#8c8478' : '#ffffff'; const s = r() * 3.4; g.fillRect(r() * 512, r() * 512, s * (1 + r() * 3), s); } break;
    case 'canvas': c = strokes(512, '#d9d9d2', ['#ffffff', '#bdbdb4', '#c9c9bf'], 1500, 40, 6, 21, 1.57, .3); g = c.getContext('2d'); g.globalAlpha = .13; g.strokeStyle = '#444'; for (let i = 0; i < 512; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); } break;
    case 'wood': c = strokes(512, '#cbbfa9', ['#ffffff', '#b09a7c', '#8a7458', '#ded2be', '#a08a6c'], 2600, 150, 2.2, 31, 0, .38); g = c.getContext('2d');
      for (let i = 0; i < 4; i++) { const y = i * 128; g.globalAlpha = .85; g.fillStyle = '#2e2018'; g.fillRect(0, y, 512, 4); g.globalAlpha = .5; g.fillStyle = '#f0e4cf'; g.fillRect(0, y + 4, 512, 2); }
      for (let i = 0; i < 26; i++) { const y = r() * 512, x = r() * 512; g.globalAlpha = .18 + r() * .2; g.strokeStyle = '#6b563e'; g.lineWidth = 1 + r() * 1.4; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + 90, y + (r() - .5) * 8, x + 200, y + (r() - .5) * 8, x + 300, y + (r() - .5) * 6); g.stroke(); }
      for (let i = 0; i < 6; i++) { const y = r() * 512, x = r() * 512; for (let k = 3; k > 0; k--) { g.globalAlpha = .22; g.strokeStyle = '#5a462f'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(x, y, k * 5, k * 3.2, 0, 0, 7); g.stroke(); } }
      g.globalAlpha = 1; break;
    case 'steel': c = strokes(512, '#dcdfe1', ['#ffffff', '#c9cdcf', '#b9bec1', '#e8eaeb', '#b0b6ba'], 2200, 90, 6, 71, null, .3); g = c.getContext('2d');
      for (const p of [0, 128, 256, 384]) { g.globalAlpha = .55; g.fillStyle = '#6a7175'; g.fillRect(p, 0, 3, 512); g.fillRect(0, p, 512, 3); g.globalAlpha = .35; g.fillStyle = '#f6f8f9'; g.fillRect(p + 3, 0, 2, 512); g.fillRect(0, p + 3, 512, 2); }
      for (let i = 0; i < 15; i++) for (let j = 0; j < 15; j++) { const x = 12 + i * 32 + (j % 2) * 8, y = 12 + j * 32; g.globalAlpha = .5; g.fillStyle = '#7f868a'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); g.globalAlpha = .55; g.fillStyle = '#fbfcfc'; g.beginPath(); g.arc(x - .8, y - .9, 1.4, 0, 7); g.fill(); }
      for (let i = 0; i < 22; i++) { const x = r() * 512, y = r() * 512, h = 30 + r() * 150; const q = g.createLinearGradient(x, y, x + (r() - .5) * 10, y + h); q.addColorStop(0, 'rgba(120,74,44,.5)'); q.addColorStop(1, 'rgba(120,74,44,0)'); g.fillStyle = q; g.fillRect(x - 1.5, y, 3 + r() * 3, h); }
      for (let i = 0; i < 40; i++) { g.globalAlpha = .12 + r() * .18; g.strokeStyle = '#8d9498'; g.lineWidth = 1 + r() * 1.2; const x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (r() - .5) * 90, y + (r() - .5) * 20); g.stroke(); }
      g.globalAlpha = 1; break;
    case 'plaster': c = strokes(512, '#e6e2da', ['#ffffff', '#cfc9bd', '#d9d3c6', '#bfb7a8'], 1600, 26, 14, 41, null, .25); break;
    case 'stone': { [c, g] = canvas(512); g.fillStyle = '#6b6256'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 6; x++) { const ox = (y % 2) * 48; const w = 82 + r() * 10, v = 165 + r() * 60; g.fillStyle = `rgb(${v},${v * .95},${v * .86})`; g.beginPath(); g.roundRect(x * 96 + ox + 4, y * 64 + 4, w, 55, 14); g.fill(); g.globalAlpha = .25; g.fillStyle = '#fff'; g.fillRect(x * 96 + ox + 14, y * 64 + 9, w - 30, 6); g.globalAlpha = 1; } } break;
    case 'tiles': { [c, g] = canvas(512); g.fillStyle = '#5e4a42'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = -1; x < 16; x++) { const v = 170 + r() * 70; g.fillStyle = `rgb(${v},${v * .93},${v * .88})`; g.beginPath(); g.roundRect(x * 32 + (y % 2) * 16 + 1, y * 32, 30, 35, [0, 0, 12, 12]); g.fill(); g.strokeStyle = 'rgba(40,20,15,.45)'; g.stroke(); } } break;
    case 'puff': { [c, g] = canvas(256); for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r() * 62, s = 26 + r() * 36, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d; const q = g.createRadialGradient(x - s * .2, y - s * .3, 0, x, y, s); const v = 200 + 55 * clamp(.6 - (y - 128) / 130); q.addColorStop(0, `rgba(${v},${v},${v},.62)`); q.addColorStop(.6, `rgba(${v * .92},${v * .92},${v * .94},.3)`); q.addColorStop(1, 'rgba(190,190,195,0)'); g.fillStyle = q; g.fillRect(0, 0, 256, 256); } } break;
    case 'glow': { [c, g] = canvas(128); const q = g.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.25, 'rgba(255,255,255,.45)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); } break;
    case 'leaf': { [c, g] = canvas(256); for (let i = 0; i < 260; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = 135 + r() * 120 - (y - 128) * .3; g.save(); g.translate(x, y); g.rotate(r() * 6.28); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 9 + r() * 8, 5 + r() * 4, 0, 0, 7); g.fill(); g.restore(); } } break;
    case 'tuft': { [c, g] = canvas(256, 128); g.lineCap = 'round'; for (let i = 0; i < 90; i++) { const x = 30 + r() * 196, h = 40 + r() * 78, v = 130 + r() * 120; g.strokeStyle = `rgb(${v},${v},${v * .9})`; g.lineWidth = 2 + r() * 3.5; g.beginPath(); g.moveTo(x, 128); g.quadraticCurveTo(x + (r() - .5) * 14, 128 - h * .6, x + (r() - .5) * 56, 128 - h); g.stroke(); } } break;
    case 'feather': { [c, g] = canvas(128); g.translate(64, 64); g.rotate(-.6); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(-54, 0); g.quadraticCurveTo(-10, -26, 50, -4); g.quadraticCurveTo(-6, 24, -54, 0); g.fill(); g.strokeStyle = '#6a5a50'; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(-60, 2); g.quadraticCurveTo(0, -4, 44, -3); g.stroke(); } break;
    case 'chip': { [c, g] = canvas(64); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(8, 16, 48, 32, 6); g.fill(); } break;
    case 'hull': c = strokes(1024, '#d4d6d6', ['#f4f6f6', '#bcc0c0', '#c8ccca', '#e8eaea'], 2600, 46, 9, 77, 1.57, .22); g = c.getContext('2d');
      for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const X = x * 512 + (y % 2) * 256, Y = y * 256; for (const dx of [-1024, 0]) { g.globalAlpha = .05 + r() * .09; g.fillStyle = r() > .5 ? '#ffffff' : '#2a3034'; g.fillRect(X + dx, Y, 512, 256); g.globalAlpha = .7; g.strokeStyle = '#4e5558'; g.lineWidth = 4; g.strokeRect(X + dx, Y, 512, 256); g.globalAlpha = .8; g.strokeStyle = '#ffffff'; g.lineWidth = 2.5; g.strokeRect(X + dx + 4, Y + 4, 512, 256); for (let i = 0; i < 16; i++) for (const q of [18, 238]) { g.globalAlpha = .55; g.fillStyle = '#4a5054'; g.beginPath(); g.arc(X + dx + 16 + i * 32, Y + q + 1.5, 4.6, 0, 7); g.fill(); g.globalAlpha = .95; g.fillStyle = '#fbfdfd'; g.beginPath(); g.arc(X + dx + 15 + i * 32, Y + q - .6, 3, 0, 7); g.fill(); } } }
      for (let i = 0; i < 70; i++) { const x = r() * 1024, y = r() * 1024, l = 40 + r() * 170; g.globalAlpha = .10 + r() * .12; g.fillStyle = i % 3 ? '#5b5f60' : '#8a5a3c'; g.fillRect(x, y, 1.5 + r() * 4, l); } g.globalAlpha = 1; break;
    case 'brush': c = strokes(512, '#e8eaea', ['#ffffff', '#d2d6d6', '#dfe2e2', '#f6f8f8'], 1500, 170, 2.4, 91, 0, .35); g = c.getContext('2d'); for (let i = 0; i < 40; i++) { g.globalAlpha = .16; g.fillStyle = '#8a8a84'; g.fillRect(r() * 512, r() * 512, 20 + r() * 60, 1.2); } g.globalAlpha = 1; break;
    case 'bubble': { [c, g] = canvas(128); const q = g.createRadialGradient(64, 64, 30, 64, 64, 60); q.addColorStop(0, 'rgba(255,255,255,.05)'); q.addColorStop(.75, 'rgba(255,255,255,.30)'); q.addColorStop(.92, 'rgba(255,255,255,.95)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(44, 40, 11, 7, -.7, 0, 7); g.fill(); } break;
    case 'drop': { [c, g] = canvas(64); const q = g.createRadialGradient(28, 26, 2, 32, 32, 30); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.75, 'rgba(215,236,245,.95)'); q.addColorStop(1, 'rgba(180,205,220,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64); } break;
    case 'spark': { [c, g] = canvas(256); g.translate(128, 128); g.globalCompositeOperation = 'lighter'; for (const [L, wd, a] of [[124, 5, 0], [124, 5, Math.PI / 2], [54, 4, Math.PI / 4], [54, 4, -Math.PI / 4]]) { g.save(); g.rotate(a); const q = g.createLinearGradient(-L, 0, L, 0); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, 'rgba(255,255,255,1)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -wd, L, 0); g.quadraticCurveTo(0, wd, -L, 0); g.fill(); g.restore(); } const q = g.createRadialGradient(0, 0, 0, 0, 0, 34); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.3, 'rgba(255,255,255,.5)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(-40, -40, 80, 80); } break;
    case 'water': c = strokes(512, '#8a8a8a', ['#ffffff', '#6a6a6a', '#a8a8a8', '#505050'], 1500, 60, 5, 13, 0, .35); break;
  }
  // ---- every surface map is mastered at 1024 and gets a real micro-detail pass,
  // so close-ups (deck planks, plating, cloth) hold grain instead of soft blobs.
  if (!['puff', 'glow', 'bubble', 'drop', 'spark', 'feather', 'chip', 'tuft'].includes(n)) {
    const B = document.createElement('canvas'); B.width = B.height = 1024;
    const bg = B.getContext('2d'); bg.imageSmoothingEnabled = true; bg.imageSmoothingQuality = 'high';
    bg.drawImage(c, 0, 0, 1024, 1024);
    const mr = rng(n.length * 31 + 7);
    bg.globalCompositeOperation = 'overlay';
    for (let i = 0; i < 14000; i++) {                       // micro grit / tooth
      const x = mr() * 1024, y = mr() * 1024, s = .7 + mr() * 1.9, v = mr() > .5 ? 255 : 0;
      bg.globalAlpha = .04 + mr() * .10; bg.fillStyle = `rgb(${v},${v},${v})`; bg.fillRect(x, y, s, s);
    }
    bg.globalCompositeOperation = 'source-over';
    for (let i = 0; i < 260; i++) {                          // fine scratches, hairline seams
      const x = mr() * 1024, y = mr() * 1024, l = 12 + mr() * 150, a = (mr() - .5) * .5 + (n === 'wood' || n === 'steel' ? 0 : 1.57);
      bg.globalAlpha = .05 + mr() * .10; bg.strokeStyle = mr() > .5 ? '#ffffff' : '#332a24';
      bg.lineWidth = .6 + mr() * 1.1; bg.beginPath(); bg.moveTo(x, y); bg.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); bg.stroke();
    }
    bg.globalAlpha = 1; c = B;
  }
  const t = tex(c, ['puff', 'glow', 'leaf', 'tuft', 'feather', 'chip', 'bubble', 'drop', 'spark'].includes(n) ? null : 1); return T[n] = t;
}

// ---------- "lite" forward shader: one sun (PCF shadow), hemisphere fill, up to 4 practicals, painted specular, fog.
// ~5x cheaper than MeshStandardMaterial on a software rasteriser, and every actor card shares the same lights.
export const CFG = { pt: 0 };
export const LU = { sunD: { value: V(0, 1, 0) }, sunC: { value: V(1, 1, 1) }, skyC: { value: V(1, 1, 1) }, gndC: { value: V(1, 1, 1) }, shM: { value: null }, shX: { value: new THREE.Matrix4() }, fogC: { value: V(1, 1, 1) }, fogD: { value: .01 }, ptP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 0, 1)) }, ptC: { value: [0, 1, 2, 3].map(() => V(0, 0, 0)) }, envS: { value: V(0, 0, 0) }, envH: { value: V(0, 0, 0) }, envG: { value: V(0, 0, 0) }, envB: { value: 0 }, uT: { value: 0 } };
const LIGHTV = `vec3 hemi(vec3 N){return mix(gndC,skyC,N.y*.5+.5);}`;
const PTS = `vec3 pts(vec3 P,vec3 N){vec3 s=vec3(0.);for(int i=0;i<PT;i++){vec3 d=ptP[i].xyz-P;float q=dot(d,d);s+=ptC[i]*max(dot(N,d*inversesqrt(q))*.72+.28,0.)/(1.+q*ptP[i].w);}return s;}`;
export function lite(o = {}) {
  const D = { PT: CFG.pt }; if (o.map) D.MAP = 1; if (o.vc) D.VC = 1; if (o.vlit) D.VLIT = 1; if (o.met) D.MET = 1; else if (o.spec) D.SPEC = 1; if (o.at) D.AT = o.at.toFixed(3); if (o.nosh) D.NOSH = 1; if (o.shk) D.SHK = o.shk.toFixed(3); if (o.inst) D.IC = 1; if (o.vc4) D.VC4 = 1; if (o.emap) D.EMAP = 1;
  const U = { ...LU, map: { value: o.map ? (typeof o.map === 'string' ? getTex(o.map) : o.map) : null }, col: { value: C(o.color ?? '#ffffff') }, em: { value: C(o.em ?? '#000000').multiplyScalar(o.emi ?? 1) }, spec: { value: o.spec ?? 0 }, shin: { value: o.shin ?? 24 }, met: { value: o.met ?? 0 }, wob: { value: o.wob ?? .04 }, rgh: { value: o.rgh ?? 0 }, ...(o.u ?? {}) };
  const m = new THREE.ShaderMaterial({ defines: D, uniforms: U, side: o.side ?? THREE.FrontSide, transparent: !!o.transparent, vertexColors: false, alphaToCoverage: !!o.a2c, depthWrite: o.dw ?? true,
    vertexShader: `uniform vec3 sunD,sunC,skyC,gndC;uniform mat4 shX;uniform vec4 ptP[4];uniform vec3 ptC[4];uniform float uT;varying vec3 vN,vW,vC;varying vec2 vU;varying float vA;
#ifdef VC
attribute vec3 color;
#endif
#ifdef VC4
attribute vec4 color;
#endif
varying vec4 vS;varying vec3 vL;${LIGHTV}
#if PT>0
${PTS}
#endif
${o.vpars ?? ''}
void main(){vU=uv;vC=vec3(1.);vA=1.;
#ifdef VC
vC=color;
#endif
#ifdef VC4
vC=color.rgb;vA=color.a;
#endif
#ifdef USE_INSTANCING_COLOR
vC*=instanceColor;
#endif
vec3 p=position,n=normal;vec4 w;${o.vmain ?? ''}
#ifdef USE_INSTANCING
w=modelMatrix*instanceMatrix*vec4(p,1.);n=mat3(modelMatrix)*mat3(instanceMatrix)*n;
#else
w=modelMatrix*vec4(p,1.);n=mat3(modelMatrix)*n;
#endif
${o.vpost ?? ''}
n=normalize(n);vN=n;vW=w.xyz;vS=shX*vec4(w.xyz+n*.04,1.);vL=hemi(n);
#ifdef VLIT
vL+=sunC*max(dot(n,sunD),0.);
#if PT>0
vL+=pts(vW,n);
#endif
#endif
gl_Position=projectionMatrix*viewMatrix*w;${o.vclip ?? ''}}`,
    fragmentShader: `precision highp sampler2DShadow;uniform vec3 sunD,sunC,skyC,gndC,col,em,fogC;uniform float spec,shin,fogD,met,wob,rgh,envB,uT;uniform vec3 envS,envH,envG;uniform sampler2D map;uniform sampler2DShadow shM;uniform vec4 ptP[4];uniform vec3 ptC[4];varying vec3 vN,vW,vC;varying vec2 vU;varying vec4 vS;varying vec3 vL;varying float vA;
#if PT>0
${PTS}
#endif
float shd(){vec3 q=vS.xyz/vS.w;if(q.x<0.||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;q.z-=.0006;const float e=.9/4096.;return(texture(shM,q+vec3(-e,e*.4,0.))+texture(shM,q+vec3(e,-e*.4,0.))+texture(shM,q+vec3(e*.3,e,0.))+texture(shM,q+vec3(-e*.3,-e,0.)))*.25;}
#ifdef MET
// painted chrome: sky over a hot horizon line, dark break just under it, floor bounce, tall soft boxes indoors
vec3 envf(vec3 r,float rgh){float y=r.y;vec3 up=mix(envH*1.3,envS,smoothstep(0.,.55,y));vec3 dn=mix(envG*(.16+rgh*1.2),envG,1.-smoothstep(-.75,-.02,y));vec3 c=mix(dn,up,smoothstep(-.035-rgh,.03+rgh*.6,y));float a=atan(r.x,r.z);float s=smoothstep(.84,.92,abs(sin(a*2.+.7)))*smoothstep(.06,.16,y)*(1.-smoothstep(.58,.70,y));return c+envH*envB*s;}
#endif
${o.fpars ?? ''}
void main(){vec4 c=vec4(col*vC,vA);
#ifdef MAP
c*=texture2D(map,vU);
#endif
#ifdef AT
if(c.a<AT)discard;
#endif
${o.fmain ?? ''}
#ifdef VLIT
vec3 L=vL;
#else
vec3 N=normalize(vN);
#ifdef DS
if(!gl_FrontFacing)N=-N;
#endif
vec3 L=mix(gndC,skyC,N.y*.5+.5);float nl=dot(N,sunD);
#ifndef NOSH
#ifdef SHK
if(nl>0.)nl*=mix(SHK,1.,shd());
#else
if(nl>0.)nl*=shd();
#endif
#endif
L+=sunC*max(nl,0.);
#if PT>0
L+=pts(vW,N);
#endif
#endif
vec3 o=c.rgb*L;
#ifdef SPEC
vec3 E=normalize(cameraPosition-vW);float hh=max(dot(N,normalize(sunD+E)),0.);o+=sunC*spec*pow(hh,shin)*max(nl,0.)*smoothstep(.0,.2,nl);float fr=1.-max(dot(N,E),0.);o+=skyC*spec*fr*fr*fr*.55;
#endif
#ifdef MET
{vec3 E=normalize(cameraPosition-vW);float g=dot(c.rgb,vec3(.33));vec3 M=normalize(N+wob*vec3(sin(vW.y*7.3+vW.z*2.1),sin(vW.x*6.1+vW.z*4.7)*.7,sin(vW.x*5.3-vW.y*3.9)));vec3 r=reflect(-E,M);float fr=pow(1.-max(dot(M,E),0.),3.5);
vec3 rr=normalize(vec3(r.x*.55,r.y,r.z));vec3 tint=mix(c.rgb*1.55+g*.22,vec3(1.),fr*.82);
vec3 ev=(envf(rr,rgh)*.5+envf(rr,.0)*(.5+.55*fr))*tint;
float coat=(pow(max(dot(reflect(-E,M),sunD),0.),shin*3.)*.5+pow(1.-max(dot(M,E),0.),5.)*.18)*.45;
ev+=envH*envB*coat;
o=o*(1.-met*.64)+ev*met*(.68+.95*fr);
float rs=max(dot(r,sunD),0.),sh=1.;
#ifndef NOSH
sh=shd();
#endif
o+=sunC*spec*sh*(pow(rs,shin)*2.2+pow(rs,shin*.16)*.22)*tint;
#if PT>0
for(int i=0;i<PT;i++){vec3 d=ptP[i].xyz-vW;float q=dot(d,d);float k=max(dot(r,d*inversesqrt(q)),0.);o+=ptC[i]*spec*(pow(k,shin)*2.4+pow(k,shin*.15)*.25)/(1.+q*ptP[i].w)*tint;}
#endif
}
#endif
#ifdef EMAP
o+=em*c.rgb;
#else
o+=em;
#endif
float fz=length(cameraPosition-vW)*fogD;o=mix(fogC,o,exp(-fz*fz));gl_FragColor=vec4(o,c.a);${o.fend ?? ''}}` });
  if (o.side === THREE.DoubleSide && !o.oneN) m.defines.DS = 1; if (o.po) { m.polygonOffset = true; m.polygonOffsetFactor = o.po; m.polygonOffsetUnits = o.po; } return m;
}
export function mat(o = {}) { const { kind, rough = .8, em, emi, ...r } = o; const sp = kind === 'lam' ? 0 : rough < .5 ? .5 : rough < .66 ? .28 : .14; return lite({ ...r, spec: sp || undefined, shin: rough < .5 ? 40 : 18, em, emi }); }

// ---------- geometry builder (merges parts -> single draw call, box-projected UV, vertex colours)
export class Build {
  constructor() { this.g = []; }
  add(geo, col, { p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1], uv = .5, keepUV = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    const m = new THREE.Matrix4().compose(V(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(...(typeof s === 'number' ? [s, s, s] : s)));
    g.applyMatrix4(m); const n = g.attributes.position.count, c = C(col), ca = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { ca[i * 3] = c.r; ca[i * 3 + 1] = c.g; ca[i * 3 + 2] = c.b; }
    g.setAttribute('color', new THREE.BufferAttribute(ca, 3));
    if (!keepUV) { const P = g.attributes.position, N = g.attributes.normal, U = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i)); let u, v; if (ax >= ay && ax >= az) { u = P.getZ(i); v = P.getY(i); } else if (ay >= az) { u = P.getX(i); v = P.getZ(i); } else { u = P.getX(i); v = P.getY(i); } U[i * 2] = u * uv; U[i * 2 + 1] = v * uv; } g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); }
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k);
    this.g.push(g); return this;
  }
  box(w, h, d, col, o = {}) { return this.add(new THREE.BoxGeometry(w, h, d), col, o); }
  rbox(w, h, d, rad, col, o = {}) { return this.add(new RoundedBoxGeometry(w, h, d, o.seg ?? 2, rad), col, o); }
  cyl(r1, r2, h, col, o = {}) { return this.add(new THREE.CylinderGeometry(r1, r2, h, o.n ?? 16, 1, !!o.open), col, o); }
  sph(r, col, o = {}) { return this.add(new THREE.SphereGeometry(r, o.n ?? 16, o.m ?? 12), col, o); }
  tor(r, t, col, o = {}) { return this.add(new THREE.TorusGeometry(r, t, o.m ?? 8, o.n ?? 20, o.arc ?? Math.PI * 2), col, o); }
  tube(pts, r, col, o = {}) { return this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), o.n ?? 16, r, o.m ?? 6), col, o); }
  lathe(pts, col, o = {}) { return this.add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), o.n ?? 24), col, o); }
  ext(pts, depth, col, o = {}) { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(...p) : s.moveTo(...p)); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: o.bev ?? .03, bevelThickness: o.bev ?? .03, bevelSegments: 2, steps: 1 }); g.translate(0, 0, -depth / 2); return this.add(g, col, o); }
  geo() { return mergeGeometries(this.g); }
  // height based fake AO on vertex colours
  ao(y0, y1, lo = .5) { for (const g of this.g) { const P = g.attributes.position, K = g.attributes.color; for (let i = 0; i < P.count; i++) { const f = lerp(lo, 1, sm(y0, y1, P.getY(i))); K.setXYZ(i, K.getX(i) * f, K.getY(i) * f, K.getZ(i) * f); } } return this; }
  mesh(m, cast = true, recv = true) { const x = new THREE.Mesh(this.geo(), m); x.castShadow = cast; x.receiveShadow = recv; return x; }
}
export function decal(w, h, draw, res = 256, o = {}) { const [c, g] = canvas(Math.round(res * w / Math.max(w, h)), Math.round(res * h / Math.max(w, h))); draw(g, c.width, c.height); const t = tex(c); const m = lite({ map: t, transparent: o.transparent ?? true, at: o.at, po: -2, side: o.side, dw: o.transparent === false, em: o.em, emi: o.emi, emap: 1 }); const x = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); x.receiveShadow = true; return x; }

// ---------- sky dome

// ---------- procedural volumetric-looking sky (fbm clouds, sun disk, horizon haze) — pure code
export function skyShader(o = {}) {
  const P = { top: '#1d4a84', mid: '#5b90bd', hor: '#cfe0e4', cloud: '#fffaf0', shade: '#8ea3b8', sun: '#fff3d2', cov: .50, scl: 1.0, sunD: [0, .5, -1], ...o };
  const U = { top: { value: C(P.top) }, mid: { value: C(P.mid) }, hor: { value: C(P.hor) }, cl: { value: C(P.cloud) }, sh: { value: C(P.shade) }, sc: { value: C(P.sun) }, sunD: { value: V(...P.sunD).normalize() }, uT: { value: 0 }, cov: { value: P.cov }, scl: { value: P.scl }, k: { value: P.k ?? 1 } };
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms: U,
    vertexShader: 'varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 top,mid,hor,cl,sh,sc,sunD;uniform float uT,cov,scl,k;varying vec3 w;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        float a=hash(i),b=hash(i+vec2(1.,0.)),c=hash(i+vec2(0.,1.)),d=hash(i+vec2(1.,1.));
        return mix(mix(a,b,f.x),mix(c,d,f.x),f.y);}
      float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<6;i++){s+=a*noise(p);p=p*2.03+vec2(1.7,-2.3);a*=.5;}return s;}
      void main(){
        vec3 d=normalize(w-cameraPosition);
        float y=max(d.y,0.);
        vec3 col=mix(hor,mid,smoothstep(0.,.20,pow(y,.8)));
        col=mix(col,top,smoothstep(.16,.92,y));
        vec3 sd=normalize(sunD);float s=max(dot(d,sd),0.);
        col+=sc*(pow(s,1500.)*11.+pow(s,110.)*.5+pow(s,9.)*.032);
        vec3 band=mix(hor*.80,mid*.92,smoothstep(0.,.12,y));
        col=mix(col,band,smoothstep(.14,0.,y)*.55);
        if(d.y>.008){
          vec2 uv=d.xz/max(d.y,.02);uv*=1.+1.9*exp(-max(d.y,0.)*7.0);
          vec2 q=uv*.60*scl+vec2(uT*.0042,uT*.0019);
          float f=fbm(q*1.05)*.72+fbm(q*2.85+4.1)*.34;
          float f2=fbm(q*6.4+11.3)*.5+fbm(q*13.0-3.7)*.25;
          float dens=smoothstep(cov-.02,cov+.34,f)*.94+smoothstep(cov+.18,cov+.52,f2)*.16;
          dens=clamp(dens,0.,1.);
          vec2 so=normalize(sd.xz+vec2(1e-4,0.))*0.13;
          float fl=fbm((q+so)*1.05)*.72+fbm((q+so)*2.85+4.1)*.34;
          float lit=clamp((dens-smoothstep(cov,cov+.20,fl))*5.0+(1.-dens),0.,1.);
          vec3 cc=mix(sh*1.03,cl,lit);
          cc+=sc*pow(max(dot(d,sd),0.),14.)*.42*(1.-dens);
          col=mix(col,cc,dens*smoothstep(.008,.085,d.y)*.96);
        }
        col=mix(col,hor,0.0);
        gl_FragColor=vec4(col*k,1.);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(520, 48, 32), m); mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.u = U; return mesh;
}

export function skyDome(o) {
  const { top, mid, hor, cloud = '#fff6e2', cshade = '#a9b6cc', n = 26, seed = 4, cy = .52, stars = 0, moon = null, k = 1 } = o;
  const [c, g] = canvas(2048, 1024), r = rng(seed);
  const q = g.createLinearGradient(0, 0, 0, 560); q.addColorStop(0, top); q.addColorStop(.62, mid); q.addColorStop(.93, hor); g.fillStyle = q; g.fillRect(0, 0, 2048, 1024);
  if (stars) for (let i = 0; i < stars; i++) { g.globalAlpha = .3 + r() * .7; g.fillStyle = '#dfe8ff'; const s = r() * r() * 2.4 + .6; g.beginPath(); g.arc(r() * 2048, r() * 460, s, 0, 7); g.fill(); } g.globalAlpha = 1;
  if (moon) { const [mx, my, mr] = moon; const h = g.createRadialGradient(mx, my, 0, mx, my, mr * 7); h.addColorStop(0, 'rgba(200,220,255,.75)'); h.addColorStop(.2, 'rgba(170,200,250,.28)'); h.addColorStop(1, 'rgba(140,170,230,0)'); g.fillStyle = h; g.fillRect(mx - mr * 7, my - mr * 7, mr * 14, mr * 14); g.fillStyle = '#f4f3e4'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill(); g.fillStyle = 'rgba(180,185,190,.5)'; for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(mx + (r() - .5) * mr * 1.3, my + (r() - .5) * mr * 1.3, mr * (.08 + r() * .16), 0, 7); g.fill(); } }
  for (let i = 0; i < n; i++) {
    const cx = r() * 2048, by = 1024 * (cy - .02 - r() * .3 * cy / .5), sc = lerp(1.5, .45, sm(.1, .52, by / 1024)) * (.7 + r() * .7), W = 200 * sc, N = 34;
    const blobs = []; for (let j = 0; j < N; j++) { const u = (r() - .5) * 2, h = (1 - u * u) * 85 * sc * (.3 + r()); blobs.push([cx + u * W, by - h, (24 + r() * 34) * sc * (1.15 - Math.abs(u) * .6)]); }
    for (const [col, dy, al] of [[cshade, 9, .5], [cloud, -5, .55]]) for (const [x, y, s] of blobs) for (const dx of [-2048, 0, 2048]) { if (x + dx < -s || x + dx > 2048 + s) continue; const Q = g.createRadialGradient(x + dx, y + dy * sc, 0, x + dx, y + dy * sc, s); const cc = C(col); const rgb = `${cc.getStyle().match(/\d+/g).slice(0, 3).join(',')}`; Q.addColorStop(0, `rgba(${rgb},${al})`); Q.addColorStop(.65, `rgba(${rgb},${al * .6})`); Q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = Q; g.fillRect(x + dx - s, y + dy * sc - s, 2 * s, 2 * s); }
  }
  const t = tex(c); t.generateMipmaps = false; t.minFilter = THREE.LinearFilter;
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, fog: false, color: new THREE.Color(k, k, k) })); m.renderOrder = -10; m.frustumCulled = false; return m;
}

// ---------- foliage: leaf cards with spherical normals
export function treeField(list, o = {}) { // list: {x,y,z,s,cols:[...],trunk,h,shape}
  const quads = [], trunk = new Build(), r = rng(o.seed ?? 5);
  for (const t of list) {
    const s = t.s, h = t.h ?? 1; const cy = t.y + s * 2.6 * h;
    trunk.cyl(.10 * s, .2 * s, 2.4 * s * h, t.trunk ?? '#4a382c', { p: [t.x, t.y + 1.1 * s * h, t.z], n: 7 });
    if (t.bare) { for (let i = 0; i < 9; i++) { const a = r() * 6.28, L = (.8 + r() * 1.3) * s, yy = t.y + (1.2 + r() * 1.6) * s * h; trunk.cyl(.02 * s, .06 * s, L, t.trunk ?? '#3a2e28', { p: [t.x + Math.cos(a) * L * .33, yy + L * .36, t.z + Math.sin(a) * L * .33], r: [Math.sin(a) * .75, 0, -Math.cos(a) * .75], n: 5 }); } continue; }
    const n = t.n ?? 60;
    for (let i = 0; i < n; i++) {
      let ux = r() * 2 - 1, uy = r() * 2 - 1, uz = r() * 2 - 1; const l = Math.hypot(ux, uy, uz) || 1, k = (.55 + r() * .45) / l; ux *= k; uy *= k; uz *= k;
      let wx = 1.35 * s, wy = 1.5 * s * h; if (t.shape === 'poplar') { wx = .62 * s; wy = 2.6 * s; } if (t.shape === 'pine') { const f = 1 - (uy + 1) / 2; wx = 1.25 * s * (f * .95 + .08); wy = 2.2 * s; }
      quads.push({ x: t.x + ux * wx, y: cy + uy * wy + (t.shape ? s * .5 : 0), z: t.z + uz * wx, nx: ux, ny: uy * .9 + .35, nz: uz, s: s * (.62 + r() * .5) * (t.shape ? .85 : 1), a: r() * 6.28, c: t.cols[r() * t.cols.length | 0], v: .75 + r() * .35 + uy * .22 });
    }
  }
  const grp = new THREE.Group();
  const tm = trunk.mesh(mat({ vc: true, map: 'wood', kind: 'lam' })); grp.add(tm);
  if (quads.length) {
    const g = new THREE.InstancedBufferGeometry(); const b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv); g.setAttribute('normal', b.attributes.normal);
    const N = quads.length, A = new Float32Array(N * 4), Nn = new Float32Array(N * 3), Co = new Float32Array(N * 3), Ro = new Float32Array(N);
    quads.forEach((q, i) => { A.set([q.x, q.y, q.z, q.s], i * 4); const l = Math.hypot(q.nx, q.ny, q.nz); Nn.set([q.nx / l, q.ny / l, q.nz / l], i * 3); const c = C(q.c); Co.set([c.r * q.v, c.g * q.v, c.b * q.v], i * 3); Ro[i] = q.a; });
    g.setAttribute('iA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('iN', new THREE.InstancedBufferAttribute(Nn, 3)); g.setAttribute('iC', new THREE.InstancedBufferAttribute(Co, 3)); g.setAttribute('iR', new THREE.InstancedBufferAttribute(Ro, 1)); g.instanceCount = N;
    const uSh = { value: o.shake ?? .03 }, VP = 'attribute vec4 iA;attribute vec3 iN;attribute vec3 iC;attribute float iR;uniform float uSh;';
    const OFF = 'float ca=cos(iR+sin(uT*1.6+iA.x)*uSh*2.),sa=sin(iR+sin(uT*1.6+iA.x)*uSh*2.);vec2 q=position.xy*iA.w*1.5;vec2 of=vec2(ca*q.x-sa*q.y,sa*q.x+ca*q.y)+vec2(sin(uT*2.1+iA.x*.7+iA.y),cos(uT*1.7+iA.z))*uSh;';
    const m = lite({ map: 'leaf', at: .5, vlit: 1, nosh: 1, oneN: 1, side: THREE.DoubleSide, u: { uSh }, vpars: VP, vmain: 'vC=iC*1.25;n=iN;p=iA.xyz;', vclip: `{${OFF}vec4 v=viewMatrix*w;v.xy+=of;gl_Position=projectionMatrix*v;}` });
    const patch = sh => { sh.uniforms.uT = LU.uT; sh.uniforms.uSh = uSh; sh.vertexShader = VP + 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed=iA.xyz;').replace('#include <project_vertex>', `vec4 mvPosition=viewMatrix*modelMatrix*vec4(transformed,1.0);${OFF}mvPosition.xy+=of;gl_Position=projectionMatrix*mvPosition;`); };
    const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.castShadow = o.cast ?? true; mesh.receiveShadow = false;
    const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: getTex('leaf'), alphaTest: .5, side: THREE.DoubleSide }); dm.onBeforeCompile = patch; dm.customProgramCacheKey = () => 'leafd'; mesh.customDepthMaterial = dm;
    grp.add(mesh); grp.userData.uSh = uSh;
  }
  return grp;
}
export function tufts(pts, cols, seed = 3, size = .4) {
  const r = rng(seed), g = new THREE.PlaneGeometry(1, .5); g.translate(0, .24, 0); const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, .1);
  const m = lite({ map: 'tuft', at: .45, side: THREE.DoubleSide, oneN: 1, vmain: 'p.x+=sin(uT*1.9+instanceMatrix[3][0]*2.+instanceMatrix[3][2])*.07*position.y;', vpost: 'n=vec3(0.,1.,0.);', fmain: 'c.rgb*=mix(.55,1.12,vU.y);' });
  const im = new THREE.InstancedMesh(g, m, pts.length), d = new THREE.Object3D();
  pts.forEach((p, i) => { d.position.set(...p); d.rotation.y = (r() - .5) * 1.6; const s = size * (.6 + r() * .8); d.scale.set(s * 1.3, s * (1 + r() * .5), s); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, C(cols[r() * cols.length | 0])); });
  im.frustumCulled = false; im.receiveShadow = true; return im;
}

// ---------- billboard puffs (smoke / dust / explosion / flames)
export class Puffs {
  constructor(max = 200, add = false, map = 'puff', lit = false) {
    const g = new THREE.InstancedBufferGeometry(), b = new THREE.PlaneGeometry(1, 1); g.index = b.index; g.setAttribute('position', b.attributes.position); g.setAttribute('uv', b.attributes.uv);
    this.A = new Float32Array(max * 4); this.K = new Float32Array(max * 4); this.R = new Float32Array(max * 2); this.max = max;
    g.setAttribute('iA', this.a = new THREE.InstancedBufferAttribute(this.A, 4)); g.setAttribute('iK', this.k = new THREE.InstancedBufferAttribute(this.K, 4)); g.setAttribute('iR', this.r = new THREE.InstancedBufferAttribute(this.R, 2));
    this.m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, uniforms: { t: { value: getTex(map) } }, vertexShader: 'attribute vec4 iA,iK;attribute vec2 iR;varying vec2 u;varying vec4 k;void main(){u=uv;k=iK;vec4 m=modelViewMatrix*vec4(iA.xyz,1.);float c=cos(iR.x),s=sin(iR.x);vec2 q=position.xy*iA.w*vec2(1.,iR.y);m.xy+=vec2(c*q.x-s*q.y,s*q.x+c*q.y);gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform sampler2D t;varying vec2 u;varying vec4 k;void main(){vec4 c=texture2D(t,u);gl_FragColor=vec4(c.rgb*k.rgb,c.a*k.a);}' });
    this.mesh = new THREE.Mesh(g, this.m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5; this.g = g; this.n = 0;
  }
  begin() { this.n = 0; } put(x, y, z, s, col, a = 1, rot = 0, asp = 1) { if (this.n >= this.max || a <= .004) return; const i = this.n++; this.A.set([x, y, z, s], i * 4); const c = col.isColor ? col : (Puffs.cc[col] ??= C(col)); this.K.set([c.r, c.g, c.b, a], i * 4); this.R.set([rot, asp], i * 2); }
  end() { this.a.needsUpdate = this.k.needsUpdate = this.r.needsUpdate = true; this.g.instanceCount = this.n; this.mesh.visible = this.n > 0; }
} Puffs.cc = {};

// ---------- post: DOF + bloom + grade + halftone + grain + whip blur
export class Post {
  constructor(r, w, h, ow = w, oh = h) {
    this.r = r; this.w = w; this.h = h; const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
    this.rt = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4 }); this.rt.depthTexture = new THREE.DepthTexture(w, h); this.rt.depthTexture.type = THREE.UnsignedIntType;
    const q = 4; this.b1 = new THREE.WebGLRenderTarget(w / q, h / q, { ...o, depthBuffer: false }); this.b2 = this.b1.clone(); this.ao = new THREE.WebGLRenderTarget(w / 3, h / 3, { ...o, type: THREE.UnsignedByteType, depthBuffer: false }); this.ao2 = this.ao.clone(); this.ray = new THREE.WebGLRenderTarget(w / 4, h / 4, { ...o, depthBuffer: false });
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.sc = new THREE.Scene(); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc.add(this.q);
    const vs = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
    const S = (fs, u) => new THREE.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
    this.blur = S(`uniform sampler2D t;uniform vec2 d;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb*.196;c+=(texture2D(t,v+d*1.41).rgb+texture2D(t,v-d*1.41).rgb)*.297;c+=(texture2D(t,v+d*3.3).rgb+texture2D(t,v-d*3.3).rgb)*.095;c+=(texture2D(t,v+d*5.2).rgb+texture2D(t,v-d*5.2).rgb)*.01;gl_FragColor=vec4(min(c,vec3(6.)),1.);}`, { t: { value: null }, d: { value: new THREE.Vector2() } });
    this.aoM = S(`#include <packing>
      uniform sampler2D dT;uniform float n,f,asp,tf;varying vec2 v;float z(vec2 u){return -perspectiveDepthToViewZ(texture2D(dT,u).x,n,f);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){float d=z(v);if(d>60.){gl_FragColor=vec4(1.);return;}float R=.32/(d*tf);R=min(R,.09);float a0=h(gl_FragCoord.xy)*6.283,o=0.;
      for(int i=0;i<9;i++){float fi=float(i);float a=a0+fi*2.4;float rr=R*sqrt((fi+.6)/9.);vec2 q=v+vec2(cos(a)/asp,sin(a))*rr;float e=d-z(q);o+=smoothstep(.02,.16,e)*(1.-smoothstep(.45,.95,e));}
      gl_FragColor=vec4(vec3(1.-o/9.*1.25),1.);}`, { dT: { value: this.rt.depthTexture }, n: { value: .1 }, f: { value: 900 }, asp: { value: w / h }, tf: { value: 1 } });
    this.rayM = S(`#include <packing>
      uniform sampler2D t,dT;uniform vec2 uSun;uniform float n,f,st;varying vec2 v;
      void main(){vec2 dir=(uSun-v)/26.;vec3 acc=vec3(0.);float ws=0.;vec2 q=v;
      for(int i=0;i<26;i++){q+=dir;float d=-perspectiveDepthToViewZ(texture2D(dT,q).x,n,f);vec3 s=texture2D(t,q).rgb;
        float lum=max(0.,dot(s,vec3(.3,.52,.18))-.92);float sky=smoothstep(700.,880.,d);
        float w=1.-float(i)/26.;acc+=s*lum*sky*w;ws+=w;}
      gl_FragColor=vec4(acc/max(ws,.001)*st,1.);}`, { t: { value: null }, dT: { value: this.rt.depthTexture }, uSun: { value: new THREE.Vector2(.5, .8) }, n: { value: .1 }, f: { value: 900 }, st: { value: 0 } });
    this.fin = S(`#include <packing>
      uniform sampler2D t,b,a,dT,ry;uniform float n,f,foc,rng,dof,blo,expo,sat,vig,fade,grade;uniform vec2 res,whip;uniform vec3 warm,cool;uniform float con;varying vec2 v;
      float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      vec3 samp(vec2 u){return texture2D(t,u).rgb;}
      void main(){vec3 c;
      if(abs(whip.x)+abs(whip.y)>.001){c=vec3(0.);for(int i=0;i<12;i++){float k=(float(i)+hash(gl_FragCoord.xy))/12.-.5;c+=samp(v+whip*k);}c/=12.;}
      else{c=samp(v);float z=-perspectiveDepthToViewZ(texture2D(dT,v).x,n,f);float k=smoothstep(rng*.45,rng*2.2,abs(z-foc))*dof;if(z<foc)k*=.9;vec3 bl=texture2D(b,v).rgb;
        c*=mix(1.,texture2D(a,v).r,.72*(1.-smoothstep(25.,60.,z)));c=mix(c,bl,k);}
      c+=texture2D(ry,v).rgb;
      vec3 bb=texture2D(b,v).rgb;c+=max(bb-.85,0.)*blo;
      c=aces(c*expo);c=(c-.5)*con+.5;c=max(c,vec3(0.));float l=dot(c,vec3(.2126,.7152,.0722));
      c=mix(vec3(l),c,sat);c*=mix(cool,warm,smoothstep(.08,.75,l));c=mix(vec3(.48),c,grade);c=max(c,0.);
      c=pow(c,vec3(1./2.2));
      vec2 p=v*res/2.6;p=mat2(.707,-.707,.707,.707)*p;float dt=smoothstep(.2,.8,sin(p.x)*sin(p.y)*.5+.5);c*=.978+.03*dt;
      c*=.982+.036*hash(floor(v*res/1.5));
      vec2 e=v-.5;c*=1.-vig*pow(length(e*vec2(.9,1.05))*1.35,2.4);
      gl_FragColor=vec4(c*fade,1.);}`, { grade: { value: 1 }, ry: { value: this.ray.texture }, t: { value: this.rt.texture }, b: { value: this.b1.texture }, a: { value: this.ao.texture }, dT: { value: this.rt.depthTexture }, n: { value: .1 }, f: { value: 900 }, foc: { value: 8 }, rng: { value: 6 }, dof: { value: 1 }, blo: { value: .35 }, expo: { value: 1 }, sat: { value: 1.12 }, con: { value: 1.05 }, vig: { value: .32 }, fade: { value: 1 }, res: { value: new THREE.Vector2(ow, oh) }, whip: { value: new THREE.Vector2() }, warm: { value: V(1.04, 1.0, .95) }, cool: { value: V(.95, .98, 1.08) } });
  }
  pass(m, rt) { this.q.material = m; this.r.setRenderTarget(rt); this.r.render(this.sc, this.cam); }
  render(scene, cam, g) {
    const r = this.r, F = this.fin.uniforms; r.setRenderTarget(this.rt); r.render(scene, cam);
    const wh = Math.abs(g.whip[0]) + Math.abs(g.whip[1]) > .001;
    if (!wh) { const A = this.aoM.uniforms; A.n.value = cam.near; A.f.value = cam.far; A.tf.value = Math.tan(cam.fov * Math.PI / 360) * 2; this.pass(this.aoM, this.ao2); this.blur.uniforms.t.value = this.ao2.texture; this.blur.uniforms.d.value.set(1.2 / this.ao.width, 1.2 / this.ao.height); this.pass(this.blur, this.ao); }
    const w = this.b1.width, h = this.b1.height; this.blur.uniforms.t.value = this.rt.texture; this.blur.uniforms.d.value.set(1.1 / w, 0); this.pass(this.blur, this.b2); this.blur.uniforms.t.value = this.b2.texture; this.blur.uniforms.d.value.set(0, 1.1 / h); this.pass(this.blur, this.b1);
    if (g.sunDir && !wh) { const p = cam.position.clone().addScaledVector(g.sunDir, 600).project(cam); const R = this.rayM.uniforms; R.n.value = cam.near; R.f.value = cam.far; R.st.value = (g.shaft ?? .9) * .38 * clamp(1.15 - Math.hypot(p.x, p.y) * .4, 0, 1); R.uSun.value.set(p.x * .5 + .5, p.y * .5 + .5); this.pass(this.rayM, this.ray); }
    else { this.r.setRenderTarget(this.ray); this.r.clear(); }
    F.n.value = cam.near; F.f.value = cam.far; F.foc.value = g.foc; F.rng.value = g.rng; F.dof.value = g.dof; F.expo.value = g.expo; F.sat.value = g.sat; F.con.value = g.con ?? 1.05; F.grade.value = g.grade ?? 1; F.blo.value = g.blo; F.whip.value.set(...g.whip); F.vig.value = g.vig; F.fade.value = g.fade; F.warm.value.set(...g.warm); F.cool.value.set(...g.cool); this.pass(this.fin, null);
  }
}
