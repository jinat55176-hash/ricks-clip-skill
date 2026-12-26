// Subtitles: whole phrases, numbers as digits, '/' = second line, '~n' = this token covers n spoken words.
export const CAPS = `1945.~2
A German submarine / is destroyed...
by its own toilet!
Not a torpedo.
Not a bomb.
A flush.
Meet the U-1206.
Fifty men,
220~4 feet / of steel...
and one brand-new / invention.
A toilet you can flush,
deep underwater!
On older submarines,
you couldn't.
Down there, / the sea pushes back.
So the crew used...
buckets.
The new toilet / used high pressure,
to blast / everything out.
But there was a catch.
The valves / had to be turned
in exactly / the right order.
It was so / complicated...
it needed / its own specialist.
April 14th.
200~2 feet down,
off the coast / of Scotland.
The story goes...
the captain / had to go.
He's twenty-seven.
He commands / an entire submarine.
How hard / can a toilet be?
So he flushes it / himself.
Something / goes wrong.
He calls / the specialist.
The specialist / grabs a valve...
and turns it.
It's the wrong valve.
The North Sea / comes in.
Through the toilet!
And right / underneath it?
The batteries.
Salt water / meets battery acid...
and makes / chlorine gas.
Poison.
They can't breathe.
They can't stay down.
There's only / one way out.
Up!
They surface,
8 miles / from Scotland...
and British planes / spot them.
They can't dive.
They can't run.
So the captain gives / one last order.
Sink her ourselves.
46 men / made it out alive.
Four did not.
In her whole career,
the U-1206 sank
exactly / one submarine.
Her own.
But the captain / told it differently.
His report says
he was in / the engine room,
fixing an engine.
The toilet?
That was / somebody else.
So who / really flushed?
Nobody / can prove it.
But the lesson / is clear.
Always...
read the instructions.`;
export function chunks(W) {
  let i = 0; const out = CAPS.split('\n').map(l => { const lines = l.split(' / ').map(p => p.split(' ').map(tk => { const [t, k = 1] = tk.split('~'), m = tk.match(/~(\d+)(.*)$/); const cnt = m ? +m[1] : 1, a = i; i += cnt; return { t: m ? t + m[2] : tk, s: W[a].s, e: W[i - 1].e }; })); const f = lines.flat(); return { lines, s: f[0].s, e: f[f.length - 1].e }; });
  if (i !== W.length) throw new Error(`captions cover ${i} of ${W.length} words`);
  out.forEach((c, k) => { c.x = Math.min(out[k + 1] ? out[k + 1].s - .03 : 1e9, c.e + .45); }); return out;
}
