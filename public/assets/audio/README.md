# Audio Assets

Drop premium audio files here to replace the built-in synthesized fallbacks.

| File | Used When |
|------|-----------|
| `boom.mp3` | REVEAL button click |
| `tick.mp3` | Each countdown number |
| `impact.mp3` | Countdown 3, 2, 1 |
| `engine-rev.mp3` | Rising engine rev on 3 → 2 → 1 |
| `whoosh.mp3` | BUC INDIA doors opening |
| `bass-impact.mp3` | Doors fully open |
| `orchestral-hit.mp3` | MVD logo reveal |
| `crowd.mp3` | Festival crowd ambience (loops) |
| `ambience.mp3` | Countdown tension + door ambience |

Volume levels are controlled in `src/utils/audioManager.js` under `VOLUMES`.

Audio starts only after the user clicks **REVEAL** (mobile-safe gesture unlock).

If files are missing, Web Audio synthesis fallbacks play automatically.
