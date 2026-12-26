// Corporal Wojtek — 2D ink bear card (same rig space as actor.js: 640x520, origin between paws, y up).
import { clamp } from './base.js';

export const BEAR_SPEC = { fur: '#7a4a2c', furHi: '#9a6238', furDk: '#5a3420', muz: '#c8a074', nose: '#241a16', white: '#f2e8d8', eye: '#1a1210' };
const INK = '#1b1517';
const ink = (g, w = 7) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; };
const FS = (g, c, w = 7) => { g.fillStyle = c; g.fill(); ink(g, w); g.stroke(); };
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };

export const blinkBear = (t, seed = 0) => {
  const p = ((t * .4 + seed * .41) % 2.1) / 2.1;
  return p > .95 ? clamp((p - .95) / .035) : 0;
};

export function drawBear(g, S, P = {}) {
  const t = P.t ?? 0, pose = P.pose ?? 'stand', ph = P.ph ?? 0;
  const bl = clamp(P.blink ?? 0), lx = P.lx ?? 0, ly = P.ly ?? 0;
  const F = BEAR_SPEC, sway = Math.sin(t * 1.5), cargo = P.cargo ?? 0;
  g.save(); g.scale(1, -1);

  const paw = (x, y, r = 0) => {
    g.save(); g.translate(x, y); g.rotate(r);
    ell(g, 0, 0, 30, 21); FS(g, F.fur, 6);
    ell(g, 0, -2, 15, 10); g.fillStyle = F.muz; g.globalAlpha = .55; g.fill(); g.globalAlpha = 1;
    g.strokeStyle = INK; g.lineWidth = 3.5;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 11, 6); g.lineTo(i * 11, -6); g.stroke(); }
    g.restore();
  };

  const head = (hx, hy, sc = 1, tilt = 0) => {
    g.save(); g.translate(hx, hy); g.rotate(tilt); g.scale(sc, sc);
    for (const sx of [-1, 1]) { ell(g, sx * 56, 74, 26, 24); FS(g, F.fur, 8); ell(g, sx * 56, 74, 13, 12); g.fillStyle = F.furDk; g.fill(); }
    ell(g, 0, 0, 100, 88); FS(g, F.fur, 9);
    g.save(); ell(g, -32, 40, 46, 30, -.25); g.fillStyle = F.furHi; g.globalAlpha = .45; g.fill(); g.restore(); g.globalAlpha = 1;
    // muzzle
    ell(g, 0, -34, 46, 34); FS(g, F.muz, 6);
    ell(g, 0, -18, 17, 12); FS(g, F.nose, 5);
    g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath();
    g.moveTo(0, -28); g.lineTo(0, -38); g.moveTo(0, -38); g.quadraticCurveTo(-14, -50, -24, -36);
    g.moveTo(0, -38); g.quadraticCurveTo(14, -50, 24, -36); g.stroke();
    for (const sx of [-1, 1]) {
      const ex = sx * 38 + lx * 7, ey = 22 + ly * 4;
      if (bl > .8) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 18, ey + 2); g.quadraticCurveTo(ex, ey - 8, ex + 18, ey + 2); g.stroke(); }
      else { ell(g, ex, ey, 13, 15 * (1 - bl * .8)); FS(g, F.eye, 5); ell(g, ex - 4 + lx * 4, ey + 4, 4.5, 4.5); g.fillStyle = '#fff'; g.fill(); }
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(ex - 19, ey + 24); g.quadraticCurveTo(ex, ey + 16, ex + 19, ey + 24); g.stroke();
    }
    g.restore();
  };

  if (pose === 'walk' || pose === 'stand' || pose === 'carry') {
    const sp = pose === 'stand' ? 0 : Math.sin(ph * Math.PI * 2), sp2 = pose === 'stand' ? 0 : Math.sin(ph * Math.PI * 2 + Math.PI);
    // far legs
    const leg = (x, y0, off, col, w) => {
      g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + off * .6, y0 * .5, x + off, 12);
      g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.moveTo(x, y0); g.quadraticCurveTo(x + off * .6, y0 * .5, x + off, 12);
      g.lineWidth = w - 10; g.strokeStyle = col; g.stroke();
      paw(x + off, 16, 0);
    };
    if (pose === 'carry') {
      // standing on hind legs, crate held in front
      leg(-52, 150, 0, F.fur, 40); leg(48, 150, 0, F.fur, 40);
      ell(g, 0, 200, 96, 128); FS(g, F.fur, 10);
      ell(g, 0, 168, 56, 78); g.fillStyle = F.muz; g.globalAlpha = .35; g.fill(); g.globalAlpha = 1;
      head(0, 336, 1.02, lx * .04);
      const cy = cargo > .5 ? 250 : 210;
      // arms up to the crate
      for (const sx of [-1, 1]) {
        g.beginPath(); g.moveTo(sx * 74, 250); g.quadraticCurveTo(sx * 108, cy + 10, sx * 62, cy + 24);
        g.lineWidth = 46; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
        g.beginPath(); g.moveTo(sx * 74, 250); g.quadraticCurveTo(sx * 108, cy + 10, sx * 62, cy + 24);
        g.lineWidth = 32; g.strokeStyle = F.fur; g.stroke();
        paw(sx * 62, cy + 24, sx * .3);
      }
      if (cargo > .5) { g.save(); g.translate(0, cy + 54); g.fillStyle = '#8a6a42'; g.fillRect(-64, -30, 128, 60); ink(g, 7); g.strokeRect(-64, -30, 128, 60); g.strokeStyle = '#5c4529'; g.lineWidth = 5; g.beginPath(); g.moveTo(-64, -8); g.lineTo(64, -8); g.moveTo(-64, 16); g.lineTo(64, 16); g.stroke(); g.restore(); }
    } else {
      leg(-88, 170, sp2 * 26, F.furDk, 40); leg(64, 150, sp2 * 20, F.furDk, 36);
      g.beginPath(); g.moveTo(-128, 150); g.bezierCurveTo(-140, 246, -50, 282, 52, 264);
      g.bezierCurveTo(120, 250, 138, 200, 126, 150); g.bezierCurveTo(80, 116, -88, 112, -128, 150); g.closePath(); FS(g, F.fur, 10);
      ell(g, -86, 196, 54, 48); g.fillStyle = F.furHi; g.globalAlpha = .35; g.fill(); g.globalAlpha = 1;
      ell(g, 92, 196, 34, 46, -.2); FS(g, F.muz, 5);
      leg(-70, 156, sp * 26, F.fur, 40); leg(76, 150, sp * 20, F.fur, 36);
      head(116, 282, .92, .04);
    }
  } else {
    // sitting cub / adult
    const cub = pose === 'cub';
    ell(g, -72, 70, 62, 66); FS(g, F.fur, 8); ell(g, 66, 70, 62, 66); FS(g, F.fur, 8);
    g.beginPath(); g.moveTo(-104, 34); g.bezierCurveTo(-124, 140, -76, 226, -36, 250);
    g.lineTo(36, 250); g.bezierCurveTo(76, 226, 124, 140, 104, 34);
    g.bezierCurveTo(58, 6, -58, 6, -104, 34); g.closePath(); FS(g, F.fur, 10);
    g.beginPath(); g.moveTo(-30, 238); g.bezierCurveTo(-46, 160, -34, 92, 0, 74);
    g.bezierCurveTo(34, 92, 46, 160, 30, 238); g.closePath(); FS(g, F.muz, 6);
    for (const sx of [-1, 1]) {
      g.beginPath(); g.moveTo(sx * 36, 176); g.quadraticCurveTo(sx * 50, 96, sx * 40, 22);
      g.lineWidth = 40; g.strokeStyle = INK; g.lineCap = 'round'; g.stroke();
      g.beginPath(); g.moveTo(sx * 36, 176); g.quadraticCurveTo(sx * 50, 96, sx * 40, 22);
      g.lineWidth = 28; g.strokeStyle = F.fur; g.stroke();
      paw(sx * 40, 18, 0);
    }
    head(0, 320 + (cub ? -6 : 0), 1.02, lx * .05);
  }
  g.restore();
}
