"""python tools/voice.py : cut the recorded lines down to a 1:20 narration.
No time-stretching: only trims clip ends, spaces the clips and cleans the tone.
Writes out/voice.wav and data/words.json (t text, s start, e end, p phonemes, l line)."""
import subprocess, json, re, numpy as np, soundfile as sf
from pocketsphinx import Decoder, get_model_path
SR = 48000
# (clip name, text, pause after the clip in seconds). Each name maps to a slice of a
# recording in data/voice: PART[name] = (file, start, end); end 99 = to the end of the file.
T = [
 ('h1', 'A brand-new American destroyer fires a live torpedo... at the President! Not the enemy. Their own side. By accident.', 0.55),
 ('m1', 'Meet the William D. Porter. The crew called her Willie Dee.', 0.45),
 ('an', 'The Willie Dee backs out of harbour... and her anchor tears the side off a sister ship.', 0.45),
 ('pr', 'For practice, take out the primer, and no torpedo can fire. Fire one. Nothing. Fire two. Nothing. Fire three... Something terrible goes very, very right. A live torpedo is in the water. Straight at the Iowa!', 0.5),
 ('gu', 'The Iowa turns hard. Every gun swings round... and points at the Willie Dee.', 0.4),
 ('bo', "The torpedo explodes in the Iowa's wake, three thousand yards behind her. Nobody is hurt.", 0.4),
 ('ar', 'But the whole crew of the Willie Dee is placed under arrest.', 0.45),
 ('pa', 'Until the President himself steps in. Let him go, he says. It was an accident.', 0.6),
 ('ok', 'Two years later, off Okinawa, a Japanese dive bomber comes straight at her.', 0.35),
 ('si', 'The plane hits the sea, slides under the hull... and explodes. Three hours later, the Willie Dee sinks.', 0.4),
 ('lo', 'And this time, the unluckiest ship in the Navy loses... not a single man.', 0.65),
 ('ou', 'Remember the Willie Dee. Take out the primer.', 0),
]
PART = {'h1': ('a1', 2.0, 99), 'm1': ('2', 0, 3.95), 'an': ('3', 2.05, 7.05), 'pr': ('5', 1.25, 99),
        'gu': ('6', 11.55, 17.5), 'bo': ('7', 0, 5.65), 'ar': ('7', 5.98, 9.65), 'pa': ('7', 18.0, 99),
        'ok': ('8', 2.4, 7.45), 'si': ('8', 9.3, 17.55), 'lo': ('8', 17.85, 99), 'ou': ('9', 13.65, 99)}
HEAD = .2; MAXGAP = .5   # longest pause kept inside a clip
ADD = {'willie': 'W IH L IY', 'dee': 'D IY', 'porter': 'P AO R T ER', 'destroyer': 'D IH S T R OY ER', 'destroyers': 'D IH S T R OY ER Z', 'torpedo': 'T AO R P IY D OW', 'torpedoes': 'T AO R P IY D OW Z', 'roosevelt': 'R OW Z AH V EH L T', 'iowa': 'AY AH W AH', 'boiler': 'B OY L ER', 'balloons': 'B AH L UW N Z', 'primer': 'P R AY M ER', 'convoy': 'K AA N V OY', 'harbour': 'HH AA R B ER', 'okinawa': 'OW K IH N AA W AH', "dee's": 'D IY Z', "it's": 'IH T S', "we're": 'W IH R', "don't": 'D OW N T', 'republicans': 'R IH P AH B L IH K AH N Z', 'labour': 'L EY B ER', 'forty-three': 'F AO R T IY TH R IY', 'u-boat': 'Y UW B OW T', 'bombardier': 'B AA M B ER D IH R', 'unluckiest': 'AH N L AH K IY AH S T', "iowa's": 'AY AH W AH Z', "president's": 'P R EH Z AH D AH N T S', 'president': 'P R EH Z AH D AH N T', 'navy': 'N EY V IY', 'sinks': 'S IH NG K S', 'herself': 'HH ER S EH L F', 'submarine': 'S AH B M ER IY N', 'accident': 'AE K S AH D AH N T'}
ADD = {re.sub(r"[^a-z']", '', k): v for k, v in ADD.items()}

def rms(x, h=480): return np.array([np.sqrt((x[i:i + h] ** 2).mean() + 1e-12) for i in range(0, len(x) - h, h)])

