"""Cinematic score + sparse, word-locked SFX + ambience + narration -> out/mix.wav (48 kHz stereo, -14 LUFS)."""
import json, os, re, subprocess, sys, numpy as np
from functools import lru_cache
from scipy import ndimage
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.dirname(H)
sys.path.insert(0, os.path.join(P, '..', 'skills', 'ricks-clips-animation', 'assets', 'starter', 'scripts'))
from dsp import *
from instruments import *
import sfx_gen as F
W = json.load(open(P + '/data/words.json'))
# same clock as src/clock.js: w() = story beat number, n() = narration word number
_m = re.search(r'const OLD = \[(.*?)\];', open(P + '/src/clock.js').read(), re.S).group(1); OLD = []
for tok in re.findall(r'\.\.\.R\((\d+), (\d+), (\d+)\)|(\d+)', _m): OLD += [int(tok[3])] if tok[3] else list(range(int(tok[2]), int(tok[2]) + int(tok[1]) - int(tok[0]) + 1))
assert len(OLD) == 202
w = lambda i: W[OLD[i]]['s']; n_ = lambda i: W[i]['s']; e_ = lambda i: W[i]['e']
DUR = round((W[-1]['e'] + 1.7) * 40) / 40; N = ns(DUR); r = rng(1944)
mus, sfx, amb = (np.zeros((2, N)) for _ in range(3))
def M(x, t, g=1., p=0.):
    if t < DUR: place(mus, pan(x, p) if np.ndim(x) == 1 else x, max(0, t), gain=g)
def S(x, t, g=1., p=0.):
    x = np.asarray(x[0] if isinstance(x, tuple) else x, float); x = x / (np.abs(x).max() + 1e-9); place(sfx, pan(x, p) if x.ndim == 1 else x, max(0, t), gain=g)
def A(x, t, lufs): place(amb, st(norm_to(st(x), lufs + 5)), t)
# ------------------------------------------------ SFX voices
def boing(f=150, d=.75, dep=.5, rate=11):
    t = tt(d); return np.sin(phase(f * (1 + dep * np.exp(-t * 3) * np.sin(TAU * rate * t)) * (1 + .7 * t))) * np.exp(-t * 4.2) + .3 * np.sin(phase(2.7 * f * (1 + dep * np.exp(-t * 3) * np.sin(TAU * rate * t)))) * np.exp(-t * 7)
def squeak(f0, f1, d):
    t = tt(d); f = np.linspace(f0, f1, len(t)) * (1 + .02 * np.sin(TAU * 38 * t)); return (np.sin(phase(f)) + .4 * np.sin(phase(2 * f)) + .2 * np.sin(phase(3 * f))) * np.sin(np.pi * t / d) ** .6
def pfff(d, wob=0):
    t = tt(d); n = bp(r.standard_normal(len(t)), 1200, 7000); f = 260 * (1 - .45 * t / d) * (1 + .1 * np.sin(TAU * 27 * t)); rasp = np.sign(np.sin(phase(f))) * .35; return (n * .8 + lp(rasp, 1500) * wob) * (1 - np.exp(-t * 60)) * (1 - t / d) ** .5
def pop(f=420, d=.12): t = tt(d); return np.sin(phase(f * (1 + 1.6 * np.exp(-t * 60)))) * np.exp(-t * 38)
def boom(f=52, d=1.5): t = tt(d); return np.sin(phase(f * (1 + 2.2 * np.exp(-t * 22)))) * np.exp(-t * 3.4) + .55 * lp(r.standard_normal(len(t)), 420) * np.exp(-t * 5) * 2 + .25 * hp(r.standard_normal(len(t)), 900) * np.exp(-t * 26)
def engine(d, f0=31, f1=36, clank=.5):
    n = ns(d); t = np.arange(n) / SR; f = np.linspace(f0, f1, n) * (1 + .03 * smooth_noise(n, r, 5)); ph = phase(f); x = sum(np.sin(k * ph + k) / k ** .7 for k in range(1, 15)); x = np.tanh(x * .9) + .5 * lp(r.standard_normal(n), 500) * (1 + np.sin(ph)); y = lp(x, 900)
    if clank:
        for q in np.arange(0, d - .1, .085): i = ns(q); c = F.clink(r, r.uniform(900, 1900), .08); y[i:i + len(c)] += c[:n - i] * clank * r.uniform(.4, 1)
    return y
