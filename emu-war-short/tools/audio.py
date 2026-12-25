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
assert len(W) == 270
w = lambda i: W[i]['s']; e_ = lambda i: W[i]['e']
DUR = round((W[-1]['e'] + 2.6) * 40) / 40; N = ns(DUR); r = rng(1932)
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

def shell(d=3.2): t = tt(d); return lp(np.sin(phase(38 * (1 + 1.2 * np.exp(-t * 14)))) * np.exp(-t * 2.2) + 2.2 * lp(r.standard_normal(len(t)), 160) * np.exp(-t * 1.6) * (1 - np.exp(-t * 18)), 260)
def gun(d, rate=10.):  # Lewis gun heard from a distance: dry thuds with a short tail, kept soft
    n = ns(d + .5); y = np.zeros(n); t = tt(.16); k = 0
    while k / rate < d:
        c = np.sin(phase(92 * (1 + 1.8 * np.exp(-t * 70)))) * np.exp(-t * 30) + .75 * bp(r.standard_normal(len(t)), 300, 3200) * np.exp(-t * 42); i = ns(k / rate + r.uniform(-.004, .004)) if k else 0; y[i:i + len(t)] += c * r.uniform(.85, 1.05); k += 1
    tail = lp(r.standard_normal(n), 700) * np.minimum(1, np.arange(n) / ns(.15)) * np.exp(-np.maximum(0, np.arange(n) / SR - d) * 7) * .10; return y + tail
def emu(n=3, f=62, gap=.21):  # the hollow drumming call of a female emu
    y = np.zeros(ns(n * gap + .5))
    for k in range(n): t = tt(.42); c = (np.sin(phase(f * (1 + .35 * np.exp(-t * 26)))) + .35 * np.sin(phase(2.02 * f * (1 + .2 * np.exp(-t * 26))))) * np.exp(-t * 10) * (1 - np.exp(-t * 220)); i = ns(k * gap); y[i:i + len(t)] += c * (1 - .1 * k)
    return y
def grunt(f=95, d=.22): t = tt(d); return lp(np.tanh(2.4 * np.sin(phase(f * (1 - .25 * t / d) * (1 + .05 * np.sin(TAU * 31 * t))))), 700) * np.sin(np.pi * t / d) ** .7
def gallop(d, birds=6, rate=5.4, lo=95):  # many two-toed feet on dry ground
    n = ns(d); y = np.zeros(n)
    for b in range(birds):
        q = r.uniform(0, .18); rt = rate * r.uniform(.9, 1.12)
        while q < d - .09: t = tt(.08); y[ns(q):ns(q) + len(t)] += (np.sin(phase(lo * r.uniform(.85, 1.2) * (1 + np.exp(-t * 80)))) + .7 * lp(r.standard_normal(len(t)), 900)) * np.exp(-t * 52) * r.uniform(.5, 1); q += 1 / rt * r.uniform(.94, 1.06)
    return y
