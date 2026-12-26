import { clamp, lerp, sm, back, eo } from './engine.js';
import { chunks } from './captions.js';
let CH;
export function pill(g, x, y, txt, k, o = {}) { if (k <= 0) return; const s = o.s ?? 58; g.save(); g.translate(x, y); g.scale(back(k), back(k)); g.rotate(o.r ?? 0); g.font = `900 ${s}px Montserrat`; const w = g.measureText(txt).width + s * 1.1, h = s * 1.62; g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.roundRect(-w / 2, -h / 2 + 9, w, h, h / 2); g.fill(); g.fillStyle = '#141d33'; g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, h / 2); g.fill(); g.strokeStyle = '#f6c65a'; g.lineWidth = 6; g.stroke(); g.fillStyle = '#fff3d6'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 0, 4); g.restore(); }
export function overlay(g, W, H, t, s, WORDS) {
  CH ??= chunks(WORDS); g.save(); g.scale(W / 1080, H / 1920);
  if (s.hud) s.hud(g, t, t - s.a);
  // brand stamp
  g.globalAlpha = .5; g.fillStyle = '#fff'; g.strokeStyle = '#fff'; g.font = '800 21px Montserrat'; g.textAlign = 'left'; g.textBaseline = 'middle'; const sx = s.stamp === 'r' ? 800 : 72; g.lineWidth = 3; g.beginPath(); g.ellipse(sx, 282, 7, 10, 0, 0, 7); g.moveTo(sx - 9, 294); g.lineTo(sx + 9, 270); g.stroke(); let x = sx + 18; for (const c of 'SEGMENT ZERO') { g.fillText(c, x, 283); x += g.measureText(c).width + 3; } g.globalAlpha = 1;
  const c = CH.find(c => t >= c.s - .04 && t < c.x);
  if (c) { // phrase captions under the faces, spoken word lit
    const k = lerp(.92, 1, eo((t - c.s + .04) / .09)), LH = 88, Y = 1436; g.translate(540, Y); g.scale(k, k); g.font = '800 70px Montserrat'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineJoin = 'round'; const sp = g.measureText(' ').width;
    const L = c.lines.map((ln, j) => { const ws = ln.map(q => g.measureText(q.t).width), tw = ws.reduce((a, b) => a + b, 0) + sp * (ln.length - 1); let x = -tw / 2; return ln.map((q, i) => { const o = { q, x, y: (j - (c.lines.length - 1) / 2) * LH }; x += ws[i] + sp; return o; }); }).flat(); if (!c.ok) { c.ok = 1; const m = Math.max(...L.map(o => -o.x)) * 2; if (m > 940) console.log('WIDE caption', Math.round(m), c.lines.map(l => l.map(q => q.t).join(' ')).join(' / ')); }
    g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 16 * W / 1080; g.shadowOffsetY = 5 * W / 1080; g.strokeStyle = '#17120f'; g.lineWidth = 15; for (const o of L) g.strokeText(o.q.t, o.x, o.y); g.shadowColor = 'transparent';
    for (const o of L) { g.fillStyle = t >= o.q.s - .04 && t < o.q.e + .06 ? '#ffd257' : '#fff'; g.fillText(o.q.t, o.x, o.y); }
  }
  g.restore();
}