def chug(d, rate=16):
    n = ns(d); y = np.zeros(n)
    for q in np.arange(0, d - .06, 1 / rate): i = ns(q); t = tt(.055); y[i:i + len(t)] += (np.sin(TAU * 95 * t) + .6 * lp(r.standard_normal(len(t)), 1800)) * np.exp(-t * 60)
    return y
def hiss(d, up=True): n = ns(d); return bp(r.standard_normal(n), 1800, 6500) * np.linspace(.4, 1, n) ** (1 if up else -.3)
def bell(f=1900): t = tt(.7); return (np.sin(TAU * f * t) + .5 * np.sin(TAU * f * 2.76 * t)) * np.exp(-t * 7)
def spray(): return bp(r.standard_normal(ns(.4)), 3000, 9000) * np.exp(-tt(.4) * 8)
def chalk(): n = ns(.1); return bp(r.standard_normal(n), 1800, 5200) * np.hanning(n)
def stamp(): t = tt(.35); return np.sin(phase(80 * (1 + 2 * np.exp(-t * 60)))) * np.exp(-t * 13) + .8 * lp(r.standard_normal(len(t)), 2600) * np.exp(-t * 60)
def fly(d): n = ns(d); t = np.arange(n) / SR; return lp(np.tanh(3 * np.sin(phase(np.linspace(118, 92, n)))) + .4 * np.sin(phase(np.linspace(236, 184, n))), 800) * np.sin(np.pi * t / d) ** 1.3
def whistledown(d): t = tt(d); return np.sin(phase(np.linspace(1900, 620, len(t)))) * (t / d) ** .7
wh = lambda d=.35, hi=2400: F.whoosh(d, r, peak=d * .45, f_lo=300, f_hi=hi)

def soft(x, f): return lp(x, f)
def shell(d=3.2): t = tt(d); return lp(np.sin(phase(38 * (1 + 1.2 * np.exp(-t * 14)))) * np.exp(-t * 2.2) + 2.2 * lp(r.standard_normal(len(t)), 160) * np.exp(-t * 1.6) * (1 - np.exp(-t * 18)), 260)
def morse(txt, f=640, u=.062):
    C = dict(A='.-', D='-..', E='.', G='--.', H='....', I='..', M='--', N='-.', O='---', R='.-.', S='...', T='-', U='..-'); out = []
    for c in txt:
        for q in C.get(c, ''): d = u * (3 if q == '-' else 1); t = tt(d); out += [np.sin(TAU * f * t) * np.minimum(1, np.minimum(t, d - t) / .004), np.zeros(ns(u))]
        out.append(np.zeros(ns(u * 2)))
    y = np.concatenate(out); return bp(y + .03 * r.standard_normal(len(y)), 350, 2600)