def click(): return F.clink(r, 1700, .06)[:ns(.06)] + .6 * F.clink(r, 640, .06)[:ns(.06)]
def rustle(d): n = ns(d); return bp(r.standard_normal(n), 2200, 8000) * np.maximum(0, smooth_noise(n, r, 9)) * np.hanning(n) ** .4
def env(x, pts): n = len(x); return x * np.interp(np.arange(n) / SR, *zip(*pts))
def riser(d): c = cymbal(.8, r, d + .4); c = c if c.ndim == 1 else c.mean(0); return fades(c[:ns(d)][::-1] * np.linspace(0, 1, ns(d)) ** 1.6, .05, .02)
# ------------------------------------------------ SFX: few, soft, each tied to a word
S(boom(46, 1.5), .02, .30); S(F.flag_flutter(2.2, r), .3, .03, .4); S(F.rattle(.5, r, 14, heavy=True), w(6), .06, -.3)
S(riser(.9), w(10) - .95, .10); S(boing(130, .6, .35), w(10) - .05, .13); S(grunt(105), w(10) + .52, .10)
S(click(), w(12) + .05, .10, -.3); S(F.rattle(.4, r, 16, heavy=True), w(14), .07, -.3); S(boom(50, 1.0), w(15), .20)
S(emu(2, 70), w(17) + .3, .10); S(pop(420), w(19), .08)
for i in range(4): S(F.stroll_step(r), w(19) + .05 + i * .18, .10, (-1) ** i * .3)
S(F.whoosh(.5, r, .2), w(19) + .5, .12, .5); S(env(gallop(.8, 1, 6), [(0, 1), (.8, 0)]), w(19) + .55, .14, .4)
S(boom(44, 1.8), w(24), .30); S(emu(4, 58), w(24) + .15, .16); S(F.creak(.5, r, 120, 190), w(26), .04, .4)
S(gallop(w(34) - w(30), 2, 6.2), w(30), .15); S(F.whoosh(.6, r, .3), w(30) - .25, .08, -.3)
S(env(gallop(w(39) - w(34) + .2, 16, 4.6, 70), [(0, .15), (1.2, 1), (1.9, .2)]), w(34), .13); S(boom(40, 1.6), w(35), .22)
S(rustle(1.7), w(39), .05); S(F.whoa(r, 190, .45), w(43), .04, .4)
for q in (w(40), w(41) + .1, w(43)): S(pop(300, .08), q, .05, -.2)
S(stamp(), w(51) - .10, .12); S(shell(2.4), w(54), .16, -.4); S(shell(2.4), w(56) + .1, .12, .4)
S(F.creak(.7, r, 80, 130), w(59), .05, .3); S(grunt(110), w(61), .07, -.3); S(pop(520), w(62) + .27, .11); S(boing(170, .4, .25), w(62) + .27, .06)
S(stamp(), w(66) + .16, .20); S(F.creak(.35, r, 100, 150), w(65), .04)
S(boom(60, .8), w(71) + .02, .20); S(stamp(), w(71) + .02, .34); S(rustle(.3), w(71) + .4, .04)
S(F.breeze(2.0, r, bright=600), w(72), .06)
for i, q in enumerate((w(74), w(74) + .16, w(75))): S(F.stroll_step(r), q, .11, (i - 1) * .3)
S(click(), w(77), .12, -.3); S(click(), w(78), .11, .3); S(stamp(), w(79) + .30, .24); S(F.rattle(.7, r, 22), w(79) + .32, .06)
S(boom(46, 1.4), w(83), .24); S(emu(2, 66), w(85) + .3, .08, -.3); S(riser(1.0), w(89) - 1.02, .08)
g = w(91) - w(89) + .1; S(gun(g), w(89), .27, -.2); S(gun(g, 9.4), w(89) + .03, .18, .3); S(F.rattle(g, r, 14), w(89) + .1, .03)
S(env(gallop(2.4, 18, 6.2, 80), [(0, 0), (.3, 1), (1.4, .8), (2.4, .1)]), w(93) - .25, .24); S(F.whoosh(.7, r, .3), w(94) - .2, .12)
for i in range(5): S(F.whoosh(.3, r, .13), w(96) + .05 + i * .22, .07, (-1) ** i * .6)
S(boom(42, 1.8), w(98), .24); S(rustle(.6), w(100), .04); S(F.creak(.6, r, 60, 90), w(101), .05)
S(env(gallop(w(110) - w(102), 14, 3.0, 62), [(0, .1), (3.4, 1)]), w(102), .13); S(emu(3, 56), w(104) + .5, .07, .3)
for i, q in enumerate(np.linspace(w(110), w(116) - .25, 5)): S(boom(56, .32), q, .13); S(boom(48, .3), q + .16, .09)  # heartbeat
S(grunt(88, .3), w(115) + .2, .06)
S(gun(w(117) - w(116) + .1), w(116) + .06, .34); S(boom(50, 1.0), w(116) + .05, .26)
S(gun(.95), w(118) - .12, .15, -.2)
for i in range(12): S(boom(74 + (i * 7) % 20, .28), w(118) + .2 + i * .085, .06, r.uniform(-.6, .6))
S(env(gallop(1.8, 14, 6.0, 80), [(0, .8), (1.8, .1)]), w(118), .12)
S(click(), w(120) + .1, .24); S(click(), w(122), .22); S(click(), w(122) + .28, .22); S(F.creak(.3, r, 200, 260), w(123), .03); S(emu(2, 74, .17), w(124) + .55, .11, -.3)
S(F.whoosh(.5, r, .22), w(129) - .35, .10); S(F.rattle(.5, r, 22, heavy=True), w(129) + .25, .11); S(stamp(), w(129) + .22, .18); S(engine(w(133) - w(131) + .2, 26, 30, .3), w(131) - .1, .12)
d = w(155) - w(133) + .3; eg = env(engine(d, 36, 44, .55), [(0, 0), (.25, 1), (w(146) - w(133), .85), (w(149) - w(133), .55), (d, 0)]); S(eg, w(133) - .1, .13)
for i in range(11): S(F.rattle(.22, r, 26, heavy=True), w(133) + .1 + i * .45, .06, r.uniform(-.4, .4)); S(boom(80, .22), w(133) + .1 + i * .45, .05)
S(F.whoa(r, 175, .5), w(138) + .35, .07); S(F.whoa(r, 160, .4), w(142) + .1, .05); S(pop(260), w(143), .08)
S(env(gallop(w(155) - w(149), 5, 6.4), [(0, .3), (.7, 1), (2.4, .9), (3.1, .1)]), w(149), .20); S(emu(4, 78, .13), w(152) - .1, .12, .3); S(pfff(.8, .8), w(154) + .5, .08, -.5)
S(emu(3, 62, .3), w(157), .24); S(emu(2, 72, .26), w(159) + .25, .16, .5); S(rustle(.5), w(161), .06); S(boom(48, 1.6), w(164), .22); S(pop(380), w(164), .08)
S(F.creak(.3, r, 140, 180), w(168) + .2, .05); S(emu(2, 66, .28), w(169) + .3, .16, -.3); S(rustle(1.4), w(170), .10); [S(pop(290, .08), w(171) + i * .33, .08, (-1) ** i * .4) for i in range(4)]
S(F.rattle(1.9, r, 34), w(177), .13); S(F.clink(r, 2600, .25), w(180) + .3, .06, .2)
S(rustle(.35), w(183), .08); S(pop(480), w(187), .13); S(F.oof(r, 'ugh', 105), w(192) + .25, .11, .3)
S(stamp(), w(193) + .02, .20); S(pop(520), w(201), .12); [S(F.hurrah(r, r.uniform(130, 200), 1.0), w(202) + .25 + r.uniform(0, .3), .035, r.uniform(-.7, .7)) for i in range(4)]
S(F.applause(1.9, r, 30), w(209) + .5, .06); S(emu(3, 62), w(212) + .1, .13); S(F.clink(r, 3000, .4), w(211), .06, .2)
q = w(213) + .5
while q < w(221) - .5: S(gun(.35 + min(.5, w(221) - q - .9)), q, .12, -.3); q += 1.5
S(env(gallop(w(221) - w(213), 12, 5.8, 80), [(0, .2), (.5, 1), (2.6, .9), (3.2, 0)]), w(213), .13)
for i in range(15): S(F.clink(r, 2500 + i * 30, .03), w(225) + i * .098, .03)
S(bell(1500), w(228) + .25, .08); S(F.whoosh(.35, r, .15), w(227) + .2, .06, .4); S(grunt(100), w(229) + .15, .07, .4)
S(boom(40, 2.2), w(232), .30); S(env(gallop(1.3, 16, 4.4, 66), [(0, .3), (.4, 1), (1.3, 0)]), w(232), .10); S(emu(4, 55), w(233) + .3, .12)
for q in (w(242), w(242) + .32, w(243) + .1): S(stamp(), q, .13)
for k, q in enumerate((w(245) + .05, w(247) + .02, w(248) + .06)): S(stamp(), q, .22 + .07 * k); S(boom(58, .7), q, .08 + .07 * k)
S(F.creak(.5, r, 200, 300), w(251), .04); [S(pluck(m2f(88 - i * 5), .4, r, .5, .8), w(252) + .02 + i * .05, .04, .3) for i in range(3)]; S(grunt(98), w(253) + .15, .10, .4)
S(F.whoosh(.6, r, .25), w(254) - .2, .06); S(riser(1.5), w(267) - 1.55, .11); S(boom(42, 2.4), w(268), .34); S(emu(3, 58), w(268) + .22, .15, .2); S(bell(1900), w(269) + .55, .06, .2); S(F.applause(1.7, r, 36), w(269) + .45, .05)
# ------------------------------------------------ ambience: hot wind, birds, flies; room tone indoors
for a, b in ((0, w(63)), (w(72), w(98)), (w(125), w(155)), (w(174), w(193)), (w(213), w(234)), (w(249), w(254))): A(F.breeze(b - a + .2, r), a, -46); A(F.bird_chirps(b - a, r, .22), a, -52)
for a, b in ((w(98), w(125)), (w(155), w(174)), (w(209), w(213))): A(F.breeze(b - a + .2, r, bright=520), a, -46); A(F.crickets(b - a, r), a, -50)
A(F.water_bed(w(125) - w(98), r), w(98), -50); A(F.babble(w(209) - w(193), r, 130, 1.0), w(193), -43); A(F.babble(w(209) - w(193), r, 175, 1.05), w(193), -46)
for a, b in ((w(63), w(72)), (w(234), w(249))): A(lp(r.standard_normal(ns(b - a)), 240), a, -52)
A(F.breeze(DUR - w(254), r, bright=400), w(254), -52)
# ------------------------------------------------ score: mock-heroic war film that keeps losing its dignity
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
def tuba(a, b, prog, g=.13, bars=2, mel=None, mg=.12):  # comic march: tuba on the beat, plucked offbeats
    k = 0
    while a + k * B < b - .12:
        t = a + k * B; ch = prog[(k // (bars * 4)) % len(prog)]; M(brass(m2f((ch[0], ch[2] - 12)[k % 2] - (12 if ch[0] > 47 else 0)), .24, .6, r, 'tuba'), t, g)
        for q in (0, 1, 2): M(pluck(m2f(ch[q] + 12), .45, r, .4, .35), t + B / 2, g * .8, .15 * (q - 1))
        k += 1
    for (o, l, m) in mel or []:
        if a + o * B < b - .2: M(pluck(m2f(m), .7, r, .9, .55), a + o * B, mg * 1.5, .2); M(brass(m2f(m - 12), l * B * .8, .4, r, 'soft'), a + o * B, mg * .5, -.2)
TUNE = [(0, .5, 67), (.5, .5, 69), (1, 1, 72), (2, 1, 67), (3, 1, 64), (4, .5, 65), (4.5, .5, 67), (5, 1, 69), (6, 1.5, 62), (8, .5, 67), (8.5, .5, 65), (9, 1, 64), (10, 1, 67), (11, 1, 71), (12, 2, 72)]
def hit(t, root=36, g=.36, c=.09): M(timpani(m2f(root), .9, r, 2.4), t, g); c and M(cymbal(.6, r, 2.2), t, c)
# 1 hook: a solemn war film... against birds
drone(0, w(10) - .1, 36, .22, True); pulse(.05, w(9), 36, .17); theme(.35, [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 63), (4, 1.6, 62)], .10, 0, 'soft', .6)
for k, m in enumerate((67, 63, 60)): M(pluck(m2f(m), .7, r, .8, .4), w(10) + .5 + k * .15, .16, .2)
drone(w(11), w(18), 36, .20); tick(w(11), w(18), 60, .11); pulse(w(11), w(16), 36, .16); [M(pluck(m2f(m), .7, r, .7, .5), w(19) + .05 + k * .18, .15) for k, m in enumerate((60, 64, 67, 72))]
# 2 the enemy
drone(w(20) - .1, w(24), 37, .24, True); hit(w(24), 36, .40, .10); ost(w(24), w(39) - .2, [Cm, Ab, Fm, G], .085, 2, .035, .16, .11, .5); theme(w(25), MIN, .10, 0, 'soft', .6)
tuba(w(39), w(45) - .3, [C_, G_], .10, 1)
# 3 the farmers, the request
drone(w(45), w(57) - .2, 36, .20); theme(w(50), [(0, 1.5, 60), (1.5, .5, 62), (2, 2, 63), (4, 1.5, 62)], .10, 0, 'soft', .7); tuba(w(57), w(63) - .3, [C_, F_], .10, 1)
drone(w(63) - .1, w(71) - .1, 38, .22, True); tick(w(63), w(70), 62, .07); hit(w(71), 36, .30, .08)
tuba(w(72), w(83) - .7, [C_, F_, G_, C_], .12, 1, TUNE, .10); [M(snare(.35 if i % 4 == 0 else .16, r, .22), w(72) + i * B / 2, .05, .15) for i in range(int((w(83) - .8 - w(72)) / (B / 2)))]
# 4 day one, ambush
ost(w(83), w(91), [Cm, Fm], .09, 2, .05, .2, .11, .6); hit(w(83), 36, .30, 0); ost(w(91), w(98) - .4, [Ab, G], .11, 2, .07, .2, .12)
drone(w(98) - .1, w(110), 36, .26, True); tick(w(98), w(110) - .2, 60, .06); pulse(w(102), w(110) - .1, 36, .15, 1); hit(w(98), 36, .26, 0)
M(pad([m2f(q) for q in (60, 61, 67)], w(116) - w(110) - .35, .5, r, 1.0, .15, 900, 6) * .7, w(110), .20)
hit(w(116), 36, .42, .12); ost(w(117), w(120) - .5, [Cm], .10, 2, .06, .2, .12)
for k, (m, l) in enumerate(((58, .3), (57, .3), (56, .3), (55, .9))): M(brass(m2f(m - 12), l, .5, r, 'soft', fall=0.), w(124) + .42 + k * .24, .13)  # deflated
# 5 the truck
tuba(w(126) - .1, w(133) - .2, [C_, F_], .11, 1); ost(w(133), w(146) - .3, [C_, F_, G_, Am], .085, 1, .06, .12, .09, .3)
tick(w(146), w(148) + .3, 60, .08); tuba(w(149), w(155) - .3, [C_, G_], .12, 1, TUNE, .10)
# 6 the birds get organised
drone(w(155) - .1, w(164), 36, .25, True); pulse(w(155), w(164), 36, .15); tick(w(157), w(164), 60, .065); hit(w(164), 36, .32, .07); ost(w(164) + .1, w(174) - .4, [Cm, Ab], .08, 2, .045, .15, .11); theme(w(165), MIN, .11, 0, 'soft', .7)
drone(w(174), w(187), 36, .20); tick(w(174), w(181), 60, .06); tuba(w(187), w(193) - .3, [C_, F_], .10, 1)
# 7 parliament
k = 0
while w(193) + k * B / 2 < w(208): M(pluck(m2f((48, 55, 52, 55, 45, 52, 48, 52)[k % 8]), .5, r, .5, .35), w(193) + k * B / 2, .17, (-1) ** k * .15); k += 1
drone(w(203), w(208), 43, .16, True); hit(w(209), 36, .34, .10); theme(w(209), [(0, .5, 60), (.5, .5, 64), (1, 1, 67), (2, 2.2, 72)], .16, 0, 'soft', .9); M(bed((48, 55, 60, 64), 2.1, .5, 1300, .06), w(209), .26)
# 8 second try
ost(w(213), w(221) - .3, [Cm, Eb], .09, 2, .055, .18, .11, .3); drone(w(221), w(232) - .1, 36, .22, True); tick(w(222), w(231), 60, .07); hit(w(232), 32, .36, .07); M(bed((44, 51, 56, 60, 63), 1.4, .5, 1100, .05), w(232), .28)
# 9 no, no, no
tuba(w(234), w(244) - .2, [Am, F_, G_], .10, 1); [M(timpani(m2f(m), .7, r, 1.2), q, .24) for m, q in ((43, w(245) + .05), (41, w(247) + .02), (36, w(248) + .06))]; tuba(w(249), w(254) - .5, [C_, G_], .11, 1)
# 10 the last word
k = 0
while w(254) + k * B / 2 < w(262): ch = (C_, Am, F_, G_)[(k // 4) % 4]; M(musicbox(m2f(ch[(0, 1, 2, 1)[k % 4]] + 24), .45, r, 1.4), w(254) + k * B / 2, .10, (-1) ** k * .25); (M(bed(ch, round(2 * B, 2), .5, 800, .4), w(254) + k * B / 2, .22) if k % 4 == 0 else None); k += 1
theme(w(255), [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 64), (4, 1.6, 62)], .10, 0, 'soft', .7); drone(w(262) - .1, w(267), 43, .24, True); pulse(w(262), w(266), 43, .13, 1)
hit(w(268), 36, .42, .11); T = w(268); M(bed((36, 48, 55, 60, 64, 67), DUR - T - .9, .6, 1300, .06), T, .27); [M(brass(m2f(q), DUR - T - .8, .6, r, 'soft'), T + .02, .085, p) for q, p in ((48, 0), (55, -.3), (60, .2), (64, .35))]; theme(w(269) + .5, [(0, .5, 67), (.5, .5, 72), (1, 2.0, 76)], .13, 0, 'soft', .8)
for a, b, q in ((w(110), w(116), 1.4), (w(193), w(208), 1.5), (w(254), w(262), 1.5)): mus *= np.interp(np.arange(N) / SR, [a - .6, a, b - .6, b], [1, q, q, 1])[None]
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
