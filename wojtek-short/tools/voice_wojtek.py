"""Corporal Wojtek: cut the narration lines into one track + word timings.
python tools/voice_wojtek.py  ->  out/voice.wav, data/words.json
Uses the same forced-alignment path as voice.py (pocketsphinx)."""
import json, subprocess, sys, numpy as np, soundfile as sf
sys.path.insert(0, __file__.rsplit('/', 1)[0])
from voice import align  # reuse the aligner
import voice as VMOD
VMOD.ADD.update({
 'wojtek': 'V OY T EH K', 'cassino': 'K AH S IY N OW', 'monte': 'M AA N T EY',
 'palestine': 'P AE L AH S T AY N', 'soviet': 'S OW V IY EH T', 'iran': 'IH R AA N',
 'edinburgh': 'EH D IH N B ER AH', 'scotland': 'S K AA T L AH ND', 'corps': 'K AO R',
 'monastery': 'M AA N AH S T EH R IY', 'paybook': 'P EY B UH K', 'artillery': 'AA R T IH L ER IY',
 'kilo': 'K IY L OW', 'condensed': 'K AH N D EH N S T', 'polish': 'P OW L IH SH',
 'labour': 'L EY B ER', 'private': 'P R AY V AH T', 'corporal': 'K AO R P ER AH L', 'badge': 'B AE JH',
 'eighteenth': 'EY T IY N TH',
 'shells': 'SH EH L Z', 'cigarettes': 'S IH G ER EH T S',
})
SR = 48000
LINES = [
 ("L1", "Nineteen forty-two, Iran. Polish soldiers, just released from Soviet labour camps, are moving toward Palestine when a boy offers them a bear cub. His mother was shot by hunters.", .55),
 ("L2", "They buy the cub, feed him condensed milk from a bottle, and name him Wojtek. He grows up inside the army. He sleeps in their tents. He drinks their beer. He eats their cigarettes.", .5),
 ("L3", "In nineteen forty-four the Polish Second Corps sails for Italy, and British rules are simple: no animals on board. So the soldiers enlist him. Private Wojtek. Service number, paybook, rations.", .5),
 ("L4", "Then comes Monte Cassino, four months of the worst fighting in Italy. The men carry crates of artillery shells up the slope, at night. One night they look up, and the bear is doing it too.", .55),
 ("L5", "Standing on his hind legs, a forty-five kilo crate of shells in his paws, walking it to the guns. He never drops one. The company makes him a corporal, and puts him on their badge: a bear carrying a shell.", .55),
 ("L6", "The monastery falls on the eighteenth of May. The Poles lost nearly a thousand men. The bear who was never a soldier went home to Scotland, and spent his last years in Edinburgh Zoo. The men who gave him cigarettes never forgot him. Neither did Poland.", .9),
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
