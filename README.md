# FFmpeg builders

<a href="https://0rwx.com"><picture><source media="(prefers-color-scheme: dark)" srcset="docs/ai-x-dark.svg"><img src="docs/ai-x-light.svg" height="48" alt="0rwx AI X: made by AI"></picture></a>

Static pages that build FFmpeg commands. Pick a job, fill in a few fields,
copy the command. Each page shows a preview (timeline, frame or track
diagram), explains every flag, and writes the command for Bash, PowerShell
or CMD.

Open `index.html` in a browser. There's no build step and no server.

| Page | What it builds |
|---|---|
| `merge.html` | Audio on a video or still image, matched to the audio, the video, the shorter one or an exact length |
| `frames.html` | One frame, every N seconds, N frames evenly, contact sheet, best thumbnail |
| `clip.html` | One clip (fast or frame-exact), or split into equal parts / N-second parts |
| `join.html` | Concat without re-encoding, re-encode to one size, or crossfade (`xfade`) |
| `extract.html` | Audio (MP3, WAV, FLAC, copy), muted video, one track, subtitles to SRT/ASS/VTT |
| `subtitles.html` | Soft subtitle track with language/default, or burned in with font, colour, outline, position |
| `audio-tracks.html` | Add tracks with language and name, set default, remove, change channels |
| `convert.html` | Codec/container, resize, crop, rotate, frame rate, two-pass target file size |
| `gif.html` | GIF with a generated palette, or animated WebP |
| `speed.html` | Speed with synced sound (pitch kept or shifted), gain, loudness, fades |
| `watermark.html` | Logo or text overlay with position, opacity, time window |
| `waveform.html` | Waveform/spectrum video, or waveform/spectrogram image |

## Layout

```
index.html          home page with links to every builder
*.html              one builder per page: a form plus a build(S) function
assets/core.css     shared look: turquoise palette, neon buttons, light and dark;
                    Iosevka Aile body, Space Grotesk highlights, JetBrains Mono code
assets/theme.js     light/dark toggle in the header, remembered across pages
assets/core.js      shared engine: form state, presets, show/hide, shells,
                    copy button, timeline and chip helpers, saved inputs
```

## Adding a page

1. Copy a short page such as `extract.html`.
2. Give each field an `id`. A choice row is
   `<div class="seg" data-k="key" data-o="val:Label|val2:Label 2" data-v="val">`.
   Show a field only sometimes with `data-show="key=val1,val2"`.
3. Write `build(S)`. It returns `{head, sum, vis, warn, cmds}`, where each
   command is a list of `[part, why]` pairs.
4. Add a card to the list in `index.html`.

## Tested

Every preset on every page has been run with FFmpeg 6.1 on generated test
media, and the output's streams and durations checked with ffprobe.