def riser(d): c = cymbal(.8, r, d + .4); c = c if c.ndim == 1 else c.mean(0); return fades(c[:ns(d)][::-1] * np.linspace(0, 1, ns(d)) ** 1.6, .05, .02)
# ------------------------------------------------ SFX: few, soft, each tied to a word
S(F.creak(1.0, r, 70, 150), .05, .13); S(boom(46, 1.4), .02, .34); S(F.oof(r, 'ugh', 105), .12, .13, -.2)
for i in range(13): S(F.stroll_step(r), .8 + i * .46, .10, (-1) ** i * .3)
S(boom(52, 1.1), w(8), .26); S(F.creak(.8, r, 60, 110), n_(14), .10)
S(bell(2100), w(14) + .1, .06, .25); S(bell(2350), w(14) + .22, .05, .3); S(F.creak(.45, r, 260, 120), w(18) + .1, .10, .1); S(F.stroll_step(r), w(18) + .55, .14, .2)
S(F.whoosh(.4, r, .18), w(20) - .2, .10)
S(boing(120, .6, .35), w(33) + .1, .14, .2); S(pop(600), w(31), .07)
S(riser(1.6), w(38) - 1.62, .16); S(pfff(1.1, 1), w(38), .26, .1); S(F.whoosh(.45, r, .2), w(39) - .22, .12)
S(boom(44, 2.0), w(41), .40); S(cymbal(.7, r, 2.2), w(41), .13)
for k in (45, 46, 48): S(F.whoosh(.25, r, .12), w(k) - .16, .07); S(pop(420), w(k), .07)
S(F.whoosh(.4, r, .18), w(50) - .2, .10); S(stamp(), w(51) + .02, .16); S(F.creak(.4, r, 90, 140), w(53), .05); S(stamp(), w(55), .30); S(pfff(.6, .6), w(56) + .15, .13)
S(F.creak(.6, r, 120, 80), w(57), .08); S(bell(1500), w(60), .08, .3)
d = w(66) - w(62); S(chug(d), w(62), .11, .3); S(hiss(d), w(62), .04); S(riser(1.1), w(67) - 1.12, .14); S(boom(44, 2.0), w(67), .62); S(pfff(.5, .3), w(67) + .05, .10)
for i in range(8): S(boom(70 + 6 * i, .35), w(68) + .04 + i * .1, .10, (-1) ** i * .5)
S(fly(2.6), w(71) - .1, .13, -.2); S(pop(300), w(74), .07); S(engine(2.7, 30, 38, .25), w(76) - .1, .22); S(F.creak(.5, r, 200, 300), w(79), .03)
S(F.vox(np.full(ns(.38), 120.) * np.linspace(1, 1.35, ns(.38)), F.vowel_track(ns(.38), [(0, 'u'), (.38, 'u')]), np.hanning(ns(.38)), r), w(84) + .55, .16, -.2)
S(F.rattle(1.8, r, 18, heavy=True), w(87), .06, .3); S(F.creak(2.2, r, 50, 90), w(89), .06); S(stamp(), w(91) + .5, .16)
S(F.clink(r, 1500, .12), w(93), .10); S(hp(r.standard_normal(ns(.5)), 3500) * np.hanning(ns(.5)), w(93), .02)
d = n_(121) - w(94); eg = engine(d, 30, 42, .55); eg *= np.interp(np.arange(len(eg)) / SR, [0, .3, w(96) - w(94), w(96) - w(94) + .3, w(99) - w(94), d], [0, .25, .4, 1, .7, .12]); S(eg, w(94), .34); S(boom(42, 1.6), w(96), .34)
S(F.whoosh(.5, r, .25), w(102) - .3, .10); S(lp(engine(3.0, 28, 36, .3), 260), w(102), .22)
for i in range(4): S(F.whoa(r, r.uniform(130, 210), r.uniform(.3, .5)), w(103) + .1 + i * .55, .045, r.uniform(-.8, .8))
S(morse('THIS IS TASK'), n_(127) - .25, .055, -.35)
S(F.clink(r, 2600, .25), w(112) + .1, .09); S(F.clink(r, 3100, .25), w(112) + .3, .07)
for i in range(18): S(chalk(), w(116) + .2 + i * .15, .022, -.3)
S(boom(40, 2.4), w(123), .36); S(fly(3.6), w(124), .12, .3)
for i in range(15): S(F.stroll_step(r), w(129) + i * .2, .06, (-1) ** i * .3)
for i in range(12): S(boom(66, .3), w(138) + i * .07, .07, r.uniform(-.7, .7))
S(F.whoosh(.4, r, .18), w(142) - .2, .09); S(shell(2.4), w(147) + .1, .40, .3)
hit = w(150) - .02; S(whistledown(.8), hit - .85, .09, -.2); S(boing(75, 1.1, .6, 9), hit, .34); S(boom(60, .7), hit, .20); S(pfff(1.0, .8), hit + .35, .11)
A(F.water_bed(w(160) - w(151) + .4, r), w(151) - .2, -40); S(engine(w(159) - w(151), 48, 52, 0), w(151), .06)
for i in range(21): S(chalk(), w(163) + .1 + (w(167) - w(163) - .1) * (.12 + .76 * i / 21), .07, .3)
for i in range(8): S(F.hurrah(r, r.uniform(120, 220), r.uniform(.9, 1.1)), w(168) + .1 + r.uniform(0, 1.2), .035, r.uniform(-.8, .8))
S(F.whoosh(.4, r, .18), w(175) - .2, .09); S(stamp(), w(180) + .03, .42); S(boom(40, 1.6), w(180) + .03, .22)
for i in range(18): S(F.clink(r, 2500, .03), w(187) + .1 + i * (w(189) - w(187)) / 18, .035)
S(bell(1300), w(189) + .4, .08); S(F.whoosh(.4, r, .18), w(200) - .2, .10); S(boom(44, 2.0), w(200) + .05, .30)
# ------------------------------------------------ ambience: wind and birds, distant guns, crickets, room tone
night0, night1 = w(81), w(107)
A(F.breeze(night0 + .3, r), 0, -46); A(F.bird_chirps(w(50), r, .3), .3, -50); A(F.breeze(night1 - night0, r, bright=500), night0, -47); A(F.crickets(night1 - night0, r), night0, -47)
A(F.babble(w(123) - w(107), r, 130, 1.0), w(107), -43); A(F.babble(w(123) - w(107), r, 190, 1.05), w(107), -46); A(F.breeze(w(183) - w(123), r), w(123), -45); A(F.breeze(DUR - w(200), r), w(200), -46)
for t, g in [(5.9, .10), (14.4, .12), (26.6, .08), (33.0, .11), (45.4, .10), (w(84) + .8, .12), (60.0, .14), (w(123) + 1.3, .2), (w(126) + 1.0, .16), (77.4, .15), (79.4, .2), (w(153), .15), (w(157), .13)]: S(shell(), t, g, r.uniform(-.7, .7))
# ------------------------------------------------ score
BPM = 92.; B = 60 / BPM
@lru_cache(None)
def spic(m, d=.17, v=.5, warm=1500): return pad([m2f(m)], d, v, rng(m), .018, .10, warm, 9)
@lru_cache(None)
def bed(ch, d, v=.5, warm=800, att=.7): return pad([m2f(q) for q in ch], d, v, rng(sum(ch)), att, 1.1, warm, 8)
Cm, Ab, Eb, Bb, Fm, G = (48, 51, 55), (44, 48, 51), (51, 55, 58), (46, 50, 53), (53, 56, 60), (43, 47, 50); C_, F_, G_, Am = (48, 52, 55), (53, 57, 60), (43, 47, 50), (45, 48, 52)
def drone(a, b, root=36, g=.20, rise=False):
    x = pad([m2f(root), m2f(root + 7), m2f(root + 12)], b - a - .5, .5, r, 1.0, .5, 420, 6); x = x * (np.linspace(.4, 1.25, x.shape[1]) if rise else 1); M(x, a, g * 2.2)
