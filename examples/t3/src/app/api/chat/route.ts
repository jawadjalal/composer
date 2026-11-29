import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import {
  convertToModelMessages,
  createUIMessageStream,
  createUIMessageStreamResponse,
  streamText,
  toUIMessageStream,
  type UIMessage,
} from "ai";

import { env } from "~/env";

export const maxDuration = 60;

// the models the picker offers (chat.tsx); anything else from the client falls back to the default
const MODELS = new Set(["morph-dsv41flash-1017", "morph-kimik31"]);

type Body = {
  messages: UIMessage[];
  model?: string;
  captain?: { enabled?: boolean; size?: number; autonomy?: string };
};

const system =
  "You are Captain, the lead of a swarm of coding agents. Answer in short, plain sentences. When a task needs several agents, say which ones you would send and why.";

/** Without a Morph key the route streams a scripted reply, so the example runs with no secrets. */
function scripted(body: Body) {
  const last = body.messages.at(-1);
  const asked =
    last?.parts
      .map((p) => (p.type === "text" ? p.text : ""))
      .join(" ")
      .trim() ?? "";
  const swarm = body.captain?.enabled ? (body.captain.size ?? 1) : 1;
  const reply =
    `On it. You asked: "${asked.slice(0, 120)}". ` +
    (swarm > 1
      ? `I am splitting this across ${swarm} agents: one plans, the rest build and test in parallel, and I review before anything merges. `
      : "I will take this one myself, start to finish. ") +
    `Model: ${body.model ?? "default"}. This reply is scripted; set MORPH_API_KEY to stream a real one.`;

  return createUIMessageStreamResponse({
    stream: createUIMessageStream({
      async execute({ writer }) {
        const id = "reply";
        writer.write({ type: "start" });
        writer.write({ type: "text-start", id });
        for (const word of reply.split(/(?<= )/)) {
          writer.write({ type: "text-delta", id, delta: word });
          await new Promise((r) => setTimeout(r, 25));
        }
        writer.write({ type: "text-end", id });
        writer.write({ type: "finish" });
      },
    }),
  });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Body;
  if (!env.MORPH_API_KEY) return scripted(body);

  const morph = createOpenAICompatible({
    name: "morph",
    baseURL: "https://api.morphllm.com/v1",
    apiKey: env.MORPH_API_KEY,
  });
  const result = streamText({
    model: morph.chatModel(
      body.model && MODELS.has(body.model) ? body.model : (env.MORPH_MODEL ?? "morph-dsv41flash-1017"),
    ),
    system,
    messages: await convertToModelMessages(body.messages),
  });
  return createUIMessageStreamResponse({
    stream: toUIMessageStream({ stream: result.stream }),
  });
}
