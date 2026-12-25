// Articulated 2.5D ink actors: redrawn every frame on a canvas card, lit by the 3D scene.
import { THREE, clamp, lerp, C, lite, getTex } from './engine.js';
export const INK = '#1b1517', FACE = '#fbf4e8';
const W = 640, H = 520, OX = 320, OY = 500; // card in rig units, origin = between the feet
export const UNIT = 0.0056;                  // metres per rig unit
const shade = (h, k) => { const c = C(h); c.multiplyScalar(k); return '#' + c.getHexString(); };
const mix = (a, b, t) => '#' + C(a).lerp(C(b), t).getHexString();

export const SPECS = {
  sgt: { coat: '#a8997a', coat2: '#8c7f62', trim: '#5f5540', hat: 'slouch', hatC: '#9c8a68', legs: '#70664e', boot: '#5a3521', style: 'jacket', hand: FACE, mus: 'thin', stubble: true },
  gunner: { coat: '#a8997a', coat2: '#8c7f62', trim: '#5f5540', hat: 'slouch', hatC: '#9c8a68', legs: '#70664e', boot: '#5a3521', style: 'jacket', hand: FACE },
  major: { coat: '#94896a', coat2: '#7a7056', trim: '#4f4634', hat: 'peaked', hatC: '#867a5c', band: '#6a3a30', legs: '#cdbb8e', boot: '#4a2c1c', style: 'medals', mus: 'big', hand: FACE },
  farmer: { coat: '#7d8fa0', coat2: '#64788a', trim: '#46586a', hat: 'fedora', hatC: '#9a7448', legs: '#6b553c', boot: '#5a3521', style: 'vest', stubble: true, hand: FACE, shirt: '#e6d8b8' },
  farmer2: { coat: '#a35a44', coat2: '#874634', trim: '#5f3024', hat: 'flat', hatC: '#6f6a4a', legs: '#4f4a40', boot: '#5a3521', style: 'vest', mus: 'big', hand: FACE, shirt: '#e6d8b8' },
  farmer3: { coat: '#6f8a5a', coat2: '#587046', trim: '#3f5232', hat: 'fedora', hatC: '#7a5f42', legs: '#5a4a3a', boot: '#4a3020', style: 'vest', mus: 'white', hand: FACE, shirt: '#e6d8b8' },
  minister: { coat: '#3f4456', coat2: '#30344a', trim: '#23263a', hat: 'hair', hatC: '#b9b4ac', legs: '#30344a', boot: '#1f1b1b', style: 'cardigan', shirt: '#f6f0e2', tie: '#8a2f2c', glasses: true, mus: 'white', hand: FACE, collar: '#f3ead6' },
  mpA: { coat: '#5a4a44', coat2: '#463934', trim: '#322824', hat: 'hair', hatC: '#6a4528', legs: '#463934', boot: '#1f1b1b', style: 'cardigan', shirt: '#f6f0e2', tie: '#2f5f93', hand: FACE, collar: '#f3ead6' },
  mpB: { coat: '#46566a', coat2: '#36455a', trim: '#263242', hat: 'hair', hatC: '#c9a25c', legs: '#36455a', boot: '#1f1b1b', style: 'cardigan', shirt: '#f6f0e2', tie: '#a83d38', mus: 'curl', hand: FACE, collar: '#f3ead6' },
  mpC: { coat: '#6a6050', coat2: '#544c3e', trim: '#3c362c', hat: 'none', hatC: '#e9e4da', legs: '#544c3e', boot: '#1f1b1b', style: 'cardigan', shirt: '#f6f0e2', tie: '#4f6f42', glasses: true, bald: true, hand: FACE, collar: '#f3ead6' },
  gi: { coat: '#83805a', coat2: '#6b6946', trim: '#4b4a2c', hat: 'helmet', hatC: '#656949', legs: '#57523a', boot: '#6b4128', style: 'jacket', hand: FACE },
  guard: { coat: '#86835c', coat2: '#6c6a47', trim: '#4b4a2c', hat: 'helmet', hatC: '#626748', legs: '#57523a', boot: '#6b4128', style: 'jacket', hand: FACE, strap: true, stubble: true, scarf: '#a83d38' },
  painter: { coat: '#86835c', coat2: '#6c6a47', trim: '#4b4a2c', hat: 'beret', hatC: '#a83d38', legs: '#57523a', boot: '#6b4128', style: 'jacket', paint: true, hand: FACE, mus: 'thin' },
  thesp: { coat: '#86835c', coat2: '#6c6a47', trim: '#4b4a2c', hat: 'garrison', hatC: '#6a6a42', legs: '#57523a', boot: '#6b4128', style: 'jacket', scarf: '#c9a25c', cape: '#8a2430', hand: FACE },
  nerd: { coat: '#86835c', coat2: '#6c6a47', trim: '#4b4a2c', hat: 'phones', hatC: '#4b3a2a', legs: '#57523a', boot: '#6b4128', style: 'jacket', glasses: true, tie: '#3b3524', hand: FACE },
  french: { coat: '#e9dfc9', coat2: '#d3c6aa', trim: '#2f4f78', hat: 'beret', hatC: '#23262f', legs: '#3b4a63', boot: '#4a3020', style: 'stripes', scarf: '#a83d38', mus: 'curl', hand: FACE },
  french2: { coat: '#6f8fa3', coat2: '#58788c', trim: '#38505f', hat: 'flat', hatC: '#7a6148', legs: '#4a4038', boot: '#4a3020', style: 'vest', mus: 'big', hand: FACE },
  ger: { coat: '#66716a', coat2: '#525c56', trim: '#3a423e', hat: 'stahl', hatC: '#4b5652', legs: '#454c48', boot: '#1f1b1b', style: 'jacket', hand: FACE },
  gerOff: { coat: '#6b766f', coat2: '#545f59', trim: '#33393a', hat: 'peaked', hatC: '#5b665f', band: '#2b2f30', legs: '#454c48', boot: '#1f1b1b', style: 'coat', monocle: true, mus: 'big', hand: '#5a4636', collar: '#33393a' },
  spy: { coat: '#b0946a', coat2: '#96794f', trim: '#6a5236', hat: 'fedora', hatC: '#4a3b33', legs: '#3a3230', boot: '#2a1f1b', style: 'trench', shadesG: true, hand: '#4a3b33' },
  general: { coat: '#6d6a40', coat2: '#575431', trim: '#3f3d24', hat: 'peaked', hatC: '#6d6a40', band: '#3f3d24', star: true, legs: '#8d8262', boot: '#5a3521', style: 'medals', mus: 'white', hand: FACE },
  vet: { coat: '#8a6a45', coat2: '#6e5234', trim: '#4e3923', hat: 'none', hatC: '#e9e4da', legs: '#4e4a44', boot: '#5a3521', style: 'cardigan', mus: 'white', glasses: true, bald: true, hand: FACE, shirt: '#dfe6ea' },
  young: { coat: '#5f7f8f', coat2: '#4a6673', trim: '#33474f', hat: 'hair', hatC: '#4a2f20', legs: '#4e4a44', boot: '#5a3521', style: 'cardigan', hand: FACE, shirt: '#efe6d2' },
  wife: { coat: '#a8473f', coat2: '#8a352f', trim: '#f0dcc0', hat: 'bob', hatC: '#7a3f22', legs: FACE, boot: '#7a2a28', style: 'dress', hand: FACE, lips: '#b03030', lash: true },
  wifeOld: { coat: '#8d6a8a', coat2: '#735270', trim: '#f0dcc0', hat: 'bob', hatC: '#d9d5cf', legs: FACE, boot: '#5a3a50', style: 'dress', hand: FACE, lips: '#a84848', lash: true, glasses: true },
  kid: { coat: '#c8483e', coat2: '#a2362f', trim: '#f0e2c0', hat: 'cap90', hatC: '#2f5f93', legs: '#3f5f8a', boot: '#efe9dc', style: 'tee', hand: FACE },
};

