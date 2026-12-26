// Unsinkable Sam — 2D ink-outline cat card (v5.1 style: bold #1b1517 contour, flat colour + one shade).
// Rig space = actor.js card (640x520 design units, origin between the paws, y is UP, ground = y 0).
import { clamp } from './base.js';

export const CAT_SPEC = { fur: '#332b30', furHi: '#4d4147', white: '#faf6ee', pink: '#e79aa0', eye: '#ffce3a', ink: '#1b1517' };

const INK = '#1b1517';
const ink = (g, w = 7) => { g.lineWidth = w; g.strokeStyle = INK; g.lineJoin = 'round'; g.lineCap = 'round'; };
const FS = (g, c, w = 7) => { g.fillStyle = c; g.fill(); ink(g, w); g.stroke(); };
const ell = (g, x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); };

export const blinkAt = (t, seed = 0) => {
  const p = ((t * .46 + seed * .37) % 1.9) / 1.9;
  return p > .955 ? clamp((p - .955) / .03) : 0;
};

export function drawCat(g, S, P = {}) {
  const t = P.t ?? 0, pose = P.pose ?? 'sit', ph = P.ph ?? 0;
  const bl = clamp(P.blink ?? 0), lx = P.lx ?? 0, ly = P.ly ?? 0;
  const wet = P.wet ?? 0, sh = P.sh ?? .6, sw = Math.sign(sh || 1);
  const F = CAT_SPEC;
  const sway = Math.sin(t * 1.9);

  g.save();
  g.scale(1, -1);           // y-up rig

  // ---------------------------------------------------------------- tail
  const tail = (x0, y0, dir) => {
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + 86 * dir, y0 - 26 + sway * 10, x0 + 118 * dir, y0 + 96 + sway * 14, x0 + 46 * dir, y0 + 128 + sway * 10);
    ink(g, 30); g.stroke();
    g.beginPath(); g.moveTo(x0, y0);
    g.bezierCurveTo(x0 + 86 * dir, y0 - 26 + sway * 10, x0 + 118 * dir, y0 + 96 + sway * 14, x0 + 46 * dir, y0 + 128 + sway * 10);
    g.strokeStyle = F.fur; g.lineWidth = 20; g.stroke();
    g.strokeStyle = F.furHi; g.lineWidth = 6; g.globalAlpha = .5; g.stroke(); g.globalAlpha = 1;
  };

  const pawF = (x, y, rot = 0) => {
    g.save(); g.translate(x, y); g.rotate(rot);
    ell(g, 0, 0, 25, 17); FS(g, F.white, 6);
    g.strokeStyle = INK; g.lineWidth = 3.5;
    for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(i * 9, 4); g.lineTo(i * 9, -6); g.stroke(); }
    g.restore();
  };

  // ---------------------------------------------------------------- head
  const head = (hx, hy, sc = 1, tilt = 0) => {
    g.save(); g.translate(hx, hy); g.rotate(tilt); g.scale(sc, sc);
    // ears
    for (const sx of [-1, 1]) {
      g.beginPath(); g.moveTo(sx * 40, 62); g.quadraticCurveTo(sx * 74, 118, sx * 96, 128);
      g.quadraticCurveTo(sx * 88, 70, sx * 78, 44); g.closePath(); FS(g, F.fur, 8);
      g.beginPath(); g.moveTo(sx * 52, 66); g.quadraticCurveTo(sx * 74, 100, sx * 84, 108);
      g.quadraticCurveTo(sx * 80, 72, sx * 72, 54); g.closePath(); g.fillStyle = F.pink; g.fill();
    }
    // skull
    ell(g, 0, 0, 96, 86); FS(g, F.fur, 9);
    // cheek white mask (two lobes + chin) — reads as a cat, not a bib
    for (const sx of [-1, 1]) { ell(g, sx * 34, -26, 29, 24, sx * .3); FS(g, F.white, 5); }
    ell(g, 0, -40, 26, 17); FS(g, F.white, 5);
    // nose + mouth
    g.beginPath(); g.moveTo(-13, -12); g.lineTo(13, -12); g.lineTo(0, 0); g.closePath(); FS(g, F.pink, 5);
    g.strokeStyle = INK; g.lineWidth = 4.5; g.beginPath();
    g.moveTo(0, 0); g.lineTo(0, -9); g.moveTo(0, -9); g.quadraticCurveTo(-13, -20, -22, -8);
    g.moveTo(0, -9); g.quadraticCurveTo(13, -20, 22, -8); g.stroke();
    // eyes
    for (const sx of [-1, 1]) {
      const ex = sx * 40 + lx * 7, ey = 14 + ly * 4;
      if (bl > .8) { g.strokeStyle = INK; g.lineWidth = 6; g.beginPath(); g.moveTo(ex - 21, ey + 2); g.quadraticCurveTo(ex, ey - 9, ex + 21, ey + 2); g.stroke(); }
      else {
        const eh = 19 * (1 - bl * .8);
        ell(g, ex, ey, 22, eh); FS(g, F.eye, 5);
        ell(g, ex + lx * 5, ey + ly * 2, 7.5, Math.min(eh * .95, 15)); g.fillStyle = INK; g.fill();
        ell(g, ex - 7, ey + eh * .42, 4.5, 4.5); g.fillStyle = '#fff'; g.fill();
      }
      g.strokeStyle = INK; g.lineWidth = 5; g.beginPath(); g.moveTo(ex - 22, ey + 32); g.quadraticCurveTo(ex, ey + 24, ex + 22, ey + 32); g.stroke();
    }
    // whiskers
    g.strokeStyle = '#f4eee4'; g.lineWidth = 3.6; g.globalAlpha = .95;
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) {
      g.beginPath(); g.moveTo(sx * 52, -16 - i * 9);
      g.quadraticCurveTo(sx * 104, -16 - i * 14, sx * 146, -22 - i * 20); g.stroke();
    }
    g.globalAlpha = 1;
    g.restore();
  };

  if (pose === 'walk' || pose === 'stand' || pose === 'run') {
    // ------------------------------------------------ four legs, side-on
    const sp = pose === 'stand' ? 0 : Math.sin(ph * Math.PI * 2), sp2 = pose === 'stand' ? 0 : Math.sin(ph * Math.PI * 2 + Math.PI);
    tail(-104, 196, -1);
    // far legs (shaded)
    const leg = (x, y0, off, col) => {
      g.beginPath(); g.moveTo(x, y0);
      g.quadraticCurveTo(x + off * .7, y0 * .55, x + off, 10);
      ink(g, 26); g.stroke();
      g.beginPath(); g.moveTo(x, y0);
      g.quadraticCurveTo(x + off * .7, y0 * .55, x + off, 10);
      g.strokeStyle = col; g.lineWidth = 17; g.stroke();
      pawF(x + off, 17, 0);
    };
    leg(-76, 168, sp2 * 22, F.fur);         // far hind
    leg(58, 150, sp2 * 18, F.fur);
    // body
    g.beginPath();
    g.moveTo(-126, 150); g.bezierCurveTo(-134, 232, -60, 262, 40, 250);
    g.bezierCurveTo(108, 240, 130, 196, 118, 150);
    g.bezierCurveTo(80, 118, -86, 112, -126, 150); g.closePath(); FS(g, F.fur, 9);
    ell(g, -84, 196, 52, 46); g.fillStyle = F.furHi; g.globalAlpha = .45; g.fill(); g.globalAlpha = 1;
    // chest blaze
    ell(g, 86, 196, 30, 40, -.2); FS(g, F.white, 5);
    // near legs
    leg(-64, 156, sp * 22, F.fur);
    leg(66, 152, sp * 18, F.fur);
    head(112, 268, .86, .05);
  } else {
    // ------------------------------------------------ sitting
    tail(72, 40, 1);
    // haunches behind the body
    for (const sx of [-1, 1]) { ell(g, sx * 62, 74, 58, 62); FS(g, F.fur, 8); }
    // body wedge: wide hips, narrow shoulders
    g.beginPath();
    g.moveTo(-100, 34);
    g.bezierCurveTo(-118, 132, -74, 214, -34, 236);
    g.lineTo(34, 236);
    g.bezierCurveTo(74, 214, 118, 132, 100, 34);
    g.bezierCurveTo(56, 6, -56, 6, -100, 34); g.closePath(); FS(g, F.fur, 9);
    // chest blaze
    g.beginPath(); g.moveTo(-24, 224); g.bezierCurveTo(-32, 170, -24, 120, 0, 104);
    g.bezierCurveTo(24, 120, 32, 170, 24, 224); g.closePath(); FS(g, F.white, 6);
    // flank shade
    g.save(); g.beginPath(); g.moveTo(-100, 34); g.bezierCurveTo(-118, 132, -74, 214, -34, 236);
    g.lineTo(-46, 40); g.closePath(); g.fillStyle = F.furHi; g.globalAlpha = .4; g.fill(); g.restore(); g.globalAlpha = 1;
    // front legs + paws
    for (const sx of [-1, 1]) {
      const up = pose === 'up';
      const px = sx * (up ? 62 : 38), py = up ? 214 : 16;
      g.beginPath(); g.moveTo(sx * 34, 168);
      g.quadraticCurveTo(sx * (up ? 58 : 46), up ? 190 : 90, px, py + (up ? 4 : 12));
      ink(g, 30); g.stroke();
      g.beginPath(); g.moveTo(sx * 34, 168);
      g.quadraticCurveTo(sx * (up ? 58 : 46), up ? 190 : 90, px, py + (up ? 4 : 12));
      g.strokeStyle = F.fur; g.lineWidth = 20; g.stroke();
      pawF(px, py, up ? sx * .35 : 0);
    }
    head(0, 300 + (pose === 'up' ? 12 : 0), 1.06, lx * .04);
  }

  if (wet > .02) {
    for (let i = 0; i < 5; i++) {
      const p = ((t * .85 + i * .21) % 1), x = -60 + i * 32, y = 260 - p * 250;
      ell(g, x, y, 4.5, 8); g.fillStyle = '#c9e8f4'; g.fill(); g.strokeStyle = INK; g.lineWidth = 2.5; g.stroke();
    }
  }
  g.restore();
}
