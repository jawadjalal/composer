import { MockLanguageModelV4 } from "ai/test";

import run from "./recorded-run.json";

// Without MORPH_API_KEY, the Captain replays one real Morph run (recorded-run.json: morph-dsv41flash-1017, every
// stream part with the time it arrived). The streamText loop, the tools and the UI are live; only the model's
// output is played back. It answers the recorded prompt whatever you type, and the page says it is a replay.

type Part = Record<string, unknown> & { type: string };
type Recorded = { t: number; c: Part };
const calls = run.calls as unknown as Recorded[][];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

/** Which recorded call answers this prompt: count the tool results the conversation already has. */
function step(prompt: Array<{ role: string; content: unknown }>) {
  const done = new Set<string>();
  let approved: unknown = null;
  // only this turn counts: the tool results after the person's last message
  const from = prompt.map((m) => m.role).lastIndexOf("user");
  for (const m of prompt.slice(from + 1)) {
    if (m.role !== "tool" || !Array.isArray(m.content)) continue;
    for (const p of m.content as Array<{ type: string; toolName?: string; output?: { value?: unknown } }>) {
      if (p.type !== "tool-result" || !p.toolName) continue;
      done.add(p.toolName);
      if (p.toolName === "plan") approved = (p.output?.value as { value?: unknown } | undefined)?.value ?? null;
    }
  }
  const i = !done.has("plan") ? 0 : !done.has("swarm") ? 1 : !done.has("tests") ? 2 : 3;
  return { i, approved };
}

function replay(parts: Recorded[], approved: unknown) {
  // fresh ids per request, so a second run in the same chat doesn't collide with the first
  const tag = Date.now().toString(36);
  const fix = (c: Part): Part => {
    const out: Part = { ...c };
    if (typeof out.id === "string") out.id = `${out.id}-${tag}`;
    if (typeof out.toolCallId === "string") out.toolCallId = `${out.toolCallId}-${tag}`;
    if (out.type === "response-metadata" && typeof out.timestamp === "string") out.timestamp = new Date(out.timestamp);
    // the swarm runs the plan as approved: if the person reordered or edited steps, those are the lanes
    if (out.type === "tool-call" && out.toolName === "swarm" && Array.isArray(approved)) out.input = JSON.stringify({ lanes: approved });
    return out;
  };
  return new ReadableStream<Part>({
    async start(ctl) {
      let at = 0;
      for (const p of parts) {
        await sleep(p.t - at);
        at = p.t;
        ctl.enqueue(fix(p.c));
      }
      ctl.close();
    },
  });
}

export const replayModel = new MockLanguageModelV4({
  provider: "morph-replay",
  modelId: run.model,
  doStream: async (options) => {
    const { i, approved } = step(options.prompt as never);
    return { stream: replay(calls[i] ?? [], approved) as never };
  },
});

export const recordedPrompt = run.prompt;
