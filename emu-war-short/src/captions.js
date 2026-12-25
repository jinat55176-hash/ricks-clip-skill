// Subtitles: whole phrases, numbers as digits, '/' = second line, '~n' = this token covers n spoken words.
export const CAPS = `In 1932~2, / the Australian army
went to war...
against birds.
The soldiers / had machine guns.
The birds had...
legs.
Meet the enemy...
the emu.
Up to 6 feet tall.
30 miles an hour.
And 20,000~2 of them...
had just found / the farmers' wheat.
But many of / those farmers
were veterans / of the First World War.
So they didn't ask / for scarecrows.
They asked / for machine guns.
The government / said yes!
And sent...
three men.
With two guns,
and 10,000~2 bullets.
Day one.
Fifty emus.
The guns open fire...
and the birds scatter / in every direction.
Day three.
An ambush.
A thousand emus
walk straight / toward the guns.
Wait for it...
wait for it...
Fire!
Twelve birds fall.
And then...
the gun jams.
So... they put / a gun on a truck.
But the ride / is so rough...
the gunner can't / fire a single shot.
And the truck?
It can't even / catch the emus.
Meanwhile, the birds / get organized.
Each group / has a lookout.
One tall emu / stands guard,
while the others eat.
After six days,
and 2,500~2 bullets,
the major reports / some good news.
No casualties...
among his own men.
In parliament, / someone asks
if there will be / a medal.
The answer?
“The emus have won
every round so far.”
The army tries again,
for almost a month.
The major's / final count?
986~4 birds...
out of 20,000~2.
Later, the farmers ask / for the army again.
Three times!
The answer / is always no.
They get / a fence instead.
And today,
look at Australia's / coat of arms.
Who is standing / right there?
The emu.
Undefeated.`;
export function chunks(W) {
  let i = 0; const out = CAPS.split('\n').map(l => { const lines = l.split(' / ').map(p => p.split(' ').map(tk => { const [t, k = 1] = tk.split('~'), m = tk.match(/~(\d+)(.*)$/); const cnt = m ? +m[1] : 1, a = i; i += cnt; return { t: m ? t + m[2] : tk, s: W[a].s, e: W[i - 1].e }; })); const f = lines.flat(); return { lines, s: f[0].s, e: f[f.length - 1].e }; });
  if (i !== W.length) throw new Error(`captions cover ${i} of ${W.length} words`);
  out.forEach((c, k) => { c.x = Math.min(out[k + 1] ? out[k + 1].s - .03 : 1e9, c.e + .45); }); return out;
}
