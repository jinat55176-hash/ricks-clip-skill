"""python tools/qa.py <video.mp4>  : checks the delivery spec, frozen runs, luma, jumps."""
import sys, subprocess, json, re, os, numpy as np
f = sys.argv[1]; W, H = 108, 192
def sh(*a): return subprocess.run(a, capture_output=True, text=True)
info = sh('ffmpeg', '-hide_banner', '-i', f).stderr
print('\n'.join(l.strip() for l in info.splitlines() if 'Stream' in l or 'Duration' in l))
mb = os.path.getsize(f) / 1e6; print(f'size {mb:.2f} MB')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-vf', f'scale={W}:{H}:flags=area', '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], capture_output=True).stdout
a = np.frombuffer(raw, np.uint8).reshape(-1, H, W).astype(np.float32)
d = np.abs(np.diff(a, axis=0)).mean((1, 2)); luma = a.mean((1, 2)); white = (a > 240).mean((1, 2))
run = best = at = 0
for i, v in enumerate(d):
    run = run + 1 if v < .05 else 0
    if run > best: best, at = run, i
print('frames', len(a), '| longest still run', best, 'ending at frame', at)
print('luma mean %.1f min %.1f max %.1f | near-white max %.2f' % (luma.mean(), luma.min(), luma.max(), white.max()))
# one-frame flashes: the frame differs from both neighbours, which agree with each other
sk = np.abs(a[2:] - a[:-2]).mean((1, 2)); fl = [i + 1 for i in range(len(sk)) if min(d[i], d[i + 1]) > 6 and sk[i] < .5 * min(d[i], d[i + 1])]
print('single-frame flashes', fl)
ln = sh('ffmpeg', '-hide_banner', '-i', f, '-af', 'loudnorm=print_format=json', '-f', 'null', '-').stderr
j = json.loads(ln[ln.rindex('{'):ln.rindex('}') + 1]); print('LUFS', j['input_i'], 'true peak', j['input_tp'])
