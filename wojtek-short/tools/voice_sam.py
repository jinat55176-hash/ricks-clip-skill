"""Unsinkable Sam: cut the narration lines into one track + word timings.
python tools/voice_sam.py  ->  out/voice.wav, data/words.json
Uses the same forced-alignment path as voice.py (pocketsphinx)."""
import json, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from voice import align  # reuse the aligner
import voice as VMOD
VMOD.ADD.update({
 'hms': 'EY CH EH M EH S', 'bismarck': 'B IH Z M AA R K', 'cossack': 'K AA S AE K',
 'ark': 'AA R K', 'gibraltar': 'JH IH B R AO L T ER', 'belfast': 'B EH L F AE S T',
 'sam': 'S AE M', 'oscar': 'AA S K ER', 'unsinkable': 'AH N S IH NG K AH B AH L',
 'uboat': 'Y UW B OW T', 'royal': 'R OY AH L', 'governor': 'G AH V ER N ER',
 'carrier': 'K AE R IY ER', 'destroyer': 'D IH S T R OY ER', 'plank': 'P L AE NG K',
 'fifty': 'F IH F T IY', 'fifteen': 'F IH F T IY N', 'belfast,': 'B EH L F AE S T',
})

SR = 48000
LINES = [
 ("L1", "May, nineteen forty-one. The German battleship Bismarck is the most feared ship at sea. Two thousand two hundred men. And, by one story, one black-and-white cat.", .55),
 ("L2", "Twelve days later Bismarck is a burning wreck. Only a hundred and fifteen men survive. Hours after the sinking, a British destroyer, HMS Cossack, pulls a cat out of the Atlantic. He is floating on a plank. They name him Oscar.", .5),
 ("L3", "Four months later a U-boat breaks Cossack in half. A hundred and fifty-nine men die. The cat survives again. They take him to Gibraltar and give him a new name. Unsinkable Sam.", .5),
 ("L4", "Then he is posted to an aircraft carrier, HMS Ark Royal. Six weeks later a torpedo hits her. She goes down thirty miles from Gibraltar. They find Sam in the water, on a plank, angry but quite unharmed.", .55),
 ("L5", "Three ships sunk in six months. The Navy decides not to test it any further. No more ships for Sam. He finishes the war in the office of the Governor of Gibraltar, then in a sailors' home in Belfast, and dies in nineteen fifty-five.", .55),
 ("L6", "One honest warning. No German record proves that cat was ever on the Bismarck, and one famous photo of him is actually a different cat. But the wartime files agree on one thing. The cat from the water would not drown.", .9),
]
HEAD = .35
out = [np.zeros(int(HEAD * SR))]; words = []
for k, (name, txt, gap) in enumerate(LINES):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'data/lines/{name}.mp3',
                    '-af', 'highpass=f=70,adeclick', '-ar', str(SR), '-ac', '1', f'out/{name}.wav'], check=True)
    y, _ = sf.read(f'out/{name}.wav'); y = np.nan_to_num(y).astype(float)
    # trim head/tail silence
    h = 480; e = np.array([np.sqrt((y[i:i + h] ** 2).mean() + 1e-12) for i in range(0, len(y) - h, h)])
    on = np.where(e > max(e.max() * .04, 1e-5))[0]
    a = max(0, on[0] * h - 2400); b = min(len(y), (on[-1] + 3) * h)
    y = y[a:b].copy(); f = 480; y[:f] *= np.linspace(0, 1, f); y[-f:] *= np.linspace(1, 0, f)
    y *= .1 / np.sqrt((y[np.abs(y) > .01] ** 2).mean())
    off = sum(map(len, out)) / SR; al = align(y, txt)
    words += [dict(t=w, s=round(off + s, 3), e=round(off + q, 3),
                   p=[(n, round(off + s2, 3), round(off + q2, 3)) for n, s2, q2 in ph], l=k)
              for w, s, q, ph in al]
    d = len(y) / SR; print(f'{k + 1} {name}: {d:.2f}s  {len(al)} words  {len(al) / d * 60:.0f} wpm  starts {off:.2f}')
    out += [y, np.zeros(int(gap * SR))]
v = np.concatenate(out)
sf.write('out/voice.wav', v, SR)
json.dump(words, open('data/words.json', 'w'))
print('total %.2f s, %d words, %.0f wpm' % (len(v) / SR, len(words), len(words) / len(v) * SR * 60))
for k in range(len(LINES)):
    g = [w for w in words if w['l'] == k]
    print(f'  line {k + 1}: {g[0]["s"]:.2f} -> {g[-1]["e"]:.2f}')
