"""Willie D: cinematic score + word-locked SFX + ambience + narration -> out/mix.wav (48 kHz, -14 LUFS)."""
import json, os, subprocess, sys, numpy as np
from functools import lru_cache
from scipy import ndimage
H = os.path.dirname(os.path.abspath(__file__)); P = os.path.dirname(H)
sys.path.insert(0, os.path.join(P, '..', 'skills', 'ricks-clips-animation', 'assets', 'starter', 'scripts'))
from dsp import *
from instruments import *
import sfx_gen as F
W = json.load(open(P + '/data/words.json'))
assert len(W) == 192, len(W)
w = lambda i: W[i]['s']; e_ = lambda i: W[i]['e']
DUR = round((W[-1]['e'] + 2.0) * 40) / 40; N = ns(DUR); r = rng(579)
mus, sfx, amb = (np.zeros((2, N)) for _ in range(3))
def M(x, t, g=1., p=0.):
    if t < DUR: place(mus, pan(x, p) if np.ndim(x) == 1 else x, max(0, t), gain=g)
def S(x, t, g=1., p=0.):
    x = np.asarray(x[0] if isinstance(x, tuple) else x, float); x = x / (np.abs(x).max() + 1e-9); place(sfx, pan(x, p) if x.ndim == 1 else x, max(0, t), gain=g)
def A(x, t, lufs): place(amb, st(norm_to(st(x), lufs + 5)), t)
# ------------------------------------------------ voices
def boom(f=46, d=2.0):
    t = tt(d); return np.sin(phase(f * (1 + 2.4 * np.exp(-t * 20)))) * np.exp(-t * 2.6) + .7 * lp(r.standard_normal(len(t)), 380) * np.exp(-t * 4) * 2 + .3 * hp(r.standard_normal(len(t)), 800) * np.exp(-t * 30)
def horn(d=1.6, f=92):
    t = tt(d); y = np.zeros(len(t))
    for k, m in enumerate((1, 1.5, 2, 3)):
        y += np.sin(phase(f * m * (1 + .004 * np.sin(TAU * 4.2 * t + k)))) / (k + 2.2)
    return y * (1 - np.exp(-t * 9)) * np.exp(-np.maximum(0, t - d * .55) * 5)
def chain(d=.9, n=5):
    y = np.zeros(ns(d))
    for i in range(n):
        c = F.clink(r, r.uniform(1900, 3400), .09); q = ns(i * d / n); y[q:q + len(c)] += c[:len(y) - q] * r.uniform(.5, 1)
    return y
def scrape(d=.7):
    n = ns(d); return bp(r.standard_normal(n), 900, 4200) * np.abs(smooth_noise(n, r, 14)) * np.linspace(.2, 1, n)
def click(t=None, f=620): return F.clink(r, f, .07)
def steps(d, rate=3.1, lo=120):
    n = ns(d); y = np.zeros(n)
    for q in np.arange(0, d - .1, 1 / rate):
        t = tt(.09); i = ns(q); y[i:i + len(t)] += (np.sin(phase(lo * (1 + np.exp(-t * 70)))) + .8 * lp(r.standard_normal(len(t)), 900)) * np.exp(-t * 46) * r.uniform(.6, 1)
    return y
def whirr(d, f0=170, f1=240):
    n = ns(d); t = np.arange(n) / SR; f = np.linspace(f0, f1, n) * (1 + .05 * np.sin(TAU * 23 * t))
    x = sum(np.sin(k * phase(f)) / k for k in range(1, 7)) + .4 * bp(r.standard_normal(n), 700, 3000)
    return lp(x, 1600) * np.minimum(1, t / .25) * np.minimum(1, (d - t) / .3)
def whistle_fall(d=1.2, f0=1500, f1=320):
    t = tt(d); return np.sin(phase(np.linspace(f0, f1, len(t)) ** 1.0)) * np.linspace(.35, 1, len(t)) * np.sin(np.pi * t / d) ** .5
def plane(d, f0=118, f1=88):
    n = ns(d); t = np.arange(n) / SR
    x = np.tanh(3.4 * np.sin(phase(np.linspace(f0, f1, n)))) + .45 * np.sin(phase(np.linspace(f0 * 2, f1 * 2, n))) + .2 * np.sin(phase(np.linspace(f0 * 3, f1 * 3, n)))
    return lp(x, 1100) * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .5)
def bell(f=760, d=2.2):
    t = tt(d); return (np.sin(TAU * f * t) + .45 * np.sin(TAU * f * 2.02 * t) + .2 * np.sin(TAU * f * 3.4 * t)) * np.exp(-t * 2.6)