export function drawActor(g, S, P) {
  // P: lean,bob,sq,turn,tilt,hx,hy, eyes{o,px,py,k}, brow{a,r}, mouth, mo, L:[x,y], R:[x,y], fl:[x,y], fr:[x,y], sh (light side -1..1), t, seat
  const t = P.t ?? 0, turn = P.turn ?? 0, sq = P.sq ?? 0, lean = P.lean ?? 0, br = Math.sin(t * 2.6 + (P.id ?? 0)) * .012;
  const ink = (w = 5) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; };
  const FS = (c, w = 5) => { g.fillStyle = c; g.fill(); ink(w); g.stroke(); };
  const hipY = -92 + (P.bob ?? 0) + sq * 26, topY = hipY - 128 * (1 - sq * .16 + br), bw = 56 * (1 + sq * .14 - br);
  const lx = lean * 40, neck = [lx + turn * 3, topY + 6];
  const sy = topY + 34, sL = [lx * .8 - 38 + turn * 7, sy], sR = [lx * .8 + 38 + turn * 7, sy];
  const lamp = P.sh ?? .6;
  // ---- cape behind
  if (S.cape) { g.beginPath(); const f = Math.sin(t * 2.2) * 9; g.moveTo(neck[0] - 34, topY + 10); g.quadraticCurveTo(-92 + f, hipY - 40, -86 + f, hipY + 44); g.quadraticCurveTo(-30, hipY + 58 - f, 20, hipY + 46); g.quadraticCurveTo(80, hipY + 58 + f, 88 + f, hipY + 40); g.quadraticCurveTo(86, hipY - 50, neck[0] + 34, topY + 10); g.closePath(); FS(S.cape); }
  // ---- legs
  const leg = (hx, f, side) => {
    const F = f ?? [side * 24, 0]; const kx = (hx + F[0]) / 2 + side * (P.knee ?? 4) + (hx - F[0]) * .1, ky = (hipY + F[1]) / 2 - 2; g.beginPath(); g.moveTo(hx, hipY - 8); g.quadraticCurveTo(kx, ky, F[0], F[1] - 14); ink(15); g.stroke(); g.strokeStyle = S.legs; g.lineWidth = 7; g.stroke();
    g.save(); g.translate(F[0], F[1]); g.rotate(F[2] ?? 0); const d = turn >= 0 && !P.spread ? (P.spread === 0 ? 0 : side * .35 + turn * .6) : side * .6; g.beginPath(); g.moveTo(-13, -22); g.lineTo(11, -22); g.quadraticCurveTo(13, -13, 15 + d * 13, -10); g.quadraticCurveTo(20 + d * 14, 0, 12 + d * 12, 0); g.lineTo(-14 + Math.min(0, d) * 12, 0); g.quadraticCurveTo(-20 + Math.min(0, d) * 14, -6, -13, -22); g.closePath(); FS(S.boot, 4.5); g.beginPath(); g.moveTo(-9, -14); g.lineTo(8, -15); g.strokeStyle = 'rgba(255,235,200,.4)'; g.lineWidth = 2.5; g.stroke(); g.restore();
  };
  if (!P.noLegs) { leg(-20 + lx * .2, P.fl, -1); leg(20 + lx * .2, P.fr, 1); }
  // ---- arms
  const arm = (s, tgt, side) => {
    const L = 62; let dx = tgt[0] - s[0], dy = tgt[1] - s[1], d = Math.hypot(dx, dy) || 1; const l = Math.max(L, d / 2 * 1.01), a = Math.acos(clamp(d / 2 / l, -1, 1)), b = Math.atan2(dy, dx), bend = (P['bend' + (side < 0 ? 'L' : 'R')] ?? (tgt[1] < s[1] - 20 ? side : -side)), ex = s[0] + Math.cos(b + a * bend) * l, ey = s[1] + Math.sin(b + a * bend) * l;
    g.beginPath(); g.moveTo(...s); g.quadraticCurveTo(ex, ey, tgt[0], tgt[1]); ink(25); g.stroke(); g.strokeStyle = S.coat; g.lineWidth = 15.5; g.stroke(); g.strokeStyle = 'rgba(0,0,0,.13)'; g.lineWidth = 5; g.save(); g.translate(0, 4); g.stroke(); g.restore();
    const ha = Math.atan2(tgt[1] - ey, tgt[0] - ex); // cuff
    g.save(); g.translate(tgt[0], tgt[1]); g.rotate(ha); g.beginPath(); g.roundRect(-11, -11, 9, 22, 3); FS(S.trim, 4);
    g.beginPath(); g.arc(8, 0, 12.5, 0, 7); FS(S.hand, 4.5); g.beginPath(); g.arc(3, side * 9, 5, 0, 7); g.fillStyle = S.hand; g.fill(); ink(3.4); g.beginPath(); g.arc(3, side * 10, 5.4, .2, Math.PI - .2, side < 0); g.stroke(); g.beginPath(); g.moveTo(15, -3); g.lineTo(20, -3.5); g.moveTo(15, 3); g.lineTo(20, 3); g.lineWidth = 2.4; g.stroke(); g.restore();
  };
  const TL = P.L ?? [-66, hipY + 4], TR = P.R ?? [66, hipY + 4], back = P.back ?? '';
  if (back.includes('L')) arm(sL, TL, -1); if (back.includes('R')) arm(sR, TR, 1);
  if (P.behind) P.behind(g, { TL, TR, hipY, topY, neck });
  // ---- body
  const body = () => { const b = S.style === 'dress' ? 78 : S.style === 'trench' || S.style === 'coat' ? 64 : bw + 4, hb = hipY + (S.style === 'dress' ? 34 : S.style === 'trench' || S.style === 'coat' ? 26 : 8); g.beginPath(); g.moveTo(neck[0] - 26, topY + 8); g.bezierCurveTo(neck[0] - 54, topY + 26, -b - 6 + lx * .3, hipY - 50, -b, hb - 14); g.quadraticCurveTo(-b + 2, hb + 2, -b + 18, hb + 3); g.quadraticCurveTo(0, hb + 10, b - 18, hb + 3); g.quadraticCurveTo(b - 2, hb + 2, b, hb - 14); g.bezierCurveTo(b + 6 + lx * .3, hipY - 50, neck[0] + 54, topY + 26, neck[0] + 26, topY + 8); g.closePath(); return hb; };
  const hb = body(); g.fillStyle = S.coat; g.fill(); g.save(); g.clip();
  // form shading on the side away from the light
  { const gr = g.createLinearGradient(-70 * lamp, 0, 70 * lamp, 0); gr.addColorStop(0, 'rgba(24,14,30,.50)'); gr.addColorStop(.48, 'rgba(24,14,30,.05)'); gr.addColorStop(.7, 'rgba(255,240,200,.0)'); gr.addColorStop(1, 'rgba(255,240,200,.22)'); g.fillStyle = gr; g.fillRect(-120, topY - 20, 240, 240); }
  g.fillStyle = 'rgba(20,10,20,.24)'; g.beginPath(); g.ellipse(neck[0], topY + 12, 52, 26, 0, 0, 7); g.fill();
  g.globalAlpha = .10; g.strokeStyle = '#000'; g.lineWidth = 1.6; for (let i = -9; i < 14; i++) { g.beginPath(); g.moveTo(-90, hipY - 130 + i * 15); g.lineTo(60, hipY - 70 + i * 15); g.stroke(); } g.globalAlpha = 1;
  const cx = turn * 15 + lx * .4;
  if (S.style === 'stripes') { g.fillStyle = S.trim; for (let i = 0; i < 8; i++) { g.beginPath(); g.ellipse(turn * 6, topY + 20 + i * 19, 100, 10, 0, 0, 7); g.lineWidth = 6.5; g.strokeStyle = S.trim; g.beginPath(); g.moveTo(-90, topY + 24 + i * 18); g.quadraticCurveTo(cx, topY + 38 + i * 18, 90, topY + 24 + i * 18); g.stroke(); } }
  else if (S.style === 'dress') { g.fillStyle = S.trim; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(((i * 47) % 160) - 80, topY + 24 + ((i * 31) % 150), 3.6, 0, 7); g.fill(); } g.fillStyle = S.trim; g.beginPath(); g.moveTo(cx - 30, topY + 2); g.lineTo(cx, topY + 34); g.lineTo(cx + 30, topY + 2); g.fill(); ink(4); g.stroke(); g.fillStyle = S.coat2; g.fillRect(-90, hipY - 46, 180, 14); ink(3.5); g.strokeRect(-90, hipY - 46, 180, 14); }
  else if (S.style === 'tee') { g.fillStyle = S.trim; g.fillRect(-90, topY + 56, 180, 22); ink(3.5); g.strokeRect(-90, topY + 56, 180, 22); g.fillStyle = S.legs; g.fillRect(-90, hipY - 18, 180, 60); g.strokeRect(-90, hipY - 18, 180, 60); }
  else {
    ink(3.6); // centre seam, collar, pockets, belt, buttons
    if (S.style === 'cardigan' || S.style === 'vest') { g.fillStyle = S.shirt ?? '#e9dfc9'; g.beginPath(); g.moveTo(cx - 24, topY); g.lineTo(cx, topY + 62); g.lineTo(cx + 24, topY); g.fill(); g.stroke(); }
    g.beginPath(); g.moveTo(cx, topY + (S.style === 'cardigan' || S.style === 'vest' ? 62 : 22)); g.quadraticCurveTo(cx + 3, hipY - 40, cx + turn * 4, hb + 8); g.stroke();
    if (S.style !== 'vest') { const pk = (x, y, w, h) => { g.fillStyle = S.coat2; g.beginPath(); g.roundRect(x, y, w, h, 4); g.fill(); g.stroke(); g.beginPath(); g.moveTo(x, y + 8); g.lineTo(x + w / 2, y + 14); g.lineTo(x + w, y + 8); g.stroke(); }; if (S.style !== 'cardigan') { pk(cx - 45, topY + 46, 28, 25); pk(cx + 17, topY + 46, 28, 25); } pk(cx - 50, hipY - 22, 30, 22); pk(cx + 20, hipY - 22, 30, 22); }
    if (['jacket', 'trench', 'coat', 'medals'].includes(S.style)) { g.fillStyle = S.trim; g.beginPath(); g.moveTo(-96, hipY - 42); g.quadraticCurveTo(cx, hipY - 32, 96, hipY - 42); g.lineTo(96, hipY - 27); g.quadraticCurveTo(cx, hipY - 17, -96, hipY - 27); g.fill(); g.stroke(); g.fillStyle = '#c9a25c'; g.beginPath(); g.roundRect(cx - 10, hipY - 39, 20, 18, 3); g.fill(); g.stroke(); }
    g.fillStyle = '#c9a25c'; g.lineWidth = 2; for (const y of [topY + 40, topY + 62, hipY - 10]) { if (S.style === 'cardigan' && y < topY + 62) continue; for (const o of S.style === 'trench' || S.style === 'coat' ? [-10, 12] : [7]) { g.beginPath(); g.arc(cx + o, y, 4.2, 0, 7); g.fill(); g.stroke(); } }
    if (S.style === 'medals') { const c = ['#a83d38', '#c9a25c', '#2f5f93', '#e9dfc9', '#a83d38', '#5f8a4a']; for (let i = 0; i < 6; i++) { g.fillStyle = c[i]; g.fillRect(cx + 16 + (i % 3) * 10, topY + 26 + (i / 3 | 0) * 9, 9, 7); g.strokeRect(cx + 16 + (i % 3) * 10, topY + 26 + (i / 3 | 0) * 9, 9, 7); } }
    if (S.paint) { const c = ['#e2b63e', '#3f7fb0', '#d9553f', '#f3ead6', '#5a9a5a']; for (let i = 0; i < 13; i++) { g.fillStyle = c[i % 5]; g.beginPath(); g.ellipse(-44 + (i * 37 % 92), topY + 40 + (i * 53 % 88), 5 + i % 4 * 2, 4 + i % 3 * 2, i, 0, 7); g.fill(); } }
    if (!S.scarf && S.style !== 'cardigan' && S.style !== 'vest') { g.fillStyle = S.collar ?? S.coat2; g.beginPath(); g.moveTo(cx - 32, topY + 2); g.lineTo(cx - 24, topY + 34); g.lineTo(cx, topY + 22); g.lineTo(cx + 24, topY + 34); g.lineTo(cx + 32, topY + 2); g.fill(); ink(3.6); g.stroke(); }
    if (S.tie) { g.fillStyle = S.tie; g.beginPath(); g.moveTo(cx - 6, topY + 18); g.lineTo(cx + 6, topY + 18); g.lineTo(cx + 9, topY + 58); g.lineTo(cx, topY + 68); g.lineTo(cx - 9, topY + 58); g.fill(); g.stroke(); }
  }
  g.restore(); body(); ink(5.6); g.stroke();
  if (S.scarf) { g.fillStyle = S.scarf; const f = Math.sin(t * 3.1) * 5; g.beginPath(); g.moveTo(neck[0] - 38, topY + 4); g.quadraticCurveTo(neck[0], topY + 34, neck[0] + 38, topY + 4); g.lineTo(neck[0] + 32, topY + 22); g.lineTo(neck[0] + 30 + f, topY + 66); g.lineTo(neck[0] + 9 + f, topY + 60); g.lineTo(neck[0] + 12, topY + 32); g.quadraticCurveTo(neck[0] - 20, topY + 36, neck[0] - 38, topY + 4); g.closePath(); FS(S.scarf, 4.6); }
  const front = () => { if (P.mid) P.mid(g, { TL, TR, hipY, topY, neck }); if (!back.includes('L')) arm(sL, TL, -1); if (!back.includes('R')) arm(sR, TR, 1); };
  if (!P.armsTop) front();
  // ---- head
  g.save(); g.translate(neck[0] + (P.hx ?? 0), neck[1] - 48 + (P.hy ?? 0) + sq * 8); g.rotate((P.tilt ?? 0) + lean * .12); const R = 56; g.scale(1 + sq * .05, 1 - sq * .05);
  const fx = turn * 17, fy = P.nod ?? 0;
  if (S.hat === 'bob') { g.beginPath(); g.moveTo(-60, 40); g.bezierCurveTo(-92, -40, -50, -84, 0, -82); g.bezierCurveTo(50, -84, 92, -40, 60, 40); g.bezierCurveTo(40, 58, -40, 58, -60, 40); FS(S.hatC); }
  if (S.hat === 'phones') { }
  g.beginPath(); g.arc(0, 0, R, 0, 7); g.fillStyle = FACE; g.fill(); g.save(); g.clip();
  { const q = g.createRadialGradient(R * .55 * lamp, -R * .35, R * .35, R * .25 * lamp, -R * .1, R * 1.5); q.addColorStop(0, 'rgba(60,40,70,0)'); q.addColorStop(.55, 'rgba(70,50,80,.07)'); q.addColorStop(.8, 'rgba(70,46,76,.30)'); q.addColorStop(1, 'rgba(60,40,70,.5)'); g.fillStyle = q; g.fillRect(-R, -R, 2 * R, 2 * R); }
  if (S.hat !== 'none' && S.hat !== 'hair' && S.hat !== 'bob' && S.hat !== 'phones') { g.fillStyle = 'rgba(40,25,45,.20)'; g.beginPath(); g.ellipse(fx * .3, -R * .62, R * 1.1, R * .42, 0, 0, 7); g.fill(); }
  g.fillStyle = `rgba(222,110,90,${.30 + (P.blush ?? 0) * .5})`; for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx * 1.3 + s * 31, 14 + fy, 10, 7, 0, 0, 7); g.fill(); }
  if (S.stubble) { g.fillStyle = 'rgba(60,45,45,.16)'; g.beginPath(); g.ellipse(fx, 38, 40, 22, 0, 0, 7); g.fill(); }
  if (P.sweat) { g.fillStyle = '#7fb2d8'; ink(2.6); for (const [x, y, k] of [[-40, -12, 0], [38, -2, .5]]) { const u = (t * .9 + k) % 1; g.globalAlpha = 1 - u; g.beginPath(); const yy = y + u * 30; g.moveTo(x, yy - 10); g.quadraticCurveTo(x + 8, yy + 4, x, yy + 5); g.quadraticCurveTo(x - 8, yy + 4, x, yy - 10); g.fill(); g.stroke(); } g.globalAlpha = 1; }
  g.restore();
  // eyes
  const E = P.eyes ?? {}, o = E.o ?? .55, px = (E.px ?? 0) * 6, py = (E.py ?? 0) * 6, ex = 20;
  const blink = P.nb ? 1 : ((t * 1 + (P.id ?? 0) * 1.37) % 2.9) < .11 ? 0 : 1;
  for (const s of [-1, 1]) {
    const x = fx * 1.25 + s * ex, y = -4 + fy; const oo = (E.w === s ? .35 : o) * blink;
    if (S.shadesG) continue;
    if (E.k === 'happy') { ink(5); g.beginPath(); g.arc(x, y + 4, 11, Math.PI * 1.12, Math.PI * 1.88); g.stroke(); }
    else if (oo <= .08 || E.k === 'shut') { ink(5); g.beginPath(); if (E.k === 'shut') { g.moveTo(x - 11 * s * -1, y - 6); g.lineTo(x + 8 * s * -1, y + 1); g.lineTo(x - 11 * s * -1, y + 7); } else { g.moveTo(x - 11, y + 2); g.quadraticCurveTo(x, y + 6, x + 11, y + 2); } g.stroke(); }
    else if (oo < .72) { // sleepy half lid
      const ly = y - 3 + (0.55 - oo) * 9; g.save(); g.beginPath(); g.rect(x - 16, ly, 32, 24); g.clip(); g.fillStyle = INK; g.beginPath(); g.ellipse(x + px * .8, y + 2 + py * .4, 6.5, 8.5, 0, 0, 7); g.fill(); g.restore(); ink(5); g.beginPath(); g.moveTo(x - 13, ly + (s < 0 ? -1 : 1)); g.lineTo(x + 13, ly + (s < 0 ? 1 : -1)); g.stroke(); }
    else { const r = 11 + 5 * clamp((oo - .72) * 2); g.beginPath(); g.ellipse(x, y, r * .95, r * 1.08, 0, 0, 7); FS('#fffdf6', 4); g.fillStyle = INK; g.beginPath(); g.arc(x + px, y + py, oo > 1.1 ? 3.8 : 5.6, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(x + px - 1.8, y + py - 2, 1.5, 0, 7); g.fill(); }
    if (S.lash && !S.shadesG) { ink(3); g.beginPath(); g.moveTo(x + s * 11, y - 5); g.lineTo(x + s * 18, y - 11); g.moveTo(x + s * 9, y - 9); g.lineTo(x + s * 13, y - 16); g.stroke(); }
    const B = P.brow ?? {}, ba = (B.a ?? 0) * s, br2 = (B.r ?? 0) + (B.one === s ? 9 : 0); g.save(); g.translate(x + s * 1, y - 19 - br2 * 1 - Math.max(0, oo - .8) * 10); g.rotate(ba); ink(S.mus === 'white' ? 8 : 6.2); if (S.mus === 'white') g.strokeStyle = '#d8d2c6'; g.beginPath(); g.moveTo(-12, 1.5); g.quadraticCurveTo(0, -3, 12, 1.5); if (S.mus === 'white') { ink(9.5); g.stroke(); g.strokeStyle = '#f0ebe0'; g.lineWidth = 5; } g.stroke(); g.restore();
  }
  if (S.shadesG) { g.fillStyle = '#1b1517'; ink(4); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(fx * 1.2 + s * 21, -4, 17, 14, 0, 0, 7); g.fill(); g.stroke(); g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(fx * 1.2 + s * 21 - 5, -9, 4, 3, -.5, 0, 7); g.fill(); g.fillStyle = '#1b1517'; } g.beginPath(); g.moveTo(fx * 1.2 - 6, -7); g.lineTo(fx * 1.2 + 6, -7); g.stroke(); const br2 = (P.brow?.r ?? 0); ink(6); for (const s of [-1, 1]) { g.save(); g.translate(fx * 1.2 + s * 20, -25 - br2); g.rotate((P.brow?.a ?? 0) * s); g.beginPath(); g.moveTo(-11, 0); g.lineTo(11, 0); g.stroke(); g.restore(); } }
  if (S.glasses) { ink(3.6); for (const s of [-1, 1]) { g.beginPath(); g.arc(fx * 1.2 + s * 21, -3 + fy, 18, 0, 7); g.fillStyle = 'rgba(190,220,240,.22)'; g.fill(); g.stroke(); } g.beginPath(); g.moveTo(fx * 1.2 - 4, -5 + fy); g.lineTo(fx * 1.2 + 4, -5 + fy); g.stroke(); }
  if (S.monocle) { ink(3.6); g.beginPath(); g.arc(fx * 1.2 + 21, -3, 18, 0, 7); g.fillStyle = 'rgba(210,235,250,.3)'; g.fill(); g.strokeStyle = '#8a6a2c'; g.stroke(); g.beginPath(); g.moveTo(fx + 38, 4); g.quadraticCurveTo(fx + 48, 34, 30, 52); g.lineWidth = 2; g.stroke(); }
  // mouth
  const mx = fx * 1.3, my = 27 + fy + (P.mdy ?? 0), m = P.mouth ?? 'rest', mo = P.mo ?? 1; ink(4.8); g.beginPath();
  const open = (w, h, teeth, tongue = true) => { g.save(); g.translate(mx, my); g.beginPath(); g.ellipse(0, 0, w, h, 0, 0, 7); g.fillStyle = '#4d1518'; g.fill(); g.save(); g.clip(); if (tongue) { g.fillStyle = '#c4514c'; g.beginPath(); g.ellipse(0, h * .85, w * .8, h * .55, 0, 0, 7); g.fill(); } if (teeth) { g.fillStyle = '#fffaf0'; g.fillRect(-w, -h, 2 * w, h * .55); } g.restore(); ink(4.4); g.stroke(); g.restore(); };
  if (m === 'rest') { g.moveTo(mx - 10, my); g.quadraticCurveTo(mx, my + 2, mx + 10, my - 1); g.stroke(); }
  else if (m === 'smile') { g.moveTo(mx - 17, my - 5); g.quadraticCurveTo(mx, my + 13, mx + 17, my - 5); g.stroke(); }
  else if (m === 'smirk') { g.moveTo(mx - 13, my + 2); g.quadraticCurveTo(mx + 4, my + 7, mx + 17, my - 8); g.stroke(); }
  else if (m === 'frown') { g.moveTo(mx - 14, my + 6); g.quadraticCurveTo(mx, my - 7, mx + 14, my + 6); g.stroke(); }
  else if (m === 'AA') open(13, 5 + 11 * mo, true); else if (m === 'OO') open(8, 4 + 8 * mo, false, false); else if (m === 'EE') open(17, 4 + 4 * mo, true); else if (m === 'scream') open(17, 12 + 10 * mo + Math.sin(t * 40) * 1.5, true); else if (m === 'grin') { g.beginPath(); g.moveTo(mx - 24, my - 9); g.quadraticCurveTo(mx, my - 2, mx + 24, my - 9); g.quadraticCurveTo(mx + 16, my + 18, mx, my + 18); g.quadraticCurveTo(mx - 16, my + 18, mx - 24, my - 9); g.closePath(); FS('#4d1518', 4.6); g.save(); g.clip(); g.fillStyle = '#fffaf0'; g.fillRect(mx - 26, my - 12, 52, 13); g.fillStyle = '#c4514c'; g.beginPath(); g.ellipse(mx, my + 17, 13, 8, 0, 0, 7); g.fill(); g.restore(); }
  else if (m === 'grit') { g.beginPath(); g.roundRect(mx - 19, my - 8, 38, 16, 6); FS('#fffaf0', 4.4); g.lineWidth = 2.6; g.beginPath(); for (let i = -2; i < 3; i++) { g.moveTo(mx + i * 7.5, my - 8); g.lineTo(mx + i * 7.5, my + 8); } g.moveTo(mx - 19, my); g.lineTo(mx + 19, my); g.stroke(); }
  else if (m === 'wob') { g.moveTo(mx - 18, my); for (let i = 1; i < 7; i++) g.lineTo(mx - 18 + i * 6, my + (i % 2 ? -5 : 5) + Math.sin(t * 30 + i) * 1.2); g.stroke(); }
  else if (m === 'whistle') { g.beginPath(); g.arc(mx + 4, my, 5, 0, 7); FS('#4d1518', 4); }
  else if (m === 'tongue') { g.moveTo(mx - 14, my - 3); g.quadraticCurveTo(mx, my + 5, mx + 14, my - 3); g.stroke(); g.beginPath(); g.moveTo(mx + 2, my + 1); g.quadraticCurveTo(mx + 5, my + 16, mx + 11, my + 11); g.quadraticCurveTo(mx + 14, my + 5, mx + 12, my - 1); g.closePath(); FS('#d9655c', 3.6); }
  else if (m === 'zip') { ink(4); g.moveTo(mx - 20, my); g.lineTo(mx + 20, my); g.stroke(); g.lineWidth = 3; for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(mx + i * 6, my - 5); g.lineTo(mx + i * 6, my + 5); g.stroke(); } g.beginPath(); g.roundRect(mx + 18, my - 5, 9, 14, 3); FS('#c9a25c', 3); }
  if (S.lips && ['rest', 'smile', 'smirk', 'frown'].includes(m)) { g.fillStyle = S.lips; g.beginPath(); g.ellipse(mx, my + 1, 9, 4, 0, 0, 7); g.fill(); }
  // moustache
  const mu = S.mus, mY = my - 12 - (['AA', 'OO', 'scream', 'grin'].includes(m) ? 5 : 0);
  if (mu === 'curl') { ink(6); g.beginPath(); g.moveTo(mx, mY + 2); g.bezierCurveTo(mx - 10, mY - 5, mx - 18, mY + 8, mx - 27, mY - 4); g.moveTo(mx, mY + 2); g.bezierCurveTo(mx + 10, mY - 5, mx + 18, mY + 8, mx + 27, mY - 4); g.stroke(); }
  else if (mu === 'thin') { ink(3.6); g.beginPath(); g.moveTo(mx - 2, mY + 2); g.lineTo(mx - 17, mY + 5); g.moveTo(mx + 2, mY + 2); g.lineTo(mx + 17, mY + 5); g.stroke(); }
  else if (mu === 'big' || mu === 'white') { g.beginPath(); g.moveTo(mx, mY - 6); g.bezierCurveTo(mx - 14, mY - 10, mx - 28, mY, mx - 31, mY + 9); g.quadraticCurveTo(mx - 14, mY + 10, mx, mY + 4); g.quadraticCurveTo(mx + 14, mY + 10, mx + 31, mY + 9); g.bezierCurveTo(mx + 28, mY, mx + 14, mY - 10, mx, mY - 6); g.closePath(); FS(mu === 'white' ? '#f0ebe0' : '#4a3226', 4); }
  g.beginPath(); g.arc(0, 0, R, 0, 7); ink(5.8); g.stroke();
  // hats
  const HD = (P.hatY ?? 0) + (S.hatUp ?? 0); g.save(); g.translate(0, -HD); g.rotate(P.hatR ?? 0); const tx = turn * 9;
  const sheen = (x, y, w, h, r) => { g.fillStyle = 'rgba(255,245,210,.25)'; g.beginPath(); g.ellipse(x * (lamp > 0 ? 1 : -1), y, w, h, r * (lamp > 0 ? 1 : -1), 0, 7); g.fill(); };
  switch (S.hat) {
    case 'helmet': { g.beginPath(); g.moveTo(-70, -16); g.bezierCurveTo(-72, -84, -34, -104, 0, -104); g.bezierCurveTo(34, -104, 72, -84, 70, -16); g.quadraticCurveTo(tx, -36, -70, -16); g.closePath(); g.fillStyle = S.hatC; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(20,14,24,.30)'; g.beginPath(); g.ellipse(-46 * Math.sign(lamp), -30, 44, 70, 0, 0, 7); g.fill(); sheen(24, -78, 24, 11, .5); ink(1.7); g.globalAlpha = .55; for (let i = -7; i < 8; i++) { g.beginPath(); g.moveTo(i * 13 - 40, -110); g.lineTo(i * 13 + 40, -10); g.moveTo(i * 13 + 40, -110); g.lineTo(i * 13 - 40, -10); g.stroke(); } g.globalAlpha = 1; g.restore(); g.beginPath(); g.moveTo(-70, -16); g.bezierCurveTo(-72, -84, -34, -104, 0, -104); g.bezierCurveTo(34, -104, 72, -84, 70, -16); g.quadraticCurveTo(tx, -36, -70, -16); g.closePath(); ink(5.8); g.stroke(); g.beginPath(); g.moveTo(-70, -16); g.quadraticCurveTo(tx, -36, 70, -16); g.lineTo(74, -10); g.quadraticCurveTo(tx, -31, -74, -10); g.closePath(); FS(shade(S.hatC, .7), 4.4); if (S.strap) { ink(3.4); g.beginPath(); g.moveTo(-58, -12); g.quadraticCurveTo(-54, 34, -24, 52); g.moveTo(58, -12); g.quadraticCurveTo(54, 34, 24, 52); g.stroke(); } break; }
    case 'stahl': { g.beginPath(); g.moveTo(-78, 12); g.quadraticCurveTo(-66, -6, -64, -34); g.bezierCurveTo(-62, -88, -30, -102, 0, -102); g.bezierCurveTo(30, -102, 62, -88, 64, -34); g.quadraticCurveTo(66, -6, 78, 12); g.quadraticCurveTo(56, 4, 50, -20); g.quadraticCurveTo(tx, -36, -50, -20); g.quadraticCurveTo(-56, 4, -78, 12); g.closePath(); g.fillStyle = S.hatC; g.fill(); g.save(); g.clip(); g.fillStyle = 'rgba(16,14,24,.32)'; g.beginPath(); g.ellipse(-50 * Math.sign(lamp), -40, 42, 80, 0, 0, 7); g.fill(); sheen(24, -76, 24, 10, .5); g.restore(); g.beginPath(); g.moveTo(-78, 12); g.quadraticCurveTo(-66, -6, -64, -34); g.bezierCurveTo(-62, -88, -30, -102, 0, -102); g.bezierCurveTo(30, -102, 62, -88, 64, -34); g.quadraticCurveTo(66, -6, 78, 12); g.quadraticCurveTo(56, 4, 50, -20); g.quadraticCurveTo(tx, -36, -50, -20); g.quadraticCurveTo(-56, 4, -78, 12); g.closePath(); ink(5.8); g.stroke(); g.beginPath(); g.arc(-50, -42, 4, 0, 7); g.arc(50, -42, 4, 0, 7); g.fillStyle = INK; g.fill(); break; }
    case 'beret': { g.beginPath(); g.moveTo(-58, -20); g.bezierCurveTo(-100, -44, -66, -92, -4, -84); g.bezierCurveTo(60, -92, 96, -60, 58, -22); g.quadraticCurveTo(0, -46, -58, -20); g.closePath(); FS(S.hatC); sheen(28, -68, 22, 8, .2); g.beginPath(); g.moveTo(-2, -84); g.lineTo(3, -97); ink(5.5); g.stroke(); g.beginPath(); g.moveTo(-58, -20); g.quadraticCurveTo(0, -46, 58, -22); g.lineTo(57, -13); g.quadraticCurveTo(0, -36, -57, -11); g.closePath(); FS(shade(S.hatC, .6), 4); break; }
    case 'flat': { g.beginPath(); g.moveTo(-62, -22); g.bezierCurveTo(-76, -70, -30, -88, 10, -82); g.bezierCurveTo(60, -80, 84, -50, 66, -22); g.quadraticCurveTo(0, -42, -62, -22); FS(S.hatC); ink(2.4); for (let i = -3; i < 4; i++) { g.beginPath(); g.moveTo(i * 9, -82); g.quadraticCurveTo(i * 17, -56, i * 18, -34); g.stroke(); } g.beginPath(); g.moveTo(-50 + tx * 2, -26); g.quadraticCurveTo(tx * 3, -46, 56 + tx * 2, -26); g.quadraticCurveTo(50 + tx * 3, -8, tx * 3, -16); g.quadraticCurveTo(-46 + tx * 2, -8, -50 + tx * 2, -26); FS(shade(S.hatC, .7), 4.4); break; }
    case 'garrison': { g.beginPath(); g.moveTo(-60, -22); g.quadraticCurveTo(-46, -84, 8, -94); g.quadraticCurveTo(50, -74, 60, -20); g.quadraticCurveTo(0, -44, -60, -22); FS(S.hatC); g.beginPath(); g.moveTo(-60, -22); g.quadraticCurveTo(-20, -56, 26, -62); g.quadraticCurveTo(50, -46, 60, -20); g.quadraticCurveTo(0, -44, -60, -22); FS(shade(S.hatC, .8), 4.4); g.beginPath(); g.arc(26, -44, 5, 0, 7); FS('#c9a25c', 2.6); break; }
    case 'peaked': { g.beginPath(); g.moveTo(-54, -34); g.bezierCurveTo(-92, -66, -66, -92, 0, -106); g.bezierCurveTo(66, -92, 92, -66, 54, -34); g.quadraticCurveTo(0, -50, -54, -34); FS(S.hatC); sheen(30, -78, 24, 8, .25); g.beginPath(); g.moveTo(-54, -36); g.quadraticCurveTo(0, -54, 54, -36); g.lineTo(56, -20); g.quadraticCurveTo(0, -38, -56, -20); g.closePath(); FS(S.band, 4.4); g.beginPath(); g.moveTo(-54 + tx, -22); g.quadraticCurveTo(tx * 2, -40, 54 + tx, -22); g.quadraticCurveTo(46 + tx * 2, -4, tx * 2.4, -9); g.quadraticCurveTo(-46 + tx, -4, -54 + tx, -22); FS('#241c1c', 4.4); g.fillStyle = '#c9a25c'; if (S.star) star(g, tx, -72, 13, '#e8c874'); else { g.beginPath(); g.arc(tx, -46, 5, 0, 7); FS('#c9a25c', 2.4); } break; }
    case 'fedora': { g.beginPath(); g.ellipse(0, -26, 88, 17, 0, 0, 7); FS(S.hatC); g.beginPath(); g.moveTo(-54, -32); g.bezierCurveTo(-56, -92, -34, -104, -4, -90); g.bezierCurveTo(32, -106, 56, -90, 54, -32); g.quadraticCurveTo(0, -20, -54, -32); FS(S.hatC); g.beginPath(); g.moveTo(-54, -48); g.quadraticCurveTo(0, -36, 54, -48); g.lineTo(54, -32); g.quadraticCurveTo(0, -20, -54, -32); g.closePath(); FS('#241b1b', 4); break; }
    case 'phones': { g.beginPath(); g.moveTo(-52, -22); g.bezierCurveTo(-60, -70, -20, -76, 6, -70); g.bezierCurveTo(44, -78, 62, -50, 53, -20); g.bezierCurveTo(38, -44, 10, -34, -6, -46); g.bezierCurveTo(-18, -34, -40, -40, -52, -22); FS('#6a4528'); g.beginPath(); g.arc(0, -6, 66, Math.PI * 1.02, Math.PI * 1.98); ink(13); g.stroke(); g.strokeStyle = '#8d8a80'; g.lineWidth = 5; g.stroke(); for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 62, 0, 15, 22, 0, 0, 7); FS('#2b2626'); g.beginPath(); g.ellipse(s * 62, 0, 6, 11, 0, 0, 7); g.fillStyle = '#c9a25c'; g.fill(); } break; }
    case 'hair': { g.beginPath(); g.moveTo(-55, -10); g.bezierCurveTo(-68, -70, -20, -84, 10, -76); g.bezierCurveTo(52, -84, 66, -40, 55, -8); g.bezierCurveTo(46, -34, 30, -44, 8, -40); g.bezierCurveTo(-20, -36, -44, -36, -55, -10); FS(P.hairC ?? S.hatC); break; }
    case 'none': { for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * 52, -24); g.bezierCurveTo(s * 82, -36, s * 80, -4, s * 74, 4); g.bezierCurveTo(s * 80, 16, s * 60, 22, s * 53, 14); FS('#f0ebe0', 4.4); } ink(3); g.beginPath(); g.moveTo(-6, -56); g.quadraticCurveTo(-14, -74, 2, -72); g.moveTo(4, -56); g.quadraticCurveTo(8, -70, 18, -66); g.stroke(); break; }
    case 'bob': { g.beginPath(); g.moveTo(-58, 0); g.bezierCurveTo(-66, -66, -20, -80, 4, -76); g.bezierCurveTo(50, -78, 66, -40, 58, 0); g.bezierCurveTo(48, -30, 26, -40, 6, -48); g.bezierCurveTo(-10, -30, -44, -28, -58, 0); FS(S.hatC); g.beginPath(); g.arc(44, -52, 9, 0, 7); FS(S.coat, 3.6); break; }
    case 'slouch': { const br = shade(S.hatC, .82); // Australian slouch hat, left side of the brim pinned up
      g.beginPath(); g.moveTo(-94, -14); g.quadraticCurveTo(-50, -46, 0, -38); g.lineTo(58, -40); g.quadraticCurveTo(66, -26, 52, -18); g.quadraticCurveTo(-20, -6, -94, -14); g.closePath(); FS(br); g.beginPath(); g.moveTo(-54, -34); g.bezierCurveTo(-58, -92, -36, -108, -8, -94); g.bezierCurveTo(24, -110, 58, -96, 55, -36); g.quadraticCurveTo(0, -22, -54, -34); FS(S.hatC); sheen(20, -82, 22, 9, .3);
      g.beginPath(); g.moveTo(-54, -52); g.quadraticCurveTo(0, -40, 55, -54); g.lineTo(55, -36); g.quadraticCurveTo(0, -22, -54, -34); g.closePath(); FS(S.band ?? '#d8c08a', 4); g.beginPath(); g.moveTo(40, -26); g.quadraticCurveTo(76, -40, 74, -92); g.quadraticCurveTo(52, -84, 38, -50); g.closePath(); FS(br); star(g, 58, -58, 10, '#c9a25c', 2.4); break; }
    case 'cap90': { g.beginPath(); g.moveTo(-58, -20); g.bezierCurveTo(-62, -86, 62, -86, 58, -20); g.quadraticCurveTo(0, -40, -58, -20); FS(S.hatC); g.beginPath(); g.moveTo(-14, -30); g.quadraticCurveTo(50, -50, 92, -22); g.quadraticCurveTo(50, -14, -14, -30); FS(shade(S.hatC, .72), 4.4); g.beginPath(); g.arc(0, -72, 4, 0, 7); g.fillStyle = INK; g.fill(); break; }
  }
  if (P.dust) { g.fillStyle = 'rgba(190,160,110,.5)'; }
  g.restore();
  if (P.headFx) P.headFx(g);
  g.restore();
  if (P.armsTop) front();
  if (P.top) P.top(g, { TL, TR, hipY, topY, neck });
}
export function star(g, x, y, r, c = '#f0e6cf', w = 2.6) { g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = c; g.fill(); if (w) { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.stroke(); } }

