# composer

The input box for agent apps, the conversation above it, and a Captain that plans the work and runs a swarm of agents. Mentions, skills, attachments, voice, a model picker with real provider logos, follow-ups that queue while the agent works, questions the agent can ask, connectors, and a designed state for every edge case. The thread streams replies, tool calls you can open, diffs, questions answered in place and failures with Retry. It works from a 360px phone, where every picker becomes a bottom sheet, to a wide desktop.

Live demo: https://jawadjalal.com/composer

One JS file, one CSS file, no dependencies. MIT.

![The composer alone on a flat ground, before a task is typed](media/composer-film-hero.jpg)

![The playground around the composer: the panel, the Captain posting its plan, the same kit at phone width](media/composer-film-playground.jpg)

The film, 16:9 and 38 seconds: [composer-film-16x9.mp4](media/composer-film-16x9.mp4). The React composer in the T3 family app ([examples/t3](examples/t3)): a task typed with an @security mention and sent, the Captain's plan approved, a swarm of 24 fanning out, the tests back. The model output is a real Morph run replayed at its real speed; [film/](film) has the rig.

## Try it

Clone the repo and serve the folder, then open the playground:

```sh
git clone https://github.com/jawadjalal/composer
cd composer
npx serve .
```

`index.html` is the playground and a builder. Start from a preset (Captain, Mission, Calm, Editor, Minimal, Dense, Support), shape it in the panel (look, the Captain, parts, lists), watch it at desktop and phone width side by side, put it into any state from the picker under it (the run's twelve states and the composer's own), then copy the code for HTML or React. The link carries the whole config, so you can share what you built. The conversation in the playground is a simulation: scripted demo data, no model is called. `demo.html` shows it on an app screen.

![A swarm of 24 agents in the Mission preset: five lanes, agents working, done and retrying](media/composer-film-swarm.jpg)

## React, in one command

For React and Next.js apps there is a typed component with a headless core, composable parts and a Vercel AI SDK adapter:

```sh
npx shadcn@latest add https://jawadjalal.com/composer/r/composer.json
```

Docs: [react/README.md](react/README.md). A working create-t3-app chat: [examples/t3](examples/t3). The shared `--captain-*` tokens: [TOKENS.md](TOKENS.md).

## Install the vanilla kit

From GitHub (it is not on npm):

```sh
npm i github:jawadjalal/composer
```

```ts
import 'composer-kit';                    // sets window.ComposerKit
import 'composer-kit/composer-kit.css';
import type { ComposerConfig, Payload } from 'composer-kit';
```

The React export in the playground is built this way; it was checked to typecheck and build in a fresh Vite React project.

Or copy `kit/composer-kit.js` and `kit/composer-kit.css` into your project, or load them from jsDelivr:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/jawadjalal/composer@main/kit/composer-kit.css">
<script src="https://cdn.jsdelivr.net/gh/jawadjalal/composer@main/kit/composer-kit.js"></script>
```

Types are in `kit/composer-kit.d.ts`.

## Use

```html
<div id="thread"></div>
<div id="composer"></div>

<script>
  const composer = ComposerKit.create('#composer', {
    look: { theme: 'auto', accent: '#2E5BFF' },
    mentions: { files: [{ id: 'src/Field.tsx', label: 'Field.tsx', desc: 'src' }] },
    skills: [{ id: 'review', desc: 'Review the diff' }],
    model: {
      options: [
        { id: 'opus-5-5', label: 'Opus 5.5', provider: 'Anthropic', context: '1M' },
        { id: 'gpt-5', label: 'GPT-5', provider: 'OpenAI', context: '400K' },
      ],
      effort: ['low', 'medium', 'high'],
    },
    runFor: 0, // your backend decides when a turn ends
  });

  // the conversation above it: each send becomes a turn, and your agent's steps stream in
  const thread = ComposerKit.thread('#thread', { theme: 'auto' });
  thread.bind(composer, async payload => {
    const turn = thread.agent({ label: 'Opus 5.5', model: 'Opus 5.5' });
    await turn.think(1200);
    await turn.tool({ kind: 'read', target: 'src/Field.tsx', body: { start: 112, lines: source } });
    await turn.say('Found it. `removeToken` detaches the node the caret was in.');
    turn.done();
    composer.finish(); // the queue drains into the thread
  });

