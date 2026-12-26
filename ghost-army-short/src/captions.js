// Subtitles: whole phrases, numbers as digits, '/' = second line, '~n' = this token covers n spoken words.
export const CAPS = `Four American soldiers / just picked up a tank.
More than 30 tons / with their bare hands!
Two Frenchmen / on bicycles
stop and stare.
The guard just shrugs.
“The Americans...
are very strong.”
But look closer.
It's 1944~2...
and that tank?
It's a balloon!
Meet the Ghost Army.
1,100~2 painters, actors, / and sound engineers,
with one secret mission:
make Hitler's army / fight an enemy
that isn't there.
Their rubber Sherman / weighs just 93 pounds.
One air pump, / 20 minutes...
and boom!
Instant tank division.
But balloons / don't leave tracks.
So a bulldozer / draws them.
And balloons don't roar.
So they bolt / 500-pound speakers
onto half-tracks,
and play the sound / of real tanks,
through the night.
Up to 15 miles away,
the Germans hear / an army coming.
They fake the / radio chatter, too.
Then they go / to the café,
get loud,
and “accidentally” / let every spy hear
the wrong plan.
March 1945~2.
The river Rhine.
1,100~2 men pretend / to be 30,000~2,
with 600~2 balloons.
And the Germans / fall for it!
They shell...
rubber.
10 miles north,
the real army crosses,
almost untouched.
They pulled this off / more than 20 times,
and saved an estimated / 15,000 to 30,000~2 lives.
Then the army / told them:
never tell anyone.
Not even your wife.
The files stayed secret
for 50 years.
So if grandpa ever says / he once lifted a tank...
believe him.`;
export function chunks(W) {
  let i = 0; const out = CAPS.split('\n').map(l => { const lines = l.split(' / ').map(p => p.split(' ').map(tk => { const [t, k = 1] = tk.split('~'), m = tk.match(/~(\d+)(.*)$/); const cnt = m ? +m[1] : 1, a = i; i += cnt; return { t: m ? t + m[2] : tk, s: W[a].s, e: W[i - 1].e }; })); const f = lines.flat(); return { lines, s: f[0].s, e: f[f.length - 1].e }; });
  if (i !== W.length) throw new Error(`captions cover ${i} of ${W.length} words`);
  out.forEach((c, k) => { c.x = Math.min(out[k + 1] ? out[k + 1].s - .03 : 1e9, c.e + .45); }); return out;
}
