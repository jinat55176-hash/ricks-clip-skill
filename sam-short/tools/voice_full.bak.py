"""python tools/voice.py : natural-pace narration. No time-stretching: only trims clip ends, spaces the clips and cleans the tone.
Writes out/voice.wav and data/words.json (t text, s start, e end, p phonemes, l line)."""
import subprocess, json, re, numpy as np, soundfile as sf
from pocketsphinx import Decoder, get_model_path
SR = 48000
# (text, pause after the clip in seconds)
T = [
 ('November, nineteen forty-three. A brand-new American destroyer fires a live torpedo... at the President of the United States! Not the enemy. Their own side. By accident.', .8),
 ('Meet the William D. Porter. The crew called her Willie Dee. Five hundred men, three hundred and seventy-six feet of steel, and the newest weapons in the whole fleet. On paper, the pride of the fleet. In reality... a disaster with a captain.', .7),
 ("It started the night she left port. The Willie Dee backs out of harbour... and her anchor tears the side off a sister ship. Next day, in rough seas, a depth charge falls off her deck... and explodes. The whole convoy thinks it's a U-boat. Radio silence! Nobody may say a word. But the Willie Dee did it. Again.", .8),
 ("A big wave slams into her. It floods a boiler room, and washes one sailor overboard. He was never found. Next morning, President Roosevelt wants a show. From the battleship Iowa, he watches her gunners shoot down balloons. And then, the destroyers practise a torpedo attack. A pretend one. The Willie Dee's target? The President's own ship.", .7),
 ('The rule is simple. For practice, take out the primer, and no torpedo can fire. Fire one. Nothing. Fire two. Nothing. Fire three... Something terrible goes very, very right. A live torpedo is in the water. Straight at the Iowa!', .8),
 ("The Willie Dee tries to warn them by signal lamp... and flashes the wrong message. We're reversing! So at last she breaks radio silence. Torpedo in the water! The Iowa turns hard. Every gun swings round... and points at the Willie Dee. And Roosevelt? He asks his men to wheel him to the railing. He wants to see.", .7),
 ("The torpedo explodes in the Iowa's wake, three thousand yards behind her. Nobody is hurt. But the whole crew of the Willie Dee is placed under arrest. In port, they say, other crews would shout... Don't shoot, we're Republicans! One sailor gets fourteen years of hard labour. Until the President himself steps in. Let him go, he says. It was an accident.", 1.0),
 ('But her bad luck is not finished. Two years later, off Okinawa, a Japanese dive bomber comes straight at her. Her crew dodges it. The plane hits the sea, slides under the hull... and explodes. Three hours later, the Willie Dee sinks. And this time, the unluckiest ship in the Navy loses... not a single man.', .9),
 ('The ship that came closer than any enemy to sinking a President... saved every one of her own crew. Unlucky at sea. Lucky, when it mattered. So the next time something goes wrong on your watch... remember the Willie Dee. Take out the primer.', 0)]
FILES = [str(i) for i in range(1, 10)]; OPEN = {}   # OPEN: lengthen only the silences of a clip
HEAD = .2; MAXGAP = .5   # longest pause kept inside a clip
ADD = {'willie': 'W IH L IY', 'dee': 'D IY', 'porter': 'P AO R T ER', 'destroyer': 'D IH S T R OY ER', 'destroyers': 'D IH S T R OY ER Z', 'torpedo': 'T AO R P IY D OW', 'torpedoes': 'T AO R P IY D OW Z', 'roosevelt': 'R OW Z AH V EH L T', 'iowa': 'AY AH W AH', 'boiler': 'B OY L ER', 'balloons': 'B AH L UW N Z', 'primer': 'P R AY M ER', 'convoy': 'K AA N V OY', 'harbour': 'HH AA R B ER', 'okinawa': 'OW K IH N AA W AH', 'okinawa,': 'OW K IH N AA W AH', "dee's": 'D IY Z', "it's": 'IH T S', "we're": 'W IH R', "don't": 'D OW N T', 'republicans': 'R IH P AH B L IH K AH N Z', 'labour': 'L EY B ER', "dee.": 'D IY', 'forty-three': 'F AO R T IY TH R IY', 'u-boat': 'Y UW B OW T', 'forty': 'F AO R T IY', 'bombardier': 'B AA M B ER D IH R', 'submarine': 'S AH B M ER IY N', 'accident': 'AE K S AH D AH N T', 'unluckiest': 'AH N L AH K IY AH S T', 'okinawa': 'OW K IH N AA W AH'}
ADD = {re.sub(r"[^a-z']", '', k): v for k, v in ADD.items()}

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
    d.set_align_text(' '.join(flat)); d.start_utt(); d.process_raw(z, full_utt=True); d.end_utt()
    al = []; seg = [(re.sub(r'\(\d+\)', '', q.word), q.start_frame / 100, (q.end_frame + 1) / 100) for q in d.seg() if q.word[0] not in '<[']
    try:
        d.set_alignment(); d.start_utt(); d.process_raw(z, full_utt=True); d.end_utt()
        for w in d.get_alignment():
            ph = [(q.name, q.start / 100, (q.start + q.duration) / 100) for q in w]
            if w.name[0] not in '<[': al.append((w.start / 100, (w.start + w.duration) / 100, ph))
    except RuntimeError:   # phone pass can reject a one-syllable shout: keep the word times, spread its phones evenly
        print('  word-level times used'); al = []
        for w, a, b in seg: p = d.lookup_word(w).split(); n = len(p); al.append((a, b, [(q, a + (b - a) * i / n, a + (b - a) * (i + 1) / n) for i, q in enumerate(p)]))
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
