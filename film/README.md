# The film

How the launch film was made: the real T3 example (`examples/t3`), driven by a script, recorded frame by frame on a stepped clock.

- `capture.mjs` runs the app in real time and records each `/api/chat` response as it streamed: every SSE chunk with the time it arrived. The result is `sse.json`.
- `film.html` is the director, built to the v2 rules in FILM-BAR. It loads the app at 600px wide, so every block fills most of the frame in a tight crop. Each shot is a locked camera, and every cut lands on a 2 s beat. `?take=payoff` records the opener: the swarm mid-run, tight on the agents. The story types the prompt, picks `@security`, opens the Captain, sends, approves the plan, then shows the swarm, tests and reply, and ends on the install command.
- `rec.mjs` records `film.html` at 1920x1080 and 30 fps. Every frame, the page and the iframe, runs on one clock that advances 1/30 s per shot: timers, `requestAnimationFrame`, `performance.now`, `Date` and every CSS animation. `/api/chat` is replayed from `sse.json` on that clock, so streaming plays at the speed it really streamed.

Run it on a render box, not your laptop:

```bash
cp film/film.html examples/t3/public/   # before the build: next start serves only what public/ held at build time
cd examples/t3 && npm ci && npx playwright install --with-deps chromium && npm run build && npm start &
node film/capture.mjs film/sse.json
node film/rec.mjs 'http://127.0.0.1:3000/film.html?take=payoff' payoff film/sse.json 6
node film/rec.mjs http://127.0.0.1:3000/film.html story film/sse.json 46
# the cut: payoff frames 0-59 (one beat), then every story frame, renumbered into frames/
ffmpeg -framerate 30 -i frames/%05d.jpg -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart composer-film.mp4
```

The model output in `sse.json` comes from a real run of DeepSeek V4.1 Flash on Morph (`examples/t3/src/server/recorded-run.json`). The agents in the swarm are simulated.
