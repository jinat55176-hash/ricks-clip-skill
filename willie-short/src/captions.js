// Subtitles: whole phrases, numbers as digits, '/' = second line, '~n' = this token covers n spoken words.
export const CAPS = `A brand-new / American destroyer
fires a live torpedo...
at the President!
Not the enemy.
Their own side.
By accident.
Meet the / William D. Porter.
The crew called her / Willie Dee.
The Willie Dee / backs out of harbour...
and her anchor / tears the side off
a sister ship.
For practice, / take out the primer,
and no torpedo / can fire.
Fire one.
Nothing.
Fire two.
Nothing.
Fire three...
Something terrible / goes very, very right.
A live torpedo / is in the water.
Straight at the Iowa!
The Iowa turns hard.
Every gun / swings round...
and points at / the Willie Dee.
The torpedo explodes / in the Iowa's wake,
3,000~2 yards / behind her.
Nobody is hurt.
But the whole crew / of the Willie Dee
is placed / under arrest.
Until the President / himself steps in.
Let him go,
he says.
It was an accident.
Two years later, / off Okinawa,
a Japanese dive bomber
comes straight at her.
The plane hits the sea,
slides under / the hull...
and explodes.
Three hours later, / the Willie Dee sinks.
And this time,
the unluckiest ship / in the Navy loses...
not a single man.
Remember / the Willie Dee.
Take out the primer.`;
export function chunks(W) {
  let i = 0; const out = CAPS.split('\n').map(l => { const lines = l.split(' / ').map(p => p.split(' ').map(tk => { const [t, k = 1] = tk.split('~'), m = tk.match(/~(\d+)(.*)$/); const cnt = m ? +m[1] : 1, a = i; i += cnt; return { t: m ? t + m[2] : tk, s: W[a].s, e: W[i - 1].e }; })); const f = lines.flat(); return { lines, s: f[0].s, e: f[f.length - 1].e }; });
  if (i !== W.length) throw new Error(`captions cover ${i} of ${W.length} words`);
  out.forEach((c, k) => { c.x = Math.min(out[k + 1] ? out[k + 1].s - .03 : 1e9, c.e + .45); }); return out;
}