let ID = 0;
const _v = new THREE.Vector3();
export class Actor {
  constructor(spec, o = {}) {
    this.S = typeof spec === 'string' ? SPECS[spec] : spec; this.id = o.id ?? ID++; this.draw = o.draw ?? drawActor; this.c = document.createElement('canvas'); this.g = this.c.getContext('2d', { willReadFrequently: true }); this.res = 0;
    const geo = new THREE.PlaneGeometry(W * UNIT, H * UNIT); geo.translate(0, (OY - H / 2) * UNIT, 0);
    this.uN = { value: new THREE.Vector3(0, .6, .8) }; this.m = lite({ map: getTex('glow'), at: .1, a2c: 1, side: THREE.DoubleSide, oneN: 1, shk: .72, u: { uN: this.uN }, vpars: 'uniform vec3 uN;', vpost: 'n=uN;', em: '#ffffff', emi: (o.em ?? .05) + .08, emap: 1 });
    this.mesh = new THREE.Mesh(geo, this.m); this.mesh.receiveShadow = true; this.mesh.castShadow = true; this.mesh.frustumCulled = false;
    this.dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, alphaTest: .5, side: THREE.DoubleSide }); this.mesh.customDepthMaterial = this.dm;
    this.root = new THREE.Group(); this.root.add(this.mesh);
    // contact shadow
    const cs = this.cs = new THREE.Mesh(new THREE.CircleGeometry(.42, 24), Actor.csm ??= new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(.05,.03,.06,.5*smoothstep(1.,.15,length(u)));}' })); cs.rotation.x = -Math.PI / 2; cs.position.y = .02; cs.scale.set(1.15, .6, 1); if (o.cs !== false) this.root.add(cs);
    this.pose = {}; this.scale = o.scale ?? 1; this.root.visible = false; this.used = false;
  }
  // place & pose for this frame
  set(x, y, z, pose = {}, o = {}) { this.root.visible = true; this.used = true; this.root.position.set(x, y, z); this.pose = pose; const s = (o.s ?? 1) * this.scale; this.mesh.scale.set(s * (o.flip ? -1 : 1), s, s); this.cs.scale.set(1.15 * s, .6 * s, 1); this.cs.visible = o.cs !== false; this.rz = o.rz ?? 0; this.yaw = o.yaw; const f = o.fill ?? 0, e = this.em0 ??= this.m.uniforms.em.value.clone(); this.m.uniforms.em.value.copy(e); this.m.uniforms.em.value.r += .05 + f; this.m.uniforms.em.value.g += .03 + f * .8; this.m.uniforms.em.value.b += .005 + f * .55; return this; }
  update(cam, t, light, hpx) {
    if (!this.root.visible) return; _v.copy(this.root.position); _v.y += .9; const d = _v.distanceTo(cam.position);
    const yaw = this.yaw ?? Math.atan2(cam.position.x - this.root.position.x, cam.position.z - this.root.position.z); this.mesh.rotation.set(0, yaw, 0); this.mesh.rotateZ(this.rz);
    this.uN.value.copy(light).multiplyScalar(.8).add(_v.set(Math.sin(yaw), .3, Math.cos(yaw)).multiplyScalar(.45)).normalize();
    // light side in camera space
    const rx = Math.cos(yaw), rz = -Math.sin(yaw); let ls = light.x * rx + light.z * rz; ls = Math.sign(ls || 1) * clamp(Math.abs(ls) * 1.6, .55, 1) * (this.mesh.scale.x < 0 ? -1 : 1);
    const ppu = hpx / (2 * Math.tan(cam.fov * Math.PI / 360) * d) * UNIT * Math.abs(this.mesh.scale.y) * 1.15; const steps = [.25, .35, .5, .7, 1, 1.4, 2, 2.8, 3.6]; const res = steps.find(s => s >= ppu) ?? 3.6;
    if (res !== this.res) { this.res = res; this.c.width = Math.round(W * res); this.c.height = Math.round(H * res); this.tx?.dispose(); this.tx = new THREE.CanvasTexture(this.c); this.tx.colorSpace = THREE.SRGBColorSpace; this.tx.generateMipmaps = false; this.tx.minFilter = THREE.LinearFilter; const had = !!this.dm.map; this.m.uniforms.map.value = this.tx; this.dm.map = this.tx; if (!had) this.dm.needsUpdate = true; }
    const g = this.g; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.c.width, this.c.height); g.setTransform(res, 0, 0, res, OX * res, OY * res); this.draw(g, this.S, { t, id: this.id, sh: ls, ...this.pose }); this.tx.needsUpdate = true;
  }
}
