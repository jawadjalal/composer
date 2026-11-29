import { createOpenAICompatible } from "@ai-sdk/openai-compatible";
import { convertToModelMessages, createUIMessageStreamResponse, isStepCount, streamText, toUIMessageStream, type UIMessage } from "ai";

import { env } from "~/env";
import { system, tools } from "~/server/captain-tools";
import { replayModel } from "~/server/replay-model";

export const maxDuration = 60;

// the models the picker offers (chat.tsx); anything else from the client falls back to the default
const MODELS = new Set(["morph-dsv41flash-1017", "morph-kimik31"]);

type Body = {
  messages: UIMessage[];
  model?: string;
  captain?: { enabled?: boolean; size?: number };
};

function model(id?: string) {
  if (!env.MORPH_API_KEY) return replayModel;
  const morph = createOpenAICompatible({
    name: "morph",
    baseURL: "https://api.morphllm.com/v1",
    apiKey: env.MORPH_API_KEY,
    // reasoning off: the first token arrives in about 0.4 s instead of about 2 s
    transformRequestBody: (b) => ({ ...b, reasoning: { enabled: false }, chat_template_kwargs: { thinking: false, enable_thinking: false } }),
  });
  return morph.chatModel(id && MODELS.has(id) ? id : (env.MORPH_MODEL ?? "morph-dsv41flash-1017"));
}

export async function POST(req: Request) {
  const body = (await req.json()) as Body;
  const result = streamText({
    model: model(body.model),
    // the composer sends no captain when it is switched off
    system: system(body.captain ?? { enabled: false }),
    messages: await convertToModelMessages(body.messages),
    tools,
    stopWhen: isStepCount(6),
  });
  return createUIMessageStreamResponse({ stream: toUIMessageStream({ stream: result.stream, originalMessages: body.messages }) });
}
