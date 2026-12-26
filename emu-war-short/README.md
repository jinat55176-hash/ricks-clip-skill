# Emu War short

1080x1920, 40 fps, about 127 s. "The Great Emu War" of 1932. Everything is rendered from code.

1. `npm i && node tools/setup.mjs && node tools/bundle.mjs`
2. `python tools/voice.py` (assembles `data/voice/*.flac` at natural speed, writes `data/words.json`), then `python tools/audio.py` (needs numpy, scipy, soundfile, numba, pocketsphinx, ffmpeg)
3. `K3=.75 SKIP=1 node tools/render.mjs out/final 1 .9 0-5093` (split the range over two processes; `SKIP` resumes, so clear `out/final` after any visual change)
4. `bash tools/encode.sh 17 6100k` writes `emu-war.mp4`; `python tools/qa.py emu-war.mp4` checks it

- `tools/voice.py`: narration text and pauses
- `src/clock.js`: word times that picture and sound share
- `src/captions.js`: subtitle phrases and line breaks
- `src/story.js`: shots, cameras and on-screen labels
- `src/emu.js`, `src/outback.js`: the emus and the sets
- `tools/audio.py`: score, effects, ambience, ducking
- `tools/look.sh 'shot+shot' .3,.8 6 out/x.jpg`: quick contact sheet of named shots

## Facts

Sources: Sydney Morning Herald, 9 Nov 1932 (Trove 16929343) for the parliament exchange; Wikipedia "Emu War" (Johnson 2006), Britannica, and the Parliament of Australia page on the coat of arms.

- 986 is Major Meredith's own claim, and it is disputed.
- 20,000 is an estimate.
- The second attempt restarted on 12 or 13 November, depending on the source.
- After the refusals the government also paid bounties; the fence was not the only measure.