def clip(k):
    src, t0, t1 = PART[T[k][0]]; f = f'data/voice/{src}.flac'
    j = ['-ss', str(t0)] + (['-t', str(t1 - t0)] if t1 < 90 else [])
    subprocess.run(['ffmpeg', '-v', 'error', '-y'] + j + ['-i', f, '-af', 'highpass=f=65', '-ar', str(SR), '-ac', '1', f'out/t{k}.wav'], check=True)
    x, _ = sf.read(f'out/t{k}.wav'); x = np.nan_to_num(x); assert len(x) > SR // 4, (T[k][0], len(x)); e = rms(x); on = e > max(np.percentile(e, 95) * .03, 1e-4); i = np.where(on)[0]
    a, b = max(0, i[0] - 6), min(len(on), i[-1] + 14); keep = []; j = a; m = int(MAXGAP * 100)
    while j < b:
        if on[j]: keep.append(j); j += 1; continue
        q = j
        while q < b and not on[q]: q += 1
        g = q - j; z = list(range(j, q)) if g <= m else list(range(j, j + m // 2)) + list(range(q - m // 2, q))
        keep += z; j = q
    keep = np.array(keep); y = np.zeros(0)
    for s in np.split(keep, np.where(np.diff(keep) != 1)[0] + 1):
        c = x[s[0] * 480:(s[-1] + 1) * 480].copy(); f = 480; c[:f] *= np.linspace(0, 1, f); c[-f:] *= np.linspace(1, 0, f); y = np.concatenate([y, c])
    return y

def align(y, txt):
    disp = txt.split(); spoken = [re.sub(r"[^a-z' -]", '', w.lower().replace('é', 'e')).replace('-', ' ').split() for w in disp]; flat = [p for s in spoken for p in s]
    z = subprocess.run(['ffmpeg', '-v', 'error', '-f', 'f64le', '-ar', str(SR), '-ac', '1', '-i', '-', '-ar', '16000', '-ac', '1', '-f', 's16le', '-'], input=np.ascontiguousarray(y, dtype=np.float64).tobytes(), capture_output=True, check=True).stdout
    d = Decoder(hmm=get_model_path('en-us/en-us'), dict=get_model_path('en-us/cmudict-en-us.dict'), lm=None, loglevel='FATAL')
    for w, p in ADD.items():
        if d.lookup_word(w) is None: d.add_word(w, p, True)
    for w in flat:
        if d.lookup_word(w) is None: print('OOV', w)
    d.set_align_text(' '.join(flat)); d.start_utt(); d.process_raw(z, full_utt=True); d.end_utt()
    al = []; seg = [(re.sub(r'\(\d+\)', '', q.word), q.start_frame / 100, (q.end_frame + 1) / 100) for q in (d.seg() or []) if q.word[0] not in '<[']
    try:
        d.set_alignment(); d.start_utt(); d.process_raw(z, full_utt=True); d.end_utt()
        for w in d.get_alignment():
            ph = [(q.name, q.start / 100, (q.start + q.duration) / 100) for q in w]
            if w.name[0] not in '<[': al.append((w.start / 100, (w.start + w.duration) / 100, ph))
    except RuntimeError:   # phone pass can reject a one-syllable shout: keep the word times, spread its phones evenly
        print('  word-level times used'); al = []; dur = len(y) / SR
        if len(seg) != len(flat) or not seg or max(s[2] for s in seg) > dur + .4 or min(s[1] for s in seg) < -.1:
            seg = [(w, dur * i / len(flat), dur * (i + 1) / len(flat)) for i, w in enumerate(flat)]
        for w, a, b in seg:
            p = d.lookup_word(w).split(); n = len(p); al.append((a, b, [(q, a + (b - a) * i / n, a + (b - a) * (i + 1) / n) for i, q in enumerate(p)]))
    if len(al) != len(flat):
        print('  phone count %d/%d mismatch - word-level fallback' % (len(al), len(flat))); al = []; dur = len(y) / SR
        if len(seg) != len(flat) or not seg or max(s[2] for s in seg) > dur + .4 or min(s[1] for s in seg) < -.1:
            seg = [(w, dur * i / len(flat), dur * (i + 1) / len(flat)) for i, w in enumerate(flat)]
        for w, a, b in seg:
            pr = d.lookup_word(w).split(); n = len(pr); al.append((a, b, [(q, a + (b - a) * i / n, a + (b - a) * (i + 1) / n) for i, q in enumerate(pr)]))
    res = []; p = 0
    for w, s in zip(disp, spoken): g = al[p:p + len(s)]; p += len(s); res.append((w.replace('"', ''), g[0][0], g[-1][1], [q for x in g for q in x[2]]))
    return res

if __name__ == '__main__':
    out = [np.zeros(int(HEAD * SR))]; words = []
    for k, (_, txt, gap) in enumerate(T):
        y = clip(k); y *= .1 / np.sqrt((y[np.abs(y) > .01] ** 2).mean()); off = sum(map(len, out)) / SR; al = align(y, txt)
        words += [dict(t=w, s=round(off + a, 3), e=round(off + b, 3), p=[(n, round(off + s, 3), round(off + q, 3)) for n, s, q in ph], l=k) for w, a, b, ph in al]
        d = len(y) / SR; print(f'{k + 1:2d} {T[k][0]}: {d:.2f}s {len(al)} words {len(al) / d * 60:.0f} wpm'); out += [y, np.zeros(int(gap * .9 * SR))]
    v = np.concatenate(out); sf.write('out/voice.wav', v, SR); json.dump(words, open('data/words.json', 'w'))
    print('total %.2f s, %d words, %.0f wpm' % (len(v) / SR, len(words), len(words) / len(v) * SR * 60))