def riser(d=1.6):
    n = ns(d); t = np.arange(n) / SR; return bp(r.standard_normal(n), 300, 6000) * (t / d) ** 2.2 * .9 + np.sin(phase(np.linspace(90, 320, n))) * (t / d) ** 3
def env(x, pts):
    n = len(x); return x * np.interp(np.arange(n) / SR, *zip(*pts))

# ------------------------------------------------ SFX
S(horn(1.7, 88), w(1), .22); S(whirr(.5, 300, 600), w(3) + .1, .07)
S(F.whoosh(.7, r, .3), w(4) + .35, .16, .5); S(F.splash_big(r), w(4) + .55, .30); S(boom(52, 1.2), w(4) + .55, .12)
S(whirr(w(18) - w(11)), w(11), .17, .2)
S(horn(2.0, 84), w(20), .26); S(steps(1.2, 2.0), w(22), .06, -.4)
S(steps(w(39) - w(30), 1.7, 70), w(30), .05, .2); S(env(bp(r.standard_normal(ns(9)), 120, 700), [(0, .3), (1.5, 1), (7, 1), (9, .2)]), w(30), .09)
S(horn(1.4, 96), w(31), .18)
S(chain(1.0, 7), w(41), .16, -.2); S(scrape(.8), w(42) + .2, .12, -.1); S(boom(70, .8), w(43), .16); S(chain(1.2, 6), w(43) + .3, .10, -.3)
S(steps(1.6, 2.4), w(48), .05, .1); S(F.clink(r, 2400, .18), w(50), .12, -.15); S(click(560), w(52) + .1, .10)
S(click(620), w(58), .16); S(click(400), w(60) + .25, .07)
S(click(620), w(61), .16); S(click(400), w(63) + .25, .07)
S(click(680), w(65) + .2, .19); S(F.whoosh(.9, r, .35, 900), w(65) + .28, .16, .4); S(boom(58, .9), w(65) + .3, .10); S(F.splash_big(r), w(65) + 1.05, .16, .4)
S(whirr(w(82) - w(72), 190, 280), w(72), .20, .1)
S(horn(1.6, 78), w(84), .20, -.2); S(scrape(1.4), w(86), .10, .35); S(F.clink(r, 520, .5), w(89), .10, .3)
S(boom(44, 2.4), w(98) + .3, .34); S(F.splash_big(r), w(98) + .32, .26); S(env(F.bubbles(3.2, r, 4), [(0, .5), (.5, 1), (3.2, 0)]), w(98) + .5, .12)
S(steps(w(121) - w(113), 3.4, 130), w(113), .10, 0); S(click(300), w(119) + .1, .12, -.3); S(bell(520, 1.6), w(123) + .2, .06)
S(F.whoosh(.35, r, .14), w(126), .07, -.25); S(F.clink(r, 3000, .4), w(128) + .1, .05, .3)
S(plane(w(151) - w(141), 122, 86), w(141), .13, -.15); S(whistle_fall(1.1), w(150) + .2, .11, -.3)
S(F.splash_big(r), w(152) + .35, .28); S(boom(50, 1.4), w(152) + .36, .12)
S(boom(36, 2.6), w(161) + .2, .30); S(F.splash_big(r), w(161) + .22, .20); S(env(F.bubbles(3.0, r, 5), [(0, .6), (.4, 1), (3, 0)]), w(161) + .4, .10)
S(boom(34, 3.0), w(164), .20); S(env(F.bubbles(4.0, r, 6), [(0, 0), (.6, .9), (4, 0)]), w(164) + .2, .12)
S(bell(700, 2.4), w(171), .07, .3); S(F.splash_big(r), w(175) + .4, .07, .4); S(bell(640, 2.6), w(181) + .1, .06, -.3)
S(bell(560, 3.0), w(187) + .3, .05, .2)

# ------------------------------------------------ ambience
SEA = ((0, w(19)), (w(19), w(30)), (w(72), w(112)), (w(139), w(163)), (w(170), DUR - .2))
for a, b in SEA: A(fades(F.water_bed(b - a, r), .12, .12), a, -47); A(fades(F.breeze(b - a, r), .12, .12), a, -49)
for a, b in ((w(30), w(47)),): A(fades(F.water_bed(b - a, r), .1, .1), a, -46); A(fades(F.breeze(b - a, r), .1, .1), a, -50)
for a, b in ((w(47), w(72)), (w(112), w(124))):
    t = tt(b - a); A(fades(lp(r.standard_normal(len(t)), 300) + .5 * np.sin(TAU * 56 * t) + .25 * np.sin(TAU * 84 * t), .15, .15), a, -47); A(fades(F.breeze(b - a, r), .2, .2), a, -52)
