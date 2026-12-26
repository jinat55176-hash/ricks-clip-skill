// The enemy. A 2.5D ink emu (side view, facing +x, head can snap to face the camera) and an instanced flock for crowds.
import { THREE, C, V, clamp, lerp, canvas, tex, lite } from './engine.js';
import { INK, UNIT, star } from './actor.js';
export const EMU = {
  brown: { b1: '#7a5a3e', b2: '#5a3f2c', b3: '#a3825a', neck: '#4a3730', skin: '#8fb0bd', crest: '#2c2220', leg: '#7d6a58', beak: '#4b4644' },
  dark: { b1: '#5f4838', b2: '#40302a', b3: '#86694c', neck: '#2f2523', skin: '#7f9fb4', crest: '#1d1718', leg: '#6a5a4e', beak: '#3a3635' },   // the black-plumed lookout
  sand: { b1: '#94734c', b2: '#6d5236', b3: '#bb9a6a', neck: '#5a4334', skin: '#9dbac2', crest: '#3a2c26', leg: '#8a7560', beak: '#55504c' },
};
const R1 = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };
export function drawEmu(g, S, P) {
  const t = P.t ?? 0, id = P.id ?? 0, run = P.run ?? 0, ph = P.ph ?? 0, sq = P.sq ?? 0, br = Math.sin(t * 2.3 + id) * 2;
  const ink = (w = 5) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; }, FS = (c, w = 5) => { g.fillStyle = c; g.fill(); ink(w); g.stroke(); };
  const FR = P.front; const amp = P.amp ?? (run > 1 ? 88 : run ? 40 : 0), s = Math.sin(ph), bob = run ? -Math.abs(Math.sin(ph)) * (run > 1 ? 22 : 6) : br * .4;
  const by = -196 + bob + sq * 46 + (P.by ?? 0), tilt = P.body ?? (run > 1 ? .10 + .05 * Math.sin(ph * 2) : 0), bx = P.bx ?? 0;
  const rot = (x, y) => [bx + x * Math.cos(tilt) - y * Math.sin(tilt), by + x * Math.sin(tilt) + y * Math.cos(tilt)];
  // ---- legs
  const leg = (k, f, back) => {
    const [hx, hy] = rot(FR ? k * 30 : 4 + k * 13, 34); let F = f; if (!F && FR) { const l = run ? Math.max(0, Math.sin(ph + k * Math.PI / 2)) : 0; F = [k * (36 - l * 8), -l * 40, 0]; } if (!F) { const c = Math.cos(ph + k * Math.PI / 2 + Math.PI / 2), l = Math.max(0, Math.sin(ph + k * Math.PI / 2 + Math.PI / 2)); F = run ? [c * amp + k * 5, -l * (run > 1 ? 74 : 30), l * (run > 1 ? .95 : .4)] : [k * 24, 0, 0]; }
    const an = [F[0], F[1] - 10], dx = an[0] - hx, dy = an[1] - hy, d = Math.hypot(dx, dy) || 1, L = Math.max(80, d / 2 * 1.02), a = Math.acos(clamp(d / 2 / L, -1, 1)), b = Math.atan2(dy, dx), jx = FR ? (hx + an[0]) / 2 + k * 7 : hx + Math.cos(b + a) * L, jy = FR ? (hy + an[1]) / 2 : hy + Math.sin(b + a) * L;
    const col = back ? '#' + C(S.leg).multiplyScalar(.62).getHexString() : S.leg;
    ink(19); g.beginPath(); g.moveTo(hx, hy); g.lineTo(jx, jy); g.lineTo(...an); g.stroke(); g.strokeStyle = col; g.lineWidth = 10.5; g.stroke(); g.beginPath(); g.arc(jx, jy, 8.5, 0, 7); FS(col, 3.6);
    ink(2); g.globalAlpha = .55; for (let i = 1; i < 6; i++) { const q = i / 6, x = lerp(jx, an[0], q), y = lerp(jy, an[1], q); g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.stroke(); } g.globalAlpha = 1;
    g.save(); g.translate(an[0], an[1]); g.rotate(F[2] ?? 0); for (const [tx, ty] of FR ? [[-20, 8], [20, 8], [0, 13]] : [[-17, 9], [36, 3], [30, 10]]) { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(tx * .5, ty - 5, tx, ty); ink(15); g.stroke(); g.strokeStyle = col; g.lineWidth = 7.5; g.stroke(); } g.restore();
    // shaggy thigh
    g.beginPath(); g.moveTo(hx - 30, hy - 26); g.quadraticCurveTo(hx - 30, hy + 14, lerp(hx, jx, .72) - 12, lerp(hy, jy, .72)); g.lineTo(lerp(hx, jx, .86), lerp(hy, jy, .86) + 5); g.lineTo(lerp(hx, jx, .72) + 12, lerp(hy, jy, .72)); g.quadraticCurveTo(hx + 34, hy + 10, hx + 32, hy - 26); g.closePath(); FS(back ? S.b2 : S.b1, 4.6);
  };
  leg(-1, P.fl, true); leg(1, P.fr, false);
  // ---- neck and head (drawn after the body when the bird bends down in front)
  const hd = P.head ?? (FR ? [Math.sin(ph) * (run ? 10 : 2), -356 + br + (run ? Math.abs(s) * 8 : 0)] : null) ?? [run > 1 ? 150 + Math.sin(ph * 2) * 7 : 104, run > 1 ? -312 + Math.sin(ph * 2 + 1) * 9 : -352 + br], nb = FR ? rot(0, -40) : rot(66, -26), look = FR ? 1 : P.look ?? 0, hx = hd[0], hy = hd[1] + bob * .35 + sq * 30;
  const neck = () => {
    const cx = P.nc?.[0] ?? lerp(nb[0], hx, .5) + (FR ? 0 : hy < nb[1] ? 24 : 40), cy = P.nc?.[1] ?? lerp(nb[1], hy, hy < nb[1] ? .42 : .3), N = 16, L = [], Rr = [], pt = [];
    for (let i = 0; i <= N; i++) { const u = i / N, m = 1 - u, x = m * m * nb[0] + 2 * m * u * cx + u * u * hx, y = m * m * nb[1] + 2 * m * u * cy + u * u * hy, dx = 2 * m * (cx - nb[0]) + 2 * u * (hx - cx), dy = 2 * m * (cy - nb[1]) + 2 * u * (hy - cy), l = Math.hypot(dx, dy) || 1, w = lerp(36, 14.5, Math.pow(u, .62)); L.push([x - dy / l * w, y + dx / l * w]); Rr.push([x + dy / l * w, y - dx / l * w]); pt.push([x, y, dx / l, dy / l, w]); }
    const shape = () => { g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); Rr.reverse().forEach(p => g.lineTo(...p)); Rr.reverse(); g.closePath(); };
    shape(); const q = g.createLinearGradient(...nb, hx, hy); q.addColorStop(0, S.b1); q.addColorStop(.16, S.b1); q.addColorStop(.42, S.neck); q.addColorStop(.62, S.neck); q.addColorStop(.72, S.skin); q.addColorStop(1, S.skin); g.fillStyle = q; g.fill(); g.save(); g.clip();
    for (let i = 0; i < 70; i++) { const u = R1(i) * .74, k = pt[Math.floor(u * N)], o = (R1(i + 200) * 2 - 1) * k[4]; g.beginPath(); const x = k[0] - k[3] * o, y = k[1] + k[2] * o; g.moveTo(x, y); g.lineTo(x - k[2] * (10 + 9 * R1(i + 9)) - k[3] * 4, y - k[3] * (10 + 9 * R1(i + 9))); g.strokeStyle = i % 3 ? 'rgba(25,14,14,.5)' : S.b3; g.lineWidth = 2.6; g.stroke(); }
    g.fillStyle = 'rgba(20,10,24,.24)'; g.beginPath(); L.forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); pt.slice().reverse().forEach(p => g.lineTo(p[0], p[1])); g.fill(); g.restore(); ink(5.4); for (const E of [L, Rr]) { g.beginPath(); E.slice(FR ? 2 : 4).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); }
  };
  const head = () => {
    const E = P.eyes ?? {}, o = E.o ?? .85, B = P.brow ?? {}, front = look > .5, op = P.beak ?? 0; g.save(); g.translate(hx, hy); g.rotate((P.tilt ?? 0)); const hs = P.hs ?? 1.18; g.scale(hs, hs);
    const blink = P.nb ? 1 : ((t + id * 1.37) % 2.7) < .11 ? 0 : 1, crest = (n, sx) => { ink(4.4); for (let i = 0; i < n; i++) { const a = -2.65 + i * (2.15 / (n - 1)), L = 15 + 9 * R1(i + id) + (S === EMU.dark ? 5 : 0), w = Math.sin(t * 5 + i) * 2 - (run > 1 ? 9 : 0); g.beginPath(); g.moveTo(Math.cos(a) * 26 * sx, Math.sin(a) * 25); g.quadraticCurveTo(Math.cos(a) * 34 * sx + w * .4, Math.sin(a) * 34, Math.cos(a) * (28 + L) * sx + w, Math.sin(a) * (27 + L)); g.lineWidth = 5.5; g.strokeStyle = S.crest; g.stroke(); } };
    const eye = (x, y, r) => {
      const oo = o * blink; if (E.k === 'happy') { ink(5); g.beginPath(); g.arc(x, y + 5, r * .8, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } else if (oo < .1) { ink(5); g.beginPath(); g.moveTo(x - r, y + 1); g.quadraticCurveTo(x, y + 6, x + r, y + 1); g.stroke(); }
      else { const rr = r * lerp(.92, 1.16, clamp((o - .8) * 2)); g.beginPath(); g.arc(x, y, rr, 0, 7); FS('#fffdf6', 4.2); g.save(); g.beginPath(); g.arc(x, y, rr - 1, 0, 7); g.clip(); const px = x + (E.px ?? .25) * rr * .5, py = y + (E.py ?? 0) * rr * .5; g.fillStyle = '#d58a2c'; g.beginPath(); g.arc(px, py, rr * (o > 1.2 ? .40 : .55), 0, 7); g.fill(); g.fillStyle = INK; g.beginPath(); g.arc(px, py, rr * (o > 1.2 ? .20 : .34), 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(px - rr * .16, py - rr * .2, rr * .13, 0, 7); g.fill();
        if (oo < .8) { g.fillStyle = S.skin; g.fillRect(x - rr - 2, y - rr - 2, rr * 2 + 4, (rr * 2) * (.8 - oo) + 2); g.restore(); g.save(); const ly = y - rr + rr * 2 * (.8 - oo); ink(4.4); const h = Math.sqrt(Math.max(0, rr * rr - (ly - y) ** 2)); g.beginPath(); g.moveTo(x - h, ly); g.lineTo(x + h, ly); g.stroke(); } g.restore(); }
    };
    const brow = (x, y, sd, w = 15) => { g.save(); g.translate(x, y - (B.r ?? 0) - Math.max(0, o - .9) * 10); g.rotate((B.a ?? 0) * sd); ink(6.4); g.beginPath(); g.moveTo(-w, 2); g.quadraticCurveTo(0, -4, w, 2); g.stroke(); g.restore(); };
    if (!front) {
      crest(7, 1); g.beginPath(); g.ellipse(-2, 0, 31, 27, 0, 0, 7); FS(S.skin); g.save(); g.beginPath(); g.ellipse(-2, 0, 30, 26, 0, 0, 7); g.clip(); g.fillStyle = S.crest; g.beginPath(); g.ellipse(-10, -26, 36, 19, -.1, 0, 7); g.fill(); g.fillStyle = 'rgba(30,20,50,.2)'; g.beginPath(); g.ellipse(-22, 12, 24, 20, 0, 0, 7); g.fill(); g.restore();
      // beak: upper and lower half
      g.save(); g.translate(22, 6); g.rotate(op * .5); g.beginPath(); g.moveTo(-6, 0); g.lineTo(30, 4); g.quadraticCurveTo(22, 14, -4, 13); g.closePath(); FS('#' + C(S.beak).multiplyScalar(.75).getHexString(), 4.4); g.restore(); if (op > .3) { g.fillStyle = '#c4514c'; g.beginPath(); g.ellipse(31, 10 + op * 6, 11, 4, op * .3, 0, 7); g.fill(); }
      g.save(); g.translate(22, 4); g.rotate(-op * .22); g.beginPath(); g.moveTo(-6, -11); g.quadraticCurveTo(22, -12, 43, 3); g.quadraticCurveTo(38, 9, 28, 6); g.lineTo(-5, 5); g.closePath(); FS(S.beak, 4.6); g.beginPath(); g.ellipse(13, -3, 4, 1.8, .15, 0, 7); g.fillStyle = INK; g.fill(); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(2, -7); g.quadraticCurveTo(18, -8, 30, -2); g.stroke(); g.restore();
      eye(4, -6, 14); brow(5, -25, -1);
    } else {
      crest(9, 1.05); g.beginPath(); g.ellipse(0, 0, 34, 29, 0, 0, 7); FS(S.skin); g.save(); g.beginPath(); g.ellipse(0, 0, 33, 28, 0, 0, 7); g.clip(); g.fillStyle = S.crest; g.beginPath(); g.ellipse(0, -29, 38, 16, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(30,20,50,.18)'; g.beginPath(); g.ellipse(-24, 12, 20, 24, 0, 0, 7); g.fill(); g.restore();
      eye(-17, -6, 14.5); eye(17, -6, 14.5); brow(-18, -25, -1, 13); brow(18, -25, 1, 13);
      if (op > .1) { g.beginPath(); g.moveTo(-10, 12); g.quadraticCurveTo(0, 20 + op * 26, 10, 12); g.closePath(); FS('#7a2a2a', 4); } g.beginPath(); g.moveTo(-14, 4); g.quadraticCurveTo(0, -4, 14, 4); g.quadraticCurveTo(9, 19, 0, 27 - op * 5); g.quadraticCurveTo(-9, 19, -14, 4); g.closePath(); FS(S.beak, 4.6); g.fillStyle = INK; for (const q of [-1, 1]) { g.beginPath(); g.ellipse(q * 5, 7, 2.2, 1.6, 0, 0, 7); g.fill(); }
    }
    if (P.hat) P.hat(g); g.restore();
  };
  if (hd[1] > -200 && !FR) { neck(); }
  // ---- body: shaggy mop with a jagged skirt
  g.save(); g.translate(bx, by); g.rotate(tilt); const sway = run > 1 ? Math.sin(ph * 2) * 8 : Math.sin(t * 1.7 + id) * 3, body = () => {
    if (FR) { g.beginPath(); g.moveTo(30, -66); g.bezierCurveTo(74, -58, 98, -14, 88, 34); for (let i = 0; i <= 11; i++) { const u = i / 11, x = lerp(88, -88, u), y = 34 + Math.sin(u * Math.PI) * 26; g.lineTo(x + 5, y); g.lineTo(x - 6 + sway * .4, y + 17 + 8 * R1(i + id * 7)); } g.bezierCurveTo(-98, -14, -74, -58, -30, -66); g.quadraticCurveTo(0, -78, 30, -66); g.closePath(); return; }
    g.beginPath(); g.moveTo(76, -44); g.bezierCurveTo(48, -66, 14, -78, -26, -72); g.bezierCurveTo(-74, -64, -116, -30, -134 - sway * .4, 22); const n = 15; for (let i = 0; i <= n; i++) { const u = i / n, x = lerp(-134, 84, u), y = 22 + Math.sin(u * Math.PI) * 38 - u * 18, sw = sway * (1 - u); g.lineTo(x - 7 - sw, y + 17 + 9 * R1(i + id * 7)); g.lineTo(x + 5 - sw * .4, y); } g.bezierCurveTo(106, -4, 104, -30, 76, -44); g.closePath(); };
  body(); g.fillStyle = S.b1; g.fill(); g.save(); g.clip(); const gr = g.createLinearGradient(0, -80, 0, 70); gr.addColorStop(0, 'rgba(255,226,170,.34)'); gr.addColorStop(.4, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(24,10,24,.55)'); g.fillStyle = gr; g.fillRect(-170, -100, 320, 220);
  for (let i = 0; i < 120; i++) { const x = lerp(-140, 96, R1(i + 11)), y = lerp(-70, 62, R1(i + 77)), l = 16 + 16 * R1(i + 5), a = lerp(2.5, 1.7, (x + 140) / 236) + (R1(i + 31) - .5) * .4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * l * .5 - 3, y + Math.sin(a) * l * .5, x + Math.cos(a) * l - sway * .3, y + Math.sin(a) * l); g.strokeStyle = [S.b2, S.b3, 'rgba(24,12,14,.75)', S.b2][i % 4]; g.lineWidth = 2.4 + 2.2 * R1(i + 3); g.lineCap = 'round'; g.stroke(); }
  g.restore(); body(); ink(5.8); g.stroke(); if (P.onBody) P.onBody(g); g.restore();
  if (hd[1] <= -200 || FR) neck(); head(); if (P.top) P.top(g, { hx, hy });
}
// ---------------------------------------------------------------- flock: one atlas, thousands of birds
const CELL = 320, COLS = 8, ROWS = 4; let AT;
function atlas() {
  if (AT) return AT; const [c, g] = canvas(CELL * COLS, CELL * ROWS), k = CELL / 420; const put = (r, i, S, P) => { g.save(); g.beginPath(); g.rect(i * CELL, r * CELL, CELL, CELL); g.clip(); g.translate(i * CELL + CELL * .47, (r + 1) * CELL - 6); g.scale(k, k); drawEmu(g, S, { t: 1 + i * .3, id: i, nb: 1, ...P }); g.restore(); };
  for (let i = 0; i < 8; i++) { const ph = i / 8 * Math.PI * 2; put(0, i, EMU.brown, { run: 2, ph, eyes: { o: 1.1, px: .4 }, hs: 1.25 }); put(1, i, i % 2 ? EMU.brown : EMU.brown, { run: 1, ph, hs: 1.25 }); }
  const idle = [{}, { look: 1 }, { head: [90, -330], tilt: -.12 }, { look: 1, eyes: { o: .55 } }], S4 = [EMU.brown, EMU.sand, EMU.dark, EMU.brown];
  idle.forEach((p, i) => put(2, i, S4[i], { hs: 1.3, ...p })); for (let i = 0; i < 4; i++) put(2, 4 + i, S4[i], { head: [150 + (i % 2) * 12, -62 - (i % 3) * 26], tilt: .7, hs: 1.25, body: .12, eyes: { o: .8, py: .3 }, beak: i % 2 * .5 });
  for (let i = 0; i < 8; i++) put(3, i, i % 2 ? EMU.brown : EMU.brown, { front: 1, run: 1, ph: i / 8 * Math.PI * 2, hs: 1.3, eyes: { o: .8, px: 0 } });
  AT = tex(c); AT.generateMipmaps = true; AT.minFilter = THREE.LinearMipmapLinearFilter; AT.anisotropy = 4; return AT;
}
const H = 420 * UNIT;
export class Flock {
  constructor(S, max = 1000) {
    const g = new THREE.PlaneGeometry(H, H); g.translate(H * .03, H / 2 - 6 / (CELL / 420) * UNIT, 0); this.F = new Float32Array(max); this.max = max; this.af = new THREE.InstancedBufferAttribute(this.F, 1); g.setAttribute('aF', this.af); this.uN = { value: V(0, .7, .7) };
    this.m = lite({ map: atlas(), at: .42, a2c: 1, side: THREE.DoubleSide, oneN: 1, nosh: 1, u: { uN: this.uN }, vpars: 'attribute float aF;uniform vec3 uN;', vmain: `vU=(uv+vec2(mod(aF,${COLS}.),${ROWS - 1}.-floor(aF/${COLS}.)))/vec2(${COLS}.,${ROWS}.);`, vpost: 'n=uN;', em: '#ffffff', emi: .1, emap: 1 });
    this.mesh = new THREE.InstancedMesh(g, this.m, max); this.mesh.frustumCulled = false; const sg = new THREE.CircleGeometry(.62, 14); sg.rotateX(-Math.PI / 2);
    this.sh = new THREE.InstancedMesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*viewMatrix*modelMatrix*instanceMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;void main(){gl_FragColor=vec4(.10,.05,.07,.55*smoothstep(1.,.1,length(u)));}' }), max); this.sh.frustumCulled = false; this.sh.renderOrder = 1;
    this.root = new THREE.Group(); this.root.add(this.mesh, this.sh); S.prop(this.root); this.o = new THREE.Object3D(); this.n = 0; this.cam = V(0, 2, 10); this.dir = S.dir;
  }
  begin(cam) { this.n = 0; this.root.visible = true; if (cam) this.cam.set(...cam); }
  put(x, y, z, frame, o = {}) { // frame: run 0-7, walk 8-15, idle 16-19, eat 20-23, front walk 24-31
    if (this.n >= this.max) return; const i = this.n++, d = this.o, s = o.s ?? 1; d.position.set(x, y, z); d.rotation.set(0, Math.atan2(this.cam.x - x, this.cam.z - z), 0); d.scale.set(o.flip ? -s : s, s, s); if (o.rz) d.rotateZ(o.rz); d.updateMatrix(); this.mesh.setMatrixAt(i, d.matrix); this.F[i] = frame;
    d.rotation.set(0, .5, 0); d.position.set(x - this.dir.x * .5, (o.gy ?? y) + .03, z - this.dir.z * .5); d.scale.set(1.5 * s, 1, .75 * s); d.updateMatrix(); this.sh.setMatrixAt(i, d.matrix); }
  end() { this.mesh.count = this.sh.count = this.n; this.af.needsUpdate = this.mesh.instanceMatrix.needsUpdate = this.sh.instanceMatrix.needsUpdate = true; const y = Math.atan2(this.cam.x, this.cam.z); this.uN.value.copy(this.dir).multiplyScalar(.8).add(V(0, .3, .45)).normalize(); }
}
// ---------------------------------------------------------------- kangaroo for the coat of arms (faces +x)
export function drawRoo(g, S, P) {
  const t = P.t ?? 0, br = Math.sin(t * 2) * 2, A = '#b5683c', B = '#8a4a2a', K = '#e8c9a0', ink = (w = 5) => { g.strokeStyle = INK; g.lineWidth = w; g.lineJoin = 'round'; g.lineCap = 'round'; }, FS = (c, w = 5) => { g.fillStyle = c; g.fill(); ink(w); g.stroke(); };
  g.beginPath(); g.moveTo(-40, -120); g.bezierCurveTo(-90, -90, -130, -30, -230, -12); g.quadraticCurveTo(-244, -2, -226, 0); g.bezierCurveTo(-130, 0, -70, -20, -8, -60); g.closePath(); FS(A);
  for (const [k, c] of [[14, B], [-8, A]]) { g.beginPath(); g.moveTo(-50 + k, -130); g.bezierCurveTo(-76 + k, -70, -34 + k, -44, -26 + k, -24); g.lineTo(-44 + k, -14); g.quadraticCurveTo(-50 + k, 0, -34 + k, 0); g.lineTo(76 + k, 0); g.quadraticCurveTo(88 + k, -10, 66 + k, -16); g.lineTo(8 + k, -26); g.bezierCurveTo(60 + k, -60, 62 + k, -120, 20 + k, -140); g.closePath(); FS(c); }
  g.beginPath(); g.moveTo(-54, -100); g.bezierCurveTo(-80, -190, -10, -260, 26, -296 + br); g.lineTo(66, -276 + br); g.bezierCurveTo(66, -220, 78, -150, 40, -92); g.quadraticCurveTo(-10, -64, -54, -100); g.closePath(); FS(A); g.save(); g.clip(); g.fillStyle = K; g.beginPath(); g.ellipse(58, -170, 26, 92, .1, 0, 7); g.fill(); g.fillStyle = 'rgba(40,12,24,.28)'; g.beginPath(); g.ellipse(-52, -130, 40, 100, .3, 0, 7); g.fill(); g.restore();
  const ay = P.arm ?? -214; for (const k of [10, -6]) { ink(21); g.beginPath(); g.moveTo(36 + k, -224 + br); g.quadraticCurveTo(62 + k, -184, 104 + k * .5, ay + k); g.stroke(); g.strokeStyle = k > 0 ? B : A; g.lineWidth = 11; g.stroke(); g.beginPath(); g.arc(106 + k * .5, ay + k, 9, 0, 7); FS('#5a3222', 3.6); }
  g.save(); g.translate(56, -318 + br); g.rotate(P.tilt ?? -.06); for (const [x, r, c] of [[-4, -.12, B], [-24, -.42, A]]) { g.save(); g.translate(x, -22); g.rotate(r); g.beginPath(); g.moveTo(-10, 4); g.bezierCurveTo(-20, -40, -4, -66, 2, -70); g.bezierCurveTo(16, -50, 16, -18, 10, 4); g.closePath(); FS(c); g.beginPath(); g.ellipse(1, -30, 5, 22, 0, 0, 7); g.fillStyle = '#e0a48a'; g.fill(); g.restore(); }
  g.beginPath(); g.moveTo(-34, 4); g.bezierCurveTo(-36, -34, 6, -38, 22, -20); g.quadraticCurveTo(56, -10, 66, 4); g.quadraticCurveTo(70, 20, 50, 22); g.quadraticCurveTo(0, 38, -34, 4); g.closePath(); FS(A); g.beginPath(); g.ellipse(61, 4, 8, 6, .3, 0, 7); g.fillStyle = INK; g.fill(); ink(3.6); g.beginPath(); g.moveTo(56, 14); g.quadraticCurveTo(42, 20, 30, 14); g.stroke();
  const E = P.eyes ?? {}; g.beginPath(); g.arc(12, -8, 12, 0, 7); FS('#fffdf6', 4); g.fillStyle = INK; g.beginPath(); g.arc(12 + (E.px ?? .5) * 6, -8 + (E.py ?? 0) * 5, 5, 0, 7); g.fill(); ink(5.6); g.beginPath(); g.moveTo(0, -25 - (P.brow?.r ?? 0)); g.lineTo(24, -27 - (P.brow?.r ?? 0)); g.stroke(); g.restore();
}
