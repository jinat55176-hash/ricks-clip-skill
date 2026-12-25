# Ghost Army short

1080x1920, 40 fps, about 110 s. Everything is rendered from code.

1. `npm i && node tools/setup.mjs && node tools/bundle.mjs`
2. `python tools/voice.py` (assembles `data/v2/*.flac` at natural speed, writes `data/words.json`), then `python tools/audio.py` (needs numpy, scipy, soundfile, numba, pocketsphinx, ffmpeg)
3. `K3=.75 SKIP=1 node tools/render.mjs out/final 1 .9 0-4409` (split the range over two processes; `SKIP` resumes, so clear `out/final` after any visual change)
4. `bash tools/encode.sh 17 10M` writes `ghost-army.mp4`; `python tools/qa.py ghost-army.mp4` checks it

- `tools/voice.py`: narration text and pauses
- `src/clock.js`: maps story beats to narration words; picture and sound both use it
- `src/captions.js`: subtitle phrases and line breaks
- `src/story.js`: shots, cameras and on-screen labels
- `tools/audio.py`: score, effects, ambience, ducking
