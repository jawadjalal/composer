# Captain on create-t3-app

The Captain family in a fresh `create-t3-app` (Next.js App Router, Tailwind v4):

- the [composer](https://github.com/jawadjalal/composer), where you ask;
- the [transcript](https://github.com/jawadjalal/transcript), which draws the Captain's plan, swarm and tests as blocks;
- a [loader](https://github.com/jawadjalal/loaders), the Captain's thinking state until the first token.

Each was installed from its own shadcn registry, and all three read the same `--captain-*` tokens.

```bash
npm ci
npm run dev
```

Open http://localhost:3000, ask for something, approve the plan, and watch the swarm.

## Live or replayed

- **With `MORPH_API_KEY`** (copy `.env.example` to `.env`): the Captain is DeepSeek V4.1 Flash on Morph, streaming through the AI SDK, with reasoning off so the first token arrives in about 0.4 s. The model picker switches to Kimi K3.1.
- **Without a key:** the route replays `src/server/recorded-run.json`. That is one real Morph run, every stream part with the time it arrived. The streamText loop, the tools and the UI are live; only the model's output is played back, so it answers the recorded prompt whatever you type. The page says when it is replaying.

The agents in the swarm are simulated in both modes (`src/server/captain-tools.ts`); the plan, the tool calls and the replies are the model's.

## How it was made

```bash
npx create-t3-app@7.40.0 t3 --CI --tailwind --appRouter --noGit
cd t3
npx shadcn@latest add https://jawadjalal.com/composer/r/composer.json
npx shadcn@latest add https://captain-transcript.vercel.app/r/captain-transcript.json
npx shadcn@latest add https://captain-loaders.vercel.app/r/thinking.json
npm i ai @ai-sdk/react @ai-sdk/openai-compatible zod
```

Then:

- `src/app/api/chat/route.ts`: `streamText` with the Captain's tools, to Morph or the replay.
- `src/app/_components/chat.tsx`: `useChat()`; the transcript reads `fromUIMessages(messages)` and the composer spreads `fromChat(chat)`.
- `src/server/captain-tools.ts`: plan, choice, swarm and tests, from the transcript's example. The system prompt sizes the plan to the swarm you set in the composer's Captain control.

CI runs this example from a clean clone on every pull request: a cold install, the registry install, `next build`, one streamed reply, and the whole run in a browser with axe.
