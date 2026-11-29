# Captain composer on create-t3-app

A fresh `create-t3-app` project (Next.js App Router, Tailwind v4) with the Captain composer added from the shadcn registry and wired to the Vercel AI SDK.

```bash
npm ci
npm run dev
```

Open http://localhost:3000 and send a message. With no key, the chat route streams a scripted reply. To stream from a model, copy `.env.example` to `.env` and set `MORPH_API_KEY`.

## How it was made

```bash
npx create-t3-app@7.40.0 t3 --CI --tailwind --appRouter --noGit
cd t3
npx shadcn@2.7.0 add https://jawadjalal.com/composer/r/composer.json
npm i ai @ai-sdk/react @ai-sdk/openai-compatible
```

Then three files:

- `src/app/api/chat/route.ts`: `streamText` to Morph, or a scripted `createUIMessageStream` when there is no key.
- `src/app/_components/chat.tsx`: `useChat()`, a `role="log"` transcript, and `<CaptainComposer {...fromChat(chat)} />`.
- `src/styles/globals.css`: points `--captain-font` at the font `next/font` loaded.

CI runs this example from a clean clone on every pull request and records the time to the first streamed reply.
