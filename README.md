# composer

The input box for agent apps, and the conversation above it. Mentions, skills, attachments, voice, a model picker with real provider logos, follow-ups that queue while the agent works, questions the agent can ask, connectors, and a designed state for every edge case. The thread streams replies, tool calls you can open, diffs, questions answered in place and failures with Retry. It works from a 360px phone, where every picker becomes a bottom sheet, to a wide desktop.

Live demo: https://jawadjalal.com/composer

One JS file, one CSS file, no dependencies. MIT.

![The composer: a skill, a file mention, a pasted log and screenshot, a branch switch and send, then the same in dark](media/composer-demo.gif)

![The thread above the composer: a read and a search, a diff, a failed test run with Retry](media/composer-transcript-thread.jpg)

Full quality: [composer-transcript-16x9.mp4](media/composer-transcript-16x9.mp4) (the thread, 16:9) · [composer-demo.mp4](media/composer-demo.mp4) · [playground-demo.mp4](media/playground-demo.mp4)

## Try it

Clone the repo and serve the folder, then open the playground:

```sh
git clone https://github.com/jawadjalal/composer
cd composer
npx serve .
```

`index.html` is the playground. Shape the composer in the panel (look, parts, lists), put it into each state from the row under it (working, questions, offline, rate limited, failed upload, too large, many files, long text, paused), then copy the code for HTML or React. `demo.html` shows it on an app screen.

![Someone using the playground: theme, accent, radius and glass, voice and the context row, connectors, the model picker, then copy code](media/playground-demo.gif)

## Install

Copy `kit/composer-kit.js` and `kit/composer-kit.css` into your project, or load them from jsDelivr:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/jawadjalal/composer@main/kit/composer-kit.css">
<script src="https://cdn.jsdelivr.net/gh/jawadjalal/composer@main/kit/composer-kit.js"></script>
```

It is not on npm yet. Types are in `kit/composer-kit.d.ts`.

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

## Phones

At 560px and under:

- the model picker, the + menu and the context pickers open as bottom sheets;
- every control, row and answer is at least 44px;
- the playground's panel becomes a sheet that never grows past the screen.

The full API, events and keyboard behaviour are in [kit/README.md](kit/README.md).

## Logos

Provider and app logos come from each company's brand assets or Simple Icons. Sources are listed in [kit/BRANDS.md](kit/BRANDS.md). The marks belong to their owners.

## License

MIT. See [LICENSE](LICENSE).