for a, b in ((w(124), w(139)),):
    t = tt(b - a); A(fades(lp(r.standard_normal(len(t)), 180) + .35 * np.sin(TAU * 49 * t), .25, .25), a, -48)
for a, b in ((w(163), w(170)),): A(fades(F.water_bed(b - a, r), .1, .12), a, -44)

# ------------------------------------------------ score
BPM = 96.; B = 60 / BPM
@lru_cache(None)
def spic(m, d=.17, v=.5, warm=1500): return pad([m2f(m)], d, v, rng(m), .018, .10, warm, 9)
@lru_cache(None)
def bedm(ch, d, v=.5, warm=800, att=.7):
    d = max(.6, d); return pad([m2f(q) for q in ch], d, v, rng(sum(ch)), min(att, d * .25), min(1.1, d * .3), warm, 8)
Cm, Ab, Eb, Bb, Fm, G = (48, 51, 55), (44, 48, 51), (51, 55, 58), (46, 50, 53), (53, 56, 60), (43, 47, 50)
C_, F_, G_, Am, Em = (48, 52, 55), (53, 57, 60), (43, 47, 50), (45, 48, 52), (40, 43, 47)
def drone(a, b, root=36, g=.20, rise=False):
    d = max(.8, b - a - .5)
    x = pad([m2f(root), m2f(root + 7), m2f(root + 12)], d, .5, r, min(1.0, d * .3), min(.5, d * .25), 420, 6)
    x = x * (np.linspace(.4, 1.25, x.shape[1]) if rise else 1); M(x, a, g * 2.2)
def tick(a, b, m=60, g=.09):
    k = 0
    while a + k * B / 2 < b - .05: M(pluck(m2f(m + (0, 0, 3, 0, 0, 0, 7, 0)[k % 8]), .4 if k % 4 else .6, r, .35, .25), a + k * B / 2, g * 1.6, .25); k += 1
def pulse(a, b, root=36, g=.18, every=2):
    k = 0
    while a + k * B * every < b - .1: M(timpani(m2f(root), .4, r, 1.6), a + k * B * every, g); k += 1
