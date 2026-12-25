"""python tools/voice.py : natural-pace narration. No time-stretching: only trims clip ends, spaces the clips and cleans the tone.
Writes out/voice.wav and data/words.json (t text, s start, e end, p phonemes, l line)."""
import subprocess, json, re, numpy as np, soundfile as sf
from pocketsphinx import Decoder, get_model_path
SR = 48000
# (text, pause after the clip in seconds)
T = [
 ('In nineteen thirty-two, the Australian army went to war... against birds. The soldiers had machine guns. The birds had... legs.', .7),
 ("Meet the enemy... the emu. Up to six feet tall. Thirty miles an hour. And twenty thousand of them... had just found the farmers' wheat.", .6),
 ("But many of those farmers were veterans of the First World War. So they didn't ask for scarecrows. They asked for machine guns. The government said yes! And sent... three men. With two guns, and ten thousand bullets.", .7),
 ('Day one. Fifty emus. The guns open fire... and the birds scatter in every direction. Day three. An ambush. A thousand emus walk straight toward the guns. Wait for it... wait for it... Fire! Twelve birds fall. And then... the gun jams.', .7),
 ("So... they put a gun on a truck. But the ride is so rough... the gunner can't fire a single shot. And the truck? It can't even catch the emus.", .75),
 ('Meanwhile, the birds get organized. Each group has a lookout. One tall emu stands guard, while the others eat.', .75),
 ('After six days, and twenty-five hundred bullets, the major reports some good news. No casualties... among his own men. In parliament, someone asks if there will be a medal. The answer? "The emus have won every round so far."', .8),
 ("The army tries again, for almost a month. The major's final count? Nine hundred and eighty-six birds... out of twenty thousand. Later, the farmers ask for the army again. Three times! The answer is always no. They get a fence instead.", .8),
 ("And today, look at Australia's coat of arms. Who is standing right there? The emu. Undefeated.", 0)]
FILES = ['1', '2', '3', '4', '5a', '5b', '6', '7', '8']; OPEN = {'5a': 1.45, '5b': 1.6}   # OPEN: lengthen only the silences of a clip
HEAD = .2; MAXGAP = .5   # longest pause kept inside a clip
ADD = {'emu': 'IY M Y UW', 'emus': 'IY M Y UW Z', "farmers'": 'F AA R M ER Z', 'casualties': 'K AE ZH AH W AH L T IY Z', "major's": 'M EY JH ER Z', "australia's": 'AO S T R EY L Y AH Z', 'undefeated': 'AH N D IH F IY T IH D', 'scarecrows': 'S K EH R K R OW Z', 'lookout': 'L UH K AW T', 'jams': 'JH AE M Z'}

def rms(x, h=480): return np.array([np.sqrt((x[i:i + h] ** 2).mean() + 1e-12) for i in range(0, len(x) - h, h)])

def clip(k):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'data/voice/{FILES[k]}.flac', '-af', 'highpass=f=65', '-ar', str(SR), '-ac', '1', f'out/t{k}.wav'], check=True)
    x, _ = sf.read(f'out/t{k}.wav'); e = rms(x); on = e > max(np.percentile(e, 95) * .03, 1e-4); i = np.where(on)[0]
    a, b = max(0, i[0] - 6), min(len(on), i[-1] + 14); keep = []; j = a; m = int(MAXGAP * 100)
    while j < b:
        if on[j]: keep.append(j); j += 1; continue
        q = j
        while q < b and not on[q]: q += 1
        n = q - j; z = list(range(j, q)) if n <= m else list(range(j, j + m // 2)) + list(range(q - m // 2, q)); o = OPEN.get(FILES[k], 1)
        if o > 1 and n > 12: h = len(z) // 2; c = z[max(0, h - 6):h + 6]; z = z[:h] + (c * 40)[:int(len(z) * (o - 1)) + 18] + z[h:]
        keep += z; j = q
    keep = np.array(keep); y = np.zeros(0)
    for s in np.split(keep, np.where(np.diff(keep) != 1)[0] + 1):
        c = x[s[0] * 480:(s[-1] + 1) * 480].copy(); f = 480; c[:f] *= np.linspace(0, 1, f); c[-f:] *= np.linspace(1, 0, f); y = np.concatenate([y, c])
    return y

def align(y, txt):
    disp = txt.split(); spoken = [re.sub(r"[^a-z' -]", '', w.lower().replace('é', 'e')).replace('-', ' ').split() for w in disp]; flat = [p for s in spoken for p in s]
    z = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], input=y.tobytes(), capture_output=True, check=True).stdout
    d = Decoder(hmm=get_model_path('en-us/en-us'), dict=get_model_path('en-us/cmudict-en-us.dict'), lm=None, loglevel='FATAL')
    for w, p in ADD.items():
        if d.lookup_word(w) is None: d.add_word(w, p, True)
    for w in flat:
        if d.lookup_word(w) is None: print('OOV', w)
    d.set_align_text(' '.join(flat)); d.start_utt(); d.process_raw(z, full_utt=True); d.end_utt(); d.set_alignment(); d.start_utt(); d.process_raw(z, full_utt=True); d.end_utt()
    al = []
    for w in d.get_alignment():
        ph = [(q.name, q.start / 100, (q.start + q.duration) / 100) for q in w]
        if w.name[0] not in '<[': al.append((w.start / 100, (w.start + w.duration) / 100, ph))
    assert len(al) == len(flat), (len(al), len(flat)); res = []; p = 0
    for w, s in zip(disp, spoken): g = al[p:p + len(s)]; p += len(s); res.append((w.replace('"', ''), g[0][0], g[-1][1], [q for x in g for q in x[2]]))
    return res

if __name__ == '__main__':
    out = [np.zeros(int(HEAD * SR))]; words = []
    for k, (txt, gap) in enumerate(T):
        y = clip(k); y *= .1 / np.sqrt((y[np.abs(y) > .01] ** 2).mean()); off = sum(map(len, out)) / SR; al = align(y, txt)
        words += [dict(t=w, s=round(off + a, 3), e=round(off + b, 3), p=[(n, round(off + s, 3), round(off + q, 3)) for n, s, q in ph], l=k) for w, a, b, ph in al]
        d = len(y) / SR; print(f'{k + 1}: {d:.2f}s {len(al)} words {len(al) / d * 60:.0f} wpm'); out += [y, np.zeros(int(gap * .9 * SR))]
    v = np.concatenate(out); sf.write('out/voice.wav', v, SR); json.dump(words, open('data/words.json', 'w'))
    print('total %.2f s, %d words, %.0f wpm' % (len(v) / SR, len(words), len(words) / len(v) * SR * 60))
    print(' '.join(f"{i}:{x['t']}@{x['s']:.2f}" for i, x in enumerate(words)))
