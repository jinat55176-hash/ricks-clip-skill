// Auto caption layout: pure-white bold captions, 2 lines max, broken on punctuation / 4-word groups.
export function chunks(W) {
  const lines = []; let cur = [];
  const flush = () => { if (cur.length) { lines.push(cur); cur = []; } };
  for (const w of W) {
    cur.push(w);
    const punct = /[,.:;!?]$/.test(w.t);
    if (punct && cur.length >= 2) flush();
    else if (cur.length >= 4) flush();
  }
  flush();
  const caps = []; let i = 0;
  while (i < lines.length) {
    const a = lines[i], nw = a.length;
    if (i + 1 < lines.length && nw + lines[i + 1].length <= 9) { caps.push([a, lines[i + 1]]); i += 2; }
    else { caps.push([a]); i += 1; }
  }
  const out = caps.map((ls) => {
    const f = ls[0], l = ls[ls.length - 1];
    return { lines: ls, s: f[0].s, e: l[l.length - 1].e };
  });
  out.forEach((c, k) => { c.x = Math.min(out[k + 1] ? out[k + 1].s - .03 : 1e9, c.e + .5); });
  return out;
}