def ost(a, b, prog, g=.10, bars=4, sn=0., tim=0., pd=.12, cresc=0.):
    k = 0; s8 = B / 2
    while a + k * s8 < b - .06:
        t = a + k * s8; ch = prog[(k // (bars * 2)) % len(prog)]; pat = (ch[0], ch[2], ch[1] + 12, ch[2], ch[0] + 12, ch[2], ch[1] + 12, ch[2]); cr = 1 + cresc * (t - a) / max(.2, b - a)
        M(spic(pat[k % 8] + 12), t, g * (1.25 if k % 4 == 0 else .85) * cr, -.25 + .5 * (k % 2))
        if k % (bars * 2) == 0:
            L = min(bars * B, b - t); M(bedm((ch[0] - 12,) + ch + (ch[0] + 12,), round(L, 2)), t, pd * cr * 2)
            if tim: M(timpani(m2f(ch[0] - 12), .6, r, 1.8), t, tim)
        if sn: M(snare((.4, .12, .16, .12, .32, .12, .2, .26)[k % 8], r, .22), t, sn * cr, .12)
        k += 1
def theme(t0, notes, g=.13, tr=0, kind='soft', up=0):
    for a, l, m in notes:
        if t0 + a * B < DUR - .4:
            M(brass(m2f(m + tr), l * B * .95, .62, r, kind), t0 + a * B, g, -.2)
            up and M(bedm((m + tr + 12,), round(l * B, 2), .5, 1600, .12), t0 + a * B, g * up, .25)
MIN = [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 63), (4, 2, 62), (6, 1, 60), (7, 1, 58), (8, 3, 60)]
MAJ = [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 64), (4, 2, 65), (6, 1, 64), (7, 1, 62), (8, 3, 60)]
def tuba(a, b, prog, g=.13, bars=2, mel=None, mg=.12):
    k = 0
    while a + k * B < b - .12:
        t = a + k * B; ch = prog[(k // (bars * 4)) % len(prog)]; M(brass(m2f((ch[0], ch[2] - 12)[k % 2] - (12 if ch[0] > 47 else 0)), .24, .6, r, 'tuba'), t, g)
        for q in (0, 1, 2): M(pluck(m2f(ch[q] + 12), .45, r, .4, .35), t + B / 2, g * .8, .15 * (q - 1))
        k += 1
    for (o, l, m) in mel or []:
        if a + o * B < b - .2: M(pluck(m2f(m), .7, r, .9, .55), a + o * B, mg * 1.5, .2)
TUNE = [(0, .5, 67), (.5, .5, 69), (1, 1, 72), (2, 1, 67), (3, 1, 64), (4, .5, 65), (4.5, .5, 67), (5, 1, 69), (6, 1.5, 62), (8, .5, 67), (8.5, .5, 65), (9, 1, 64), (10, 1, 67), (11, 1, 71), (12, 2, 72)]
def hit(t, root=36, g=.36, c=.09): M(timpani(m2f(root), .9, r, 2.4), t, g); c and M(cymbal(.6, r, 2.2), t, c)
# 1 hook: a proud destroyer, a wrong target
drone(0, w(10) - .1, 36, .22, True); pulse(.05, w(9), 36, .16); theme(.3, [(0, 1, 55), (1, 2, 60), (3, .5, 62), (3.5, .5, 63), (4, 1.6, 62)], .10, 0, 'soft', .6)
hit(w(4) + .4, 36, .22, 0); hit(w(10), 36, .30, .07)
drone(w(11), w(19), 36, .20); tick(w(11), w(18), 60, .11); pulse(w(11), w(17), 36, .16)
for k, m in enumerate((72, 67, 64, 60)): M(pluck(m2f(m), .7, r, .8, .4), w(17) + .35 + k * .13, .15, .2)
# 2 meet the ship: proud march
hit(w(20), 36, .36, .10); drone(w(19), w(22), 36, .18); ost(w(20) + .3, w(30) - .1, [C_, Ab, F_, G_], .085, 2, .04, .15, .11, .35); theme(w(20) + .4, MAJ, .11, 0, 'soft', .65)
# 3 the anchor: comic little march
tuba(w(30), w(39) - .3, [C_, F_, G_], .11, 1, TUNE, .10); hit(w(38), 36, .20, .06)
tuba(w(39), w(46) - .2, [Am, F_], .10, 1); hit(w(43) + .1, 40, .16, 0); drone(w(45), w(47) - .1, 36, .14)
# 4 the drill: comic tiptoe
tuba(w(47), w(53) - .2, [C_], .09, 1); tick(w(47), w(53), 60, .10)
for k, m in enumerate((60, 62, 63, 64)): M(pluck(m2f(m), .5, r, .6, .3), w(53) + .2 + k * .16, .10, .2)
drone(w(53), w(57) - .1, 36, .16); M(bedm((48, 55, 60), w(57) - w(53), .45, 900, .3), w(53), .18)
# 5 nothing, nothing... then
M(pad([m2f(q) for q in (48, 55)], w(63) - w(58) - .2, .3, r, .2, .3, 700, 6), w(58), .16)
hit(w(65) + .2, 33, .30, 0); M(riser(1.1) * .45, w(65) + .05, .55)
hit(w(66), 36, .40, .12); ost(w(66), w(72) - .1, [Cm, Ab], .11, 2, .06, .2, .12)
# 6 the run
drone(w(72), w(83), 38, .22, True); tick(w(72), w(82), 62, .085); ost(w(73), w(83) - .1, [Cm, Fm, Ab, G], .09, 2, .06, .18, .12, .5)
# 7 Iowa turns, then the wake
hit(w(84), 36, .34, .09); ost(w(84), w(97) - .1, [Cm, Eb, Fm, G], .10, 2, .07, .22, .13, .55); theme(w(85), MIN, .11, 0, 'soft', .6)
hit(w(98), 36, .46, .14)
ost(w(98) + .2, w(106), [Ab, Eb], .10, 2, .04, .18, .11)
drone(w(106), w(112) - .1, 36, .22); M(bedm((44, 51, 56, 60, 63), w(112) - w(106), .5, 1100, .2), w(106), .26); theme(w(106) + .3, [(0, 1, 60), (1, 1.4, 56)], .09, 0, 'soft', .6)
# 8 arrest
hit(w(112), 33, .30, .05); drone(w(112), w(124), 33, .20); ost(w(113), w(122), [Fm, Cm], .07, 2, .05, .12, .10)
M(bedm((36, 43, 48, 51), w(124) - w(118), .5, 800, .2), w(118), .24); hit(w(123), 36, .22, 0)
# 9 the President
M(bedm((48, 55, 60, 64, 67), w(130) - w(124), .55, 1300, .5), w(124), .30); theme(w(125), [(0, 1, 64), (1, 1.6, 67)], .09, 0, 'soft', .7)
M(bedm((45, 52, 57, 60), w(139) - w(130) + .1, .5, 1200, .4), w(130), .28); theme(w(131), [(0, 1, 60), (1, 1, 64), (2, 1.6, 67)], .10, 0, 'soft', .8)
# 10 the dive
drone(w(139), w(152) - .1, 34, .24, True); tick(w(139), w(147), 58, .08)
for k, q in enumerate(np.linspace(w(146), w(151), 7)): M(timpani(m2f(34 + (k % 2) * 3), .4, r, 1.4), q, .14 + k * .02)
# 11 the crash, then silence
hit(w(152), 32, .40, .10); ost(w(153), w(161) - .1, [Cm, Ab], .09, 2, .05, .18, .12)
hit(w(161), 30, .44, .12); M(bedm((36, 43, 48, 51, 55), w(164) - w(161), .5, 900, .1), w(161), .24)
# 12 she goes down
hit(w(164), 28, .34, .08); drone(w(164), w(170) - .1, 31, .24, True); theme(w(165), [(0, 1, 55), (1, 1, 51), (2, 1.6, 48)], .08, 0, 'soft')
# 13 the lucky ship: warm major
hit(w(171), 36, .26, .07); drone(w(170), w(184) - .1, 36, .14); M(bedm((48, 55, 60, 64), w(178) - w(171), .5, 1400, .3), w(171), .26)
theme(w(172), MAJ, .11, 0, 'soft', .7); M(bedm((53, 57, 60, 65), w(184) - w(178), .5, 1500, .2), w(178), .26); theme(w(179), [(0, 1, 65), (1, 1, 69), (2, 1.6, 72)], .10, 0, 'soft', .8)
# 14 remember
T = w(184); hit(T, 36, .40, .10); M(bedm((36, 48, 55, 60, 64, 67), DUR - T - .8, .6, 1300, .1), T, .28)
for q, p in ((48, 0), (55, -.3), (60, .2), (64, .35)): M(brass(m2f(q), DUR - T - .9, .55, r, 'soft'), T + .02, .075, p)
theme(T + .45, [(0, .5, 67), (.5, .5, 72), (1, 1.8, 76)], .12, 0, 'soft', .8)
# ------------------------------------------------ mix
mus = .80 * mus + .30 * convolve_st(mus, make_ir(2.2, 7, hf=.9))[:, :N]; mus = hp(mus, 32)
sfx = .88 * sfx + .16 * convolve_st(sfx, make_ir(1.1, 9, hf=1.1))[:, :N]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', P + '/out/voice.wav', '-af', 'highpass=f=70,equalizer=f=150:t=q:w=1:g=1.5,equalizer=f=380:t=q:w=1.1:g=-1.8,equalizer=f=3600:t=q:w=1:g=1.6,deesser=i=.25,acompressor=threshold=-22dB:ratio=2.2:attack=12:release=160:makeup=2', '-ar', '48000', P + '/out/voice_fx.wav'], check=True)
v0 = st(read_wav(P + '/out/voice_fx.wav')[0]); v = np.zeros((2, N)); q = min(N, v0.shape[1]); v[:, :q] = v0[:, :q]
v += .05 * convolve_st(v, make_ir(.45, 3, hf=1.2))[:, :N]; v *= dbg(-16 - integrated(v))
dk = np.zeros(N)
for q in W: dk[max(0, ns(q['s'] - .10)):ns(q['e'] + .12)] = 1
dk = ndimage.uniform_filter1d(ndimage.maximum_filter1d(dk, ns(.22)), ns(.30))
mus *= dbg(-16 - 9.5 - integrated(mus)) * dbg(-6.5 * dk + 2)[None]
sfx *= dbg(-16 - 10.5 - integrated(sfx)) * dbg(-3.5 * dk)[None]; sfx = limiter(sfx, ceil_db=-9)[0]
x = v + mus + sfx + amb; x[:, ns(DUR - .5):] *= np.linspace(1, 0, N - ns(DUR - .5)) ** .7; g = -14 - integrated(x)
for _ in range(6):
    y, _ = limiter(x * dbg(g), ceil_db=-4.2); g += -14 - integrated(y)
write_wav(P + '/out/mix.wav', y, bits=24)
[write_wav(P + f'/out/stem_{k}.wav', s, bits=24) for k, s in (('voice', v), ('music', mus), ('sfx', sfx), ('amb', amb))]
on = dk > .9; lv = lambda s: 10 * np.log10((lp(s, 9000)[:, on] ** 2).mean() + 1e-12)
print(f'LUFS {integrated(y):.2f} TP {true_peak(y):.2f} LRA {lra(y):.1f} dur {DUR} | under speech dB: voice {lv(v):.1f} music {lv(mus):.1f} sfx {lv(sfx):.1f} amb {lv(amb):.1f}')
