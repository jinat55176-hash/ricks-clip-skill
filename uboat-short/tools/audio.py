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
assert len(W) == 275
w = lambda i: W[i]['s']; e_ = lambda i: W[i]['e']
DUR = round((W[-1]['e'] + 2.6) * 40) / 40; N = ns(DUR); r = rng(1206)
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
def ping(f=1480, d=2.4): t = tt(d); return (np.sin(TAU * f * t) + .25 * np.sin(TAU * f * 1.005 * t)) * np.exp(-t * 2.1) * (1 - np.exp(-t * 400))  # sonar
def groan(d=1.6, f=62): t = tt(d); n = len(t); return lp(np.tanh(2 * np.sin(phase(f * (1 + .25 * smooth_noise(n, r, 3))))) + .5 * np.sin(phase(2.7 * f * (1 + .2 * smooth_noise(n, r, 4)))), 620) * np.hanning(n) ** .6  # hull under load
def wheelsq(d=.5, f=640): n = ns(d); t = tt(d); return bp(np.tanh(3 * np.sin(phase(f * (1 + .10 * np.sin(TAU * 5 * t) + .02 * smooth_noise(n, r, 40))))), 500, 3600) * np.hanning(n) ** .5
def gushn(d): n = ns(d); x = lp(r.standard_normal(n), 900) * 1.6 + bp(r.standard_normal(n), 900, 7000) * .8; return x * (1 + .3 * smooth_noise(n, r, 9)) * np.minimum(1, np.arange(n) / ns(.08))
def fizz(d): n = ns(d); return hp(r.standard_normal(n), 4200) * np.maximum(.1, 1 + smooth_noise(n, r, 30)) * np.hanning(n) ** .5
def klaxon(d=.62): t = tt(d); f = np.interp(t, [0, .12, d * .75, d], [210, 330, 330, 240]); return lp(np.tanh(3.2 * np.sin(phase(f))) + .4 * np.tanh(2 * np.sin(phase(f * 2.01))), 1900) * np.minimum(1, t * 40) * np.minimum(1, (d - t) * 18)
def flushs(d=2.2): n = ns(d); t = tt(d); x = bp(r.standard_normal(n), 250, 2600) * (1 + .5 * np.sin(TAU * (6 + 5 * t) * t)); return x * np.interp(t, [0, .12, d * .5, d], [0, 1, .7, 0])
bub = lambda d, rate=26: F.bubbles(d, r, rate)
# ------------------------------------------------ SFX: few, soft, each tied to a word
S(ping(), .04, .16); S(boom(40, 1.9), .02, .26); S(groan(1.5, 58), w(6) - .1, .15); S(bub(1.2, 40), w(6) + .05, .08, -.3)
S(riser(.7), w(10) - .72, .10); S(stamp(), w(10) + .02, .20); S(bell(1500), w(10) + .32, .07, .2)
S(F.whoosh(.7, r, .3), w(11) + .05, .10, -.5); S(env(chug(1.1, 13), [(0, .2), (.4, 1), (1.1, 0)]), w(11), .05, .3)
S(whistledown(.95), w(14) - .1, .05, .3); S(flushs(1.5), w(17) + .02, .22); S(pop(380), w(18) + .32, .08)
S(F.splash_big(r), w(19) - .05, .15, .3); S(boom(44, 1.7), w(21), .26)
S(F.stroll_step(r), w(22) + .05, .10, -.2); S(F.stroll_step(r), w(23) + .02, .10, .2); S(F.clink(r, 520, .5), w(27), .10, -.4); S(F.clink(r, 410, .5), w(30), .10, .4); S(groan(.9, 74), w(30) + .1, .05)
S(F.clink(r, 2900, .5), w(33) + .05, .08, .3); S(bell(2200), w(34) + .12, .07); S(flushs(1.1), w(39) - .02, .12); S(bub(1.6), w(41) - .1, .09, .2); S(ping(1320), w(41) + .25, .08)
S(pfff(.45, .5), w(46) + .1, .05, .3); S(groan(1.9, 54), w(51) - .1, .20); S(F.creak(.7, r, 60, 100), w(52), .05, -.3)
S(F.clink(r, 700, .4), w(57), .18); S(F.clink(r, 480, .5), w(57) + .18, .12, .2); S(F.oof(r, 'ugh', 120), w(57) + .52, .07, -.4)
S(env(hiss(w(64) - w(61)), [(0, .1), (w(63) - w(61), 1), (w(64) - w(61), .8)]), w(61), .07); S(F.rattle(w(64) - w(62), r, 20, heavy=True), w(62), .04)
S(boom(52, 1.2), w(65), .26); S(env(gushn(1.6), [(0, 1), (.7, .6), (1.6, 0)]), w(65), .15, .2); S(bub(1.6, 40), w(65) + .1, .10, .3); S(squeak(700, 1500, .16), w(66) + .02, .03, .4)
S(pop(300), w(72), .10)
for i, q in enumerate(np.linspace(w(80), w(83) + .1, 4)): S(click(), q, .13, (-.6, -.2, .2, .6)[i]); S(wheelsq(.22, 560 + 60 * i), q + .02, .035, (-.6, -.2, .2, .6)[i])
S(rustle(1.4), w(85), .06); S(whistledown(.5), w(87) + .1, .025); S(bell(1250), w(92) + .12, .10, .3); S(F.clink(r, 900, .4), w(92) + .1, .08, .3)
S(ping(1240), w(93) - .05, .13); S(boom(38, 2.0), w(94), .20); S(groan(1.6, 50), w(97), .09, -.3); S(ping(1240), w(99) + .1, .07, .4)
S(bub(.6, 12), w(108), .04); S(F.stroll_step(r), w(109), .08, -.2); S(F.stroll_step(r), w(110), .08, .2); S(squeak(300, 520, .28), w(111) + .22, .04)
S(bell(1700), w(113) + .52, .06, .2); S(boom(46, 1.3), w(117), .16); S(F.flag_flutter(1.4, r), w(115), .03, .4); S(pop(440), w(124) + .22, .08)
S(click(), w(127) + .02, .16, .3); S(flushs(1.5), w(127) + .10, .17); S(bub(1.1, 34), w(131), .11); S(groan(.9, 80), w(132), .10); S(F.rattle(.6, r, 18, heavy=True), w(132) + .1, .06)
for i in range(5): S(F.stroll_step(r), w(135) + i * .19, .06 + .012 * i, .3)
S(F.whoa(r, 180, .5), w(134) + .02, .04, -.3); S(F.clink(r, 620, .3), w(139) + .05, .12, -.3); S(riser(1.2), w(144) + .1 - 1.2, .05)
S(wheelsq(.55), w(143), .10, -.3); S(F.clink(r, 380, .7), w(144) + .06, .16, -.2)
for k in range(3): S(F.rattle(.12, r, 40, heavy=True), w(145) + .3 + k * .32, .04)
S(stamp(), w(147), .16); S(riser(1.1), w(149) - 1.1, .13)
fl = w(157) - w(149); S(boom(42, 2.0), w(149) + .02, .36); S(env(gushn(fl + .5), [(0, 1), (1.2, .62), (fl, .7), (fl + .5, 0)]), w(149), .19); S(F.splash_big(r), w(153), .16, -.4); S(F.splash_big(r), w(156), .20, .3); S(boom(50, 1.1), w(156), .22)
S(F.water_bed(w(163) - w(157), r), w(157), .08); S(boom(38, 1.8), w(162), .24); S(F.clink(r, 1500, .5), w(162) + .05, .07)
for i in range(6): S(pop(700 + 90 * (i % 3), .07), w(163) + .1 + i * .31, .05, (-1) ** i * .4)
S(fizz(w(168) - w(165)), w(165), .09); S(fizz(w(173) - w(168)), w(168), .06); S(boom(36, 2.0), w(170), .22); S(boom(33, 2.0), w(172), .26)
for q in (w(173), w(176), w(180) - .02): S(klaxon(), q - .06, .055, .3); 
S(F.oof(r, 'ugh', 130), w(175) + .45, .07, -.4); S(groan(1.3, 56), w(178), .10); S(riser(1.4), w(185) - 1.42, .12); S(klaxon(.5), w(184) + .35, .05)
S(boom(46, 1.4), w(185), .28); S(env(gushn(1.0), [(0, .3), (.7, 1), (1, .3)]), w(185), .12); S(bub(1.0, 50), w(185), .12)
S(F.splash_big(r), w(186) + .05, .30); S(boom(40, 1.8), w(186) + .05, .30); S(bell(620), w(191), .05, .4)
S(fly(w(203) - w(192)), w(192) - .1, .15, -.2); S(boom(44, 1.3), w(194), .16); S(F.whoosh(.9, r, .4), w(200) + .1, .10, .4); S(pfff(.6, .2), w(199), .05, .3)
S(F.stroll_step(r), w(204), .07); S(boom(38, 1.9), w(209), .16)
S(groan(1.7, 48), w(210), .19); S(env(gushn(2.0), [(0, 0), (.9, .8), (2.0, 0)]), w(211), .09); S(bub(1.4, 40), w(212) + .1, .10); S(boom(36, 2.2), w(212), .22)
S(F.water_bed(3.0, r), w(213) - .1, .05, .3); S(bell(520), w(219) + .1, .06); S(bell(520), w(221) + .1, .045)
S(stamp(), w(225) + .2, .12); S(ping(1240), w(228) - .1, .08); S(bub(1.8, 24), w(228), .06, .2); S(boom(38, 2.2), w(233), .28); S(pop(330), w(233) + .42, .09); S(squeak(520, 380, .2), w(233) + .55, .03, .4)
S(stamp(), w(237), .08); S(rustle(.4), w(241) - .2, .08); S(stamp(), w(242) + .1, .22); S(F.clink(r, 760, .4), w(249) + .05, .12, .4); S(F.clink(r, 820, .4), w(251), .10, .4); S(chug(w(252) - w(243), 7), w(243) - .05, .05)
S(boom(46, 1.3), w(252), .14); S(pop(520), w(257) + .05, .11); S(ping(1180), w(262), .10); S(bub(1.8, 14), w(262), .06, .3)
S(F.whoosh(.4, r, .15), w(268) - .1, .09); S(stamp(), w(268) + .15, .12); S(F.clink(r, 3000, .5), w(270) + .08, .06, .3); S(riser(1.0), w(272) - 1.02, .07)
S(bell(1700), w(274) + .5, .07, .2); S(click(), e_(274) + .30, .18, .3); S(flushs(1.7), e_(274) + .38, .26); S(bub(1.2, 30), e_(274) + .6, .08)
# ------------------------------------------------ ambience: open sea, deep water, engine hum inside the hull
SEA = ((w(11), w(17)), (w(19), w(31)), (w(114), w(119)), (w(186), w(226) - .1)); DEEP = ((0, w(7)), (w(35), w(42)), (w(47), w(53)), (w(64), w(68)), (w(93), w(104)), (w(185) - .1, w(186)), (w(226) - .1, w(234)), (w(262), w(266) - .4)); IN = ((w(7), w(11)), (w(17), w(19)), (w(31), w(35)), (w(42), w(47)), (w(53), w(64)), (w(68), w(93)), (w(104), w(114)), (w(119), w(185) - .1), (w(243), w(262)), (w(266) - .4, DUR - .1))
def fx(x): return fades(x, .12, .12) if np.ndim(x) == 1 else np.stack([fades(c, .12, .12) for c in x])
for a, b in SEA: A(fx(F.water_bed(b - a, r)), a, -47); A(fx(F.breeze(b - a, r)), a, -48)
for a, b in DEEP: A(fx(lp(r.standard_normal(ns(b - a)), 170)), a, -45); A(fx(F.bubbles(b - a, r, 5)), a, -54)
for a, b in IN: t = tt(b - a); A(fx(lp(r.standard_normal(len(t)), 260) + .5 * np.sin(TAU * 58 * t) + .3 * np.sin(TAU * 87 * t)), a, -47)
A(lp(r.standard_normal(ns(w(243) - w(234))), 240), w(234), -52)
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
# 1 hook: a solemn war film... about a toilet
drone(0, w(10) - .1, 36, .23, True); pulse(.05, w(9), 36, .17); theme(.35, [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 63), (4, 1.4, 62)], .10, 0, 'soft', .6); hit(w(10) + .02, 36, .30, .07)
drone(w(11), w(17), 36, .20); tick(w(11), w(17), 60, .11); pulse(w(11), w(16), 36, .16)
for k, m in enumerate((72, 67, 64, 60)): M(pluck(m2f(m), .7, r, .8, .4), w(18) + .35 + k * .13, .16, .2)
# 2 meet the boat: proud march, then a comic turn
hit(w(21), 36, .38, .11); drone(w(19), w(22), 36, .20); ost(w(21), w(31) - .1, [Cm, Ab, Fm, G], .09, 2, .045, .17, .12, .4); theme(w(21) + .2, MIN, .12, 0, 'soft', .7)
tuba(w(31), w(42) - .4, [C_, F_, G_], .11, 1, TUNE, .10); hit(w(41), 36, .22, .07)
# 3 buckets, pressure, valves
tuba(w(42), w(47) - .2, [Am, F_], .10, 1); drone(w(47), w(53) - .1, 36, .23, True); pulse(w(47), w(53), 36, .14); tuba(w(53), w(57) - .1, [C_], .10, 1); [M(pluck(m2f(m), .7, r, .8, .4), w(57) + .30 + k * .16, .15, .2) for k, m in enumerate((63, 60, 55))]
ost(w(58), w(65) - .05, [Fm, G], .075, 2, .035, .14, .10, .9); hit(w(65), 36, .34, .10); theme(w(65), [(0, .5, 60), (.5, .5, 64), (1, 1.6, 67)], .11, 0, 'soft', .7)
drone(w(68), w(84) - .1, 38, .20, True); tick(w(68), w(83), 62, .085); [M(timpani(m2f(41 + 2 * i), .5, r, 1.2), q, .18) for i, q in enumerate(np.linspace(w(80), w(83) + .1, 4))]
tuba(w(84), w(93) - .7, [C_, F_, G_, C_], .12, 1, TUNE, .10)
# 4 the day, and a confident captain
hit(w(94), 32, .30, .06); drone(w(93), w(104) - .1, 36, .25, True); tick(w(95), w(103), 60, .06); pulse(w(97), w(104), 36, .13, 4); theme(w(97), [(0, 1.5, 60), (1.5, .5, 62), (2, 2, 63), (4, 1.4, 62)], .09, 0, 'soft', .7)
k = 0
while w(104) + k * B / 2 < w(112) - .3: M(pluck(m2f((48, 55, 51, 55, 44, 51, 48, 51)[k % 8]), .5, r, .5, .35), w(104) + k * B / 2, .16, (-1) ** k * .15); k += 1
tuba(w(112), w(125) - .3, [C_, F_, G_, C_], .12, 1, TUNE, .11); theme(w(115), [(0, .5, 60), (.5, .5, 64), (1, 1.4, 67)], .10, 0, 'soft', .7); tick(w(125), w(130) - .2, 60, .10); drone(w(127), w(130), 36, .16, True)
# 5 the wrong valve
drone(w(130), w(145), 36, .24, True); pulse(w(130), w(141), 36, .15); ost(w(133), w(141), [Cm, Fm], .065, 2, .03, .1, .08, .5); tick(w(141), w(145) - .1, 60, .10)
M(pad([m2f(q) for q in (60, 61, 67)], w(149) - w(145) - .3, .5, r, .8, .15, 900, 6) * .7, w(145), .24); hit(w(147), 33, .26, 0); pulse(w(145), w(149) - .6, 36, .13, 1)
# 6 the North Sea comes in
hit(w(149) + .02, 36, .46, .14); ost(w(149) + .05, w(157) - .1, [Cm, Ab], .12, 2, .075, .24, .14); theme(w(149) + .2, [(0, 1, 60), (1, 1, 63), (2, 2.2, 67)], .12, 0, 'soft', .7)
drone(w(157), w(163), 35, .26, True); tick(w(157), w(162) - .1, 59, .09); hit(w(162), 32, .36, .09); ost(w(163), w(172) - .1, [Fm, Ab, Cm, G], .085, 1, .05, .17, .11, .7); hit(w(172), 36, .42, .10)
ost(w(173), w(185) - .15, [Cm, Eb, Fm, G], .10, 2, .07, .22, .13, .6); hit(w(185), 36, .44, .13); ost(w(185) + .05, w(186), [Ab], .12, 2, .06, .2, .12)
# 7 surface, planes, the order
hit(w(186), 36, .38, .13); M(bed((48, 55, 60, 63), w(192) - w(186), .55, 1200, .1), w(186), .26); theme(w(186) + .1, [(0, 1, 60), (1, 1.5, 67), (2.5, 1, 65), (3.5, 1.0, 63)], .13, 0, 'soft', .9)
ost(w(192), w(203) - .4, [Cm, Ab, Fm, G], .10, 2, .06, .2, .12, .4); drone(w(203), w(210), 36, .24, True); pulse(w(203), w(209), 36, .15, 1); hit(w(210), 32, .34, .06); M(bed((44, 51, 56, 60, 63), w(213) - w(210), .5, 1100, .15), w(210), .30); theme(w(210), [(0, 1.4, 60), (1.4, 1.4, 56)], .10, 0, 'soft', .7)
M(bed((48, 55, 60, 64), w(219) - w(213), .5, 1100, .3), w(213), .30); theme(w(213) + .2, [(0, 1, 60), (1, 1.6, 64)], .10, 0, 'soft', .7); M(bed((45, 52, 57, 60), w(222) - w(219) + .1, .45, 700, .3), w(219), .30)
# 8 her whole career
theme(w(222), MIN[:5], .10, 0, 'soft', .7); drone(w(222), w(232) - .1, 36, .21, True); tick(w(226), w(231) + .4, 60, .08); hit(w(233), 36, .40, .10)
for k, (m, l) in enumerate(((58, .22), (57, .22), (56, .22), (55, .8))): M(brass(m2f(m - 12), l, .5, r, 'soft', fall=0.), w(233) + .42 + k * .19, .12)
# 9 who really flushed?
k = 0
while w(234) + .5 + k * B / 2 < w(252) - .2: M(pluck(m2f((45, 52, 48, 52, 41, 48, 45, 48)[k % 8]), .5, r, .5, .35), w(234) + .5 + k * B / 2, .16, (-1) ** k * .15); k += 1
drone(w(240), w(252), 33, .17); hit(w(253), 33, .28, .05); drone(w(253), w(266) - .4, 38, .24, True); tick(w(254), w(261) + .3, 62, .08); pulse(w(258), w(262), 38, .13); M(pad([m2f(q) for q in (57, 62, 65, 69)], 2.6, .5, r, .5, .6, 1300, 6), w(262), .18)
# 10 the lesson
k = 0
while w(266) + k * B / 2 < w(271): ch = (C_, Am, F_, G_)[(k // 2) % 4]; M(musicbox(m2f(ch[(0, 2)[k % 2]] + 24), .45, r, 1.4), w(266) + k * B / 2, .10, (-1) ** k * .25); k += 1
drone(w(266), w(271), 36, .15); drone(w(271) - .1, w(274), 43, .24, True); pulse(w(271), w(274) - .2, 43, .14, 1); T = w(274); hit(T, 36, .42, .11)
M(bed((36, 48, 55, 60, 64, 67), DUR - T - .9, .6, 1300, .06), T, .27); [M(brass(m2f(q), DUR - T - 1., .6, r, 'soft'), T + .02, .085, p) for q, p in ((48, 0), (55, -.3), (60, .2), (64, .35))]; theme(T + .5, [(0, .5, 67), (.5, .5, 72), (1, 1.6, 76)], .13, 0, 'soft', .8)
for a, b, q in ((w(104), w(112), 1.5), (w(234), w(252), 1.5), (w(266), w(271), 1.4), (w(213), w(222), 1.25)): mus *= np.interp(np.arange(N) / SR, [a - .6, a, b - .6, b], [1, q, q, 1])[None]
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
    y, _ = limiter(x * dbg(g), ceil_db=-4.2); g += -14 - integrated(y)
write_wav(P + '/out/mix.wav', y, bits=24); [write_wav(P + f'/out/stem_{k}.wav', s, bits=24) for k, s in (('voice', v), ('music', mus), ('sfx', sfx), ('amb', amb))]
on = dk > .9; lv = lambda s: 10 * np.log10((lp(s, 9000)[:, on] ** 2).mean() + 1e-12)
print(f'LUFS {integrated(y):.2f} TP {true_peak(y):.2f} LRA {lra(y):.1f} dur {DUR} | under speech, RMS dB: voice {lv(v):.1f} music {lv(mus):.1f} sfx {lv(sfx):.1f} amb {lv(amb):.1f}')
for a in np.arange(0, DUR, 6):
    i = slice(ns(a), min(N, ns(a + 6))); print(f'{a:5.0f}s ' + ' '.join(f'{k} {10 * np.log10((s[:, i] ** 2).mean() + 1e-12):6.1f}' for k, s in (('v', v), ('m', mus), ('fx', sfx), ('am', amb))))