def tick(a, b, m=60, g=.09):
    k = 0
    while a + k * B / 2 < b - .05: M(pluck(m2f(m + (0, 0, 3, 0, 0, 0, 7, 0)[k % 8]), .4 if k % 4 else .6, r, .35, .25), a + k * B / 2, g * 1.6, .25); k += 1
def pulse(a, b, root=36, g=.18, every=2):
    k = 0
    while a + k * B * every < b - .1: M(timpani(m2f(root), .4, r, 1.6), a + k * B * every, g); k += 1
def ost(a, b, prog, g=.10, bars=4, sn=0., tim=0., pd=.12, cresc=0.):
    k = 0; s8 = B / 2
    while a + k * s8 < b - .06:
        t = a + k * s8; ch = prog[(k // (bars * 2)) % len(prog)]; pat = (ch[0], ch[2], ch[1] + 12, ch[2], ch[0] + 12, ch[2], ch[1] + 12, ch[2]); cr = 1 + cresc * (t - a) / (b - a)
        M(spic(pat[k % 8] + 12), t, g * (1.25 if k % 4 == 0 else .85) * cr, -.25 + .5 * (k % 2)); M(spic(ch[0] - 12 + (0 if k % 4 else 0), .2, .5, 700), t, g * .9 * cr) if k % 2 == 0 else None
        if k % (bars * 2) == 0:
            L = min(bars * B, b - t); M(bed((ch[0] - 12,) + ch + (ch[0] + 12,), round(L, 2)), t, pd * cr * 2)
            if tim: M(timpani(m2f(ch[0] - 12), .6, r, 1.8), t, tim)
        if sn: M(snare((.4, .12, .16, .12, .32, .12, .2, .26)[k % 8], r, .22), t, sn * cr, .12)
        k += 1
def theme(t0, notes, g=.13, tr=0, kind='soft', up=0):
    for a, l, m in notes:
        if t0 + a * B < DUR - .4: M(brass(m2f(m + tr), l * B * .95, .62, r, kind), t0 + a * B, g, -.2); up and M(bed((m + tr + 12,), round(l * B, 2), .5, 1600, .12), t0 + a * B, g * up, .25)
MIN = [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 63), (4, 2, 62), (6, 1, 60), (7, 1, 58), (8, 3, 60)]
MAJ = [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 64), (4, 2, 65), (6, 1, 64), (7, 1, 62), (8, 3, 60)]
# 1 mystery: what are we looking at?
drone(0, w(28), 36, .20); tick(.1, w(26), 60, .075); pulse(.05, w(20), 36, .16)
for k, m in enumerate((55, 58, 60)): M(pluck(m2f(m), .5, r, .8, .3), w(27) + .75 + k * .16, .16, .2)
drone(w(28) - .2, w(38), 37, .22, True); tick(w(29), w(37), 61, .08)
# 2 the reveal
M(timpani(m2f(36), .9, r, 2.4), w(41), .42); ost(w(39) + .02, w(50) - .3, [Cm, Ab], .10, 4, .05, .22, .13); theme(w(41), MIN, .15, 0, 'soft', .8)
# 3 the mission
drone(w(50) - .1, w(56), 36, .24, True); tick(w(50), w(55), 60, .07); M(timpani(m2f(31), .6, r, 2.), w(55), .28)
# 4 how to build a tank
ost(w(57), w(67) - .5, [C_, F_], .075, 4, 0, 0, .08, .5)
M(timpani(m2f(36), .9, r, 2.2), w(67), .36); ost(w(68), w(81) - .3, [C_, G_, Am, F_], .10, 2, .06, .16, .12); theme(w(68), MAJ, .14, 0, 'soft', .8)
# 5 night: sound as a weapon
drone(w(81) - .2, w(96), 36, .24); tick(w(81), w(96), 60, .065); pulse(w(85), w(96), 36, .15)
for k, (t, m) in enumerate([(w(88), 63), (w(92), 62), (w(94), 60)]): M(bed((m, m + 12), 2.2, .5, 1100, .5), t, .10)
ost(w(96), n_(127) - .55, [Cm, Fm], .10, 4, .045, .2, .12, .6)
# 6 radio, cafe
drone(n_(127) - .1, w(107), 36, .18); tick(n_(127), w(107) - .2, 67, .06)
k = 0
while w(107) + k * B / 2 < w(121):  # brushed cafe jazz, far back
    e8 = k % 8; sw = B / 2 * (.28 if e8 % 2 else 0); t = w(107) + k * B / 2 + sw; ch = ((48, 52, 58), (53, 57, 63))[(k // 8) % 2]
    M(pluck(m2f(ch[0] - 12 + (0, 0, 4, 0, 7, 0, 9, 0)[e8]), .6, r, .5, .35), t, .24) if e8 % 2 == 0 else M(brush(.3, r, .14), t, .10, .3)
    if e8 in (2, 5): [M(vibes(m2f(q + 12), .4, r, .7), t, .06, p) for q, p in zip(ch, (-.4, 0, .4))]
    k += 1
# 7 the Rhine
M(timpani(m2f(36), .8, r, 2.6), w(123), .34); drone(w(123) - .3, w(129), 36, .26); [M(bed((60, 63, 67), 2.4, .5, 1300, .8), w(123) + .3, .13), M(brass(m2f(48), 2.2, .5, r, 'soft'), w(126), .14, -.2), M(brass(m2f(55), 2.2, .5, r, 'soft'), w(126) + .05, .12, .2)]
ost(w(129), w(148) - .35, [Cm, Ab, Eb, Bb], .105, 2, .06, .2, .13, .5); theme(w(131), MIN, .13, 0, 'soft', .9)
# (silence for the shell) ... the real army
ost(w(151), w(160) - .15, [Ab, Eb, Bb, Cm], .07, 2, 0, .16, .17); theme(w(154), [(0, 1.5, 63), (1.5, .5, 65), (2, 2, 67), (4, 1, 65), (5, 2.4, 63)], .13, 0, 'soft', .9)
# 8 the record
M(timpani(m2f(36), .8, r, 2.2), w(160), .3); ost(w(160), w(175) - .3, [C_, G_, Am, F_], .11, 2, .06, .18, .15, .3); theme(w(160) + B, MAJ, .16, 0, 'soft', 1.)
# 9 the secret, home
drone(w(175) - .1, w(183) - .2, 36, .24); pulse(w(175), w(182), 36, .15)
k = 0
while w(183) + k * B / 2 < w(199):
    ch = (C_, Am, F_, G_)[(k // 8) % 4]; M(musicbox(m2f(ch[(0, 1, 2, 1, 0, 2, 1, 2)[k % 8]] + 24), .45, r, 1.4), w(183) + k * B / 2, .10, (-1) ** k * .25)
    if k % 8 == 0: M(bed(ch, round(4 * B, 2), .5, 700, .5), w(183) + k * B / 2, .20)
    k += 1
S(riser(1.0), w(200) - 1.02, .08)
# 10 payoff
M(timpani(m2f(36), .9, r, 2.6), w(200), .42); M(cymbal(.6, r, 2.4), w(200), .10); M(bed((36, 48, 55, 60, 64, 67), DUR - w(200) - .9, .6, 1300, .06), w(200), .42); [M(brass(m2f(q), DUR - w(200) - .8, .6, r, 'soft'), w(200) + .02, .12, p) for q, p in ((48, 0), (55, -.3), (60, .2), (64, .35))]; [M(musicbox(m2f(q), .5, r, 1.6), w(201) + .5 + i * .14, .12, .2) for i, q in enumerate((72, 76, 79, 84))]
for a, b, q in ((w(85), w(94), 1.35), (w(107), w(121), 1.7), (w(183), w(200), 1.8)): mus *= np.interp(np.arange(N) / SR, [a - .6, a, b - .6, b], [1, q, q, 1])[None]
mus = .80 * mus + .30 * convolve_st(mus, make_ir(2.2, 7, hf=.9))[:, :N]; mus = hp(mus, 32); sfx = .88 * sfx + .16 * convolve_st(sfx, make_ir(1.1, 9, hf=1.1))[:, :N]
# ------------------------------------------------ narration: clean, gentle compression, a touch of room
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', P + '/out/voice.wav', '-af', 'highpass=f=70,equalizer=f=150:t=q:w=1:g=1.5,equalizer=f=380:t=q:w=1.1:g=-1.8,equalizer=f=3600:t=q:w=1:g=1.6,deesser=i=.25,acompressor=threshold=-22dB:ratio=2.2:attack=12:release=160:makeup=2', '-ar', '48000', P + '/out/voice_fx.wav'], check=True)
v0 = st(read_wav(P + '/out/voice_fx.wav')[0]); v = np.zeros((2, N)); q = min(N, v0.shape[1]); v[:, :q] = v0[:, :q]; v += .05 * convolve_st(v, make_ir(.45, 3, hf=1.2))[:, :N]; v *= dbg(-16 - integrated(v))
dk = np.zeros(N)
for q in W: dk[max(0, ns(q['s'] - .10)):ns(q['e'] + .12)] = 1
dk = ndimage.uniform_filter1d(ndimage.maximum_filter1d(dk, ns(.22)), ns(.30))
mus *= dbg(-16 - 9 - integrated(mus)) * dbg(-6.5 * dk + 2)[None]; sfx *= dbg(-16 - 10 - integrated(sfx)) * dbg(-3.5 * dk)[None]; sfx = limiter(sfx, ceil_db=-9)[0]
x = v + mus + sfx + amb; x[:, ns(DUR - .5):] *= np.linspace(1, 0, N - ns(DUR - .5)) ** .7; g = -14 - integrated(x)
for _ in range(6):
    y, _ = limiter(x * dbg(g), ceil_db=-2.6); g += -14 - integrated(y)
write_wav(P + '/out/mix.wav', y, bits=24); [write_wav(P + f'/out/stem_{k}.wav', s, bits=24) for k, s in (('voice', v), ('music', mus), ('sfx', sfx), ('amb', amb))]
on = dk > .9; lv = lambda s: 10 * np.log10((lp(s, 9000)[:, on] ** 2).mean() + 1e-12)
print(f'LUFS {integrated(y):.2f} TP {true_peak(y):.2f} LRA {lra(y):.1f} dur {DUR} | under speech, RMS dB: voice {lv(v):.1f} music {lv(mus):.1f} sfx {lv(sfx):.1f} amb {lv(amb):.1f}')
for a in np.arange(0, DUR, 6):
    i = slice(ns(a), min(N, ns(a + 6))); print(f'{a:5.0f}s ' + ' '.join(f'{k} {10 * np.log10((s[:, i] ** 2).mean() + 1e-12):6.1f}' for k, s in (('v', v), ('m', mus), ('fx', sfx), ('am', amb))))
