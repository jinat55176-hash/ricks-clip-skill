"""python tools/voice.py : natural-pace narration. No time-stretching: only trims clip ends, spaces the clips and cleans the tone.
Writes out/voice.wav and data/words.json (t text, s start, e end, p phonemes, l line)."""
import subprocess, json, re, numpy as np, soundfile as sf
from pocketsphinx import Decoder, get_model_path
SR = 48000
# (text, pause after the clip in seconds)
T = [
 ('Four American soldiers just picked up a tank. More than thirty tons... with their bare hands!', .55),
 ('Two Frenchmen on bicycles stop... and stare. The guard just shrugs. "The Americans... are very strong."', .75),
 ("But look closer. It's nineteen forty-four... and that tank? It's a balloon! Meet the Ghost Army. Eleven hundred painters, actors, and sound engineers, with one secret mission: make Hitler's army fight an enemy... that isn't there.", .7),
 ("Their rubber Sherman weighs just ninety-three pounds. One air pump, twenty minutes... and boom! Instant tank division. But balloons don't leave tracks. So a bulldozer draws them.", .55),
 ("And balloons don't roar. So they bolt five-hundred-pound speakers onto half-tracks, and play the sound of real tanks, through the night. Up to fifteen miles away... the Germans hear an army coming.", .6),
 ('They fake the radio chatter, too. Then they go to the café, get loud, and "accidentally" let every spy hear... the wrong plan.', .85),
 ('March, nineteen forty-five. The river Rhine. Eleven hundred men pretend to be thirty thousand, with six hundred balloons. And the Germans fall for it! They shell... rubber. Ten miles north, the real army crosses... almost untouched.', .7),
 ('They pulled this off more than twenty times, and saved an estimated fifteen to thirty thousand lives. Then the army told them: never tell anyone. Not even your wife. The files stayed secret... for fifty years.', .8),
 ('So if grandpa ever says he once lifted a tank... believe him.', 0)]
HEAD = .2; MAXGAP = .5   # longest pause kept inside a clip
ADD = {'frenchmen': 'F R EH N CH M IH N', 'rhine': 'R AY N', 'cafe': 'K AH F EY', 'sherman': 'SH ER M AH N', "hitler's": 'HH IH T L ER Z', 'bulldozer': 'B UH L D OW Z ER'}

def rms(x, h=480): return np.array([np.sqrt((x[i:i + h] ** 2).mean() + 1e-12) for i in range(0, len(x) - h, h)])

def clip(k):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f'data/v2/{k + 1}.flac', '-af', 'highpass=f=65', '-ar', str(SR), '-ac', '1', f'out/t{k}.wav'], check=True)
    x, _ = sf.read(f'out/t{k}.wav'); e = rms(x); on = e > max(np.percentile(e, 95) * .03, 1e-4); i = np.where(on)[0]
    a, b = max(0, i[0] - 6), min(len(on), i[-1] + 14); keep = []; j = a; m = int(MAXGAP * 100)
    while j < b:
        if on[j]: keep.append(j); j += 1; continue
        q = j
        while q < b and not on[q]: q += 1
        n = q - j; keep += list(range(j, q)) if n <= m else list(range(j, j + m // 2)) + list(range(q - m // 2, q)); j = q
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