</script>
```

In React, create it in an effect and destroy it on unmount:

```jsx
import { useEffect, useRef } from 'react';

// ComposerKit is the global from composer-kit.js
function Composer(props) {
  const ref = useRef(null);
  useEffect(() => {
    const c = ComposerKit.create(ref.current, props.config);
    c.on('submit', props.onSubmit);
    return () => c.destroy();
  }, []);
  return <div ref={ref} />;
}
```

What your app receives on send:

```js
{
  version: 1,
  text: '/review @Field.tsx drops a key after a paste',
  tokens: [{ kind: 'skill', id: 'review', range: [0, 7] }, { kind: 'file', id: 'src/Field.tsx', range: [8, 18] }],
  attachments: [{ kind: 'log', name: 'Pasted log', size: '214 lines' }],
  mode: 'send',
  skill: { id: 'review' },
  model: { id: 'opus-5-5', effort: 'medium' },
  context: { repo: 'composer-kit', branch: 'main' },
  connectors: ['github', 'linear'],
}
```

## Customise

Every key is optional. Anything you leave out keeps the default, and `false` removes a part.

| Key | What it sets |
|---|---|
| `look.theme` | `'light'`, `'dark'` or `'auto'` |
| `look.accent` | Accent colour for tokens and progress |
| `look.send` | `'inline'` (end of the model row), `'notch'` (cut into the corner) or `'round'` |
| `look.density` | `'regular'` or `'compact'` |
| `look.radius` | Corner radius of the shell in px; inner parts step down from it |
| `look.glass` | 0 to 1: how much the shell and menus frost what is behind them |
| `look.depth` | 0 to 1: how deep the field, pickers and tray sit |
| `look.width`, `look.placeholder` | Width in px and the empty-field text |
| `triggers` | The mention and skill characters (`@` and `/` by default), or `false` |
| `mentions` | Files, and optionally agents and people, for `@` |
| `skills` | The list for `/` |
| `attachments` | Images, files, pasted logs (from N lines), screen recording, `maxMB`, and your `upload(file)` |
| `voice` | Tap to record or hold to talk; pass `transcribe(blob)` for your own speech-to-text |
| `model` | Options grouped by provider, `effort` levels, `search`, and `custom` endpoints |
| `queue` | While a turn runs, Enter queues follow-ups that can be edited, reordered, sent now or removed |
| `questions` | Lets `composer.ask()` dock a question card above the input |
| `context` | The context row's slots (repo and branch by default); a slot can depend on another |
| `plus` | The `+` menu: connectors with their status, and recent files |
| `onConnect` | Runs your sign-in when a connector needs one |
| `runFor` | How long a demo turn runs; `0` means you end it with `finish()` or `setBusy(false)` |

The playground writes this config for you.

## States

Each edge case has its own state, set from your app:

- `setBusy(on)`, `finish()`, `stop()`: a turn is running; follow-ups queue
- `ask(questions)`: numbered options, typed answers, Skip, and paging, resolving with the answers
- `setOffline(on)`: messages wait and send when you are back
- `limit(seconds)`: rate limited, with a countdown
- `setDisabled(on, reason)`: paused, with the draft kept
- failed uploads offer Retry and hold send; files over `maxMB` say so; long text fades at the scroll edge; a full attachment row ends on a whole tile with a count of the rest

## The thread

`ComposerKit.thread(host)` draws the conversation in the composer's own material:

- **Your turns** sit in a sunken well. A message that waited in the queue says "From the queue", and one sent mid-turn says "Sent while it works".
- **Replies** stream a word at a time; `code` and **bold** arrive whole.
- **Tool calls** (read, edit, run, search) run in an inset band, then say what they did. Click one to open its code, diff or output.
- **Diffs** show the file, the line numbers and the counts.
- **Questions** are numbered cards answered in place, by click or digit key. Each card folds down to the answer.
- **Failures** say what went wrong and that nothing changed, with Retry.
- **Scrolling**: read further up and it stays put, and a black circle takes you back to the latest message.

## The Captain and its swarm

Set `captain` and the composer sends to a lead instead of one agent. A Captain control sits by the model picker: who leads (the Captain or one agent), the swarm size (6, 12 or 24), autonomy (ask me, on risk, full send), a budget cap, and which kinds of agent it may use. The payload carries all of it, and a meter by the model picker shows tokens and spend.

```js
const composer = ComposerKit.create('#composer', { captain: { size: 12, autonomy: 'risk', budget: 2 }, meter: {} });
thread.bind(composer, async (p) => {
  const cap = thread.agent({ label: 'Captain', type: 'captain' });
  await cap.reason('Settings is nine screens on one token file…');       // streams dimmed, folds to "Thought for 3s"
  await cap.plan([{ title: 'Move every colour to tokens', type: 'build', agents: [{ id: 'agent-1', type: 'build' }] }]);
  await cap.swarm();                                                        // agents start in a ripple, work, finish, fail and retry
  await cap.merge({ text: 'Merging 12 results.', conflict });               // two agents disagree: one question for you
  cap.done(); composer.finish();
});
```

- **States**: the Captain thinks, plans, delegates, waits on agents, reviews, merges and finishes, each with its own small pixel motion, not a spinner.
- **The board**: each task is a lane of agent cells with the agent's mark. Cells pulse while they work and settle with a check, a cross or a retry, and the header keeps a live count ("14 working · 6 done · 1 failed, retrying"). Click an agent to read its log in the lane.
- **Density**: `calm` (small dots), `standard`, or `mission` (a dark, mono board) for 24 agents at a glance.
- **Routing**: a message sent while the swarm runs goes to the Captain, which hands it to an agent; `@agent-3` reaches one agent and `@swarm` all of them.
- **Two agents at once**: `thread.pair(a, b)` runs two turns side by side, and `thread.handoff(from, to, text)` passes the work on.
- **At scale**: past 64 agents the board stops drawing a button per agent and paints each lane on one canvas. Only lanes on screen repaint, the counts carry the overview, and a click or the arrow keys plus Enter open any one agent. Measured on a 2-vCPU box in headless Chromium with no GPU, 1,000 agents cost 3.4 ms of main-thread work per frame (0.8 ms of it script) and ran at 47.5 fps. The same box runs 24 agents at 56.5 fps, so its software raster is the ceiling there. One button per agent at 1,000 costs 18.6 ms a frame and 9,140 DOM nodes; the canvas board uses 150.

Your app runs the agents; the kit draws them. Everything in the playground's swarm is scripted demo data.

## Every state, as a fixture

The playground's state picker (and `?state=` in the URL) shows any of twelve states, scripted: empty, thinking, planning, delegating, waiting on agents, reviewing, done, error and retry, queued, question, conflict, offline. Try `index.html?state=conflict`.

## Keyboard

Enter or ⌘Enter sends. ↑ in an empty field brings back your last message. Esc stops a running turn. Every control works from the keyboard: Tab reaches the field and then the toolbar, menus take arrows and Enter, the Captain panel takes Tab and Escape, a digit answers a question, and focus returns to the control that opened a menu. A pasted link becomes a card (GitHub PRs and Linear issues read their own titles; pass `unfurl` to fill it yourself), and a dropped text file shows its first line.

## Phones

At 560px and under:

- the model picker, the Captain control, the + menu and the context pickers open as bottom sheets;
- every control, row and answer is at least 44px;
- the playground's panel becomes a sheet that never grows past the screen.

The full API, events and keyboard behaviour are in [kit/README.md](kit/README.md).

## Logos

Provider and app logos come from each company's brand assets or Simple Icons. Sources are listed in [kit/BRANDS.md](kit/BRANDS.md). The marks belong to their owners.

## License

MIT. See [LICENSE](LICENSE).
