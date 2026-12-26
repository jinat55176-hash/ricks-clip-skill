// hand-tuned captions; tokens must match data/words.json exactly
export const CAPS = `May, nineteen forty-one.
The German battleship Bismarck / is the most feared ship at sea.
Two thousand two hundred men.
And, by one story, / one black-and-white cat.
Twelve days later / Bismarck is a burning wreck.
Only a hundred and fifteen / men survive.
Hours after the sinking, / a British destroyer,
HMS Cossack, / pulls a cat out of the Atlantic.
He is floating / on a plank.
They name him Oscar.
Four months later / a U-boat breaks Cossack in half.
A hundred and fifty-nine / men die.
The cat survives again.
They take him to Gibraltar / and give him a new name.
Unsinkable Sam.
Then he is posted / to an aircraft carrier,
HMS Ark Royal.
Six weeks later / a torpedo hits her.
She goes down / thirty miles from Gibraltar.
They find Sam in the water, / on a plank,
angry but quite unharmed.
Three ships sunk / in six months.
The Navy decides / not to test it any further.
No more ships for Sam.
He finishes the war / in the office of the Governor
of Gibraltar, / then in a sailors' home in Belfast,
and dies in nineteen fifty-five.
One honest warning.
No German record proves / that cat was ever on the Bismarck,
and one famous photo of him / is actually a different cat.
But the wartime files / agree on one thing.
The cat from the water / would not drown.`;
export function chunks(W) {
  let i = 0; const out = CAPS.split('\n').map(l => { const lines = l.split(' / ').map(p => p.split(' ').map(tk => { const m = tk.match(/~(\d+)(.*)$/); const cnt = m ? +m[1] : 1, a = i; i += cnt; return { t: m ? tk.replace(/~\d+/, '') : tk, s: W[a].s, e: W[i - 1].e }; })); const f = lines.flat(); return { lines, s: f[0].s, e: f[f.length - 1].e }; });
  if (i !== W.length) throw new Error(`captions cover ${i} of ${W.length} words`);
  out.forEach((c, k) => { c.x = Math.min(out[k + 1] ? out[k + 1].s - .03 : 1e9, c.e + .45); }); return out;
}
