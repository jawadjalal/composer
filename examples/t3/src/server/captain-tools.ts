import { tool } from "ai";
import { z } from "zod";

// The Captain's tools, from the transcript's T3 example (github.com/jawadjalal/transcript, MIT).
// Tools named after transcript blocks draw as those blocks. `plan` and `choice` have no execute, so they wait for
// the person; `swarm` and `tests` stream their progress (async generator execute), so the cells fill live.
// The agents are simulated: the model, the streaming and the tool calls are real.

const agentType = z.enum(["build", "tests", "review", "design", "research", "security", "docs", "ship"]);
const lane = z.object({ title: z.string(), type: agentType, agents: z.number().int().min(1).max(6) });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const tools = {
  plan: tool({
    description: "Show the plan before any work starts. The person can reorder, edit and approve it. Call this first for any task.",
    inputSchema: z.object({ title: z.string(), steps: z.array(lane).min(2).max(7) }),
  }),
  choice: tool({
    description: "Ask the person to pick one option, when a decision is theirs to make.",
    inputSchema: z.object({
      question: z.string(),
      options: z.array(z.object({ id: z.string(), label: z.string(), detail: z.string().optional() })).min(2).max(4),
    }),
  }),
  swarm: tool({
    description: "Run the approved plan: one lane per step, its agents working in parallel. Call it after the plan is approved.",
    inputSchema: z.object({ lanes: z.array(lane).min(1).max(7) }),
    async *execute({ lanes }) {
      const all = lanes.map((l, i) => ({
        id: `l${i}`,
        title: l.title,
        agents: Array.from({ length: l.agents }, (_, j) => ({ id: `${l.type}-${String(i * 6 + j + 1).padStart(2, "0")}`, type: l.type, state: "queued" as string, ms: 0 })),
      }));
      const flat = all.flatMap((l) => l.agents);
      const snap = () => ({ lanes: all.map((l) => ({ ...l, agents: l.agents.map((a) => ({ ...a })) })) });
      for (let t = 0; t < 10; t++) {
        flat.forEach((a, k) => {
          if (a.state === "queued" && t >= k % 3) a.state = "working";
          else if (a.state === "working" && t >= 3 + (k % 5)) a.state = "done";
          if (a.state !== "queued") a.ms += 4000;
        });
        yield snap();
        if (flat.every((a) => a.state === "done")) break;
        await wait(450);
      }
      flat.forEach((a) => (a.state = "done"));
      // the last value yielded is the tool's output
      yield snap();
    },
  }),
  tests: tool({
    description: "Run the test suite after the swarm is done.",
    inputSchema: z.object({ suite: z.string() }),
    async *execute() {
      const n = 96;
      for (let k = 16; k < n; k += 16) {
        yield { passed: k, failed: 0, skipped: 0, cases: "p".repeat(k) + "r".repeat(n - k), ms: null };
        await wait(250);
      }
      yield { passed: n - 2, failed: 0, skipped: 2, cases: "p".repeat(40) + "s" + "p".repeat(40) + "s" + "p".repeat(14), ms: 4810 };
    },
  }),
};

const BASE = `You are the Captain, an orchestrator that runs coding agents. For any task:
1. Call plan with 3 to 6 steps. Each step has an agent type (build, tests, review, design, research, security, docs, ship) and 1 to 4 agents.
2. When plan returns {"action":"approve","value":steps}, say one short sentence, then call swarm with those steps as lanes, in that order.
3. When swarm returns, call tests.
4. Then reply in two or three plain sentences: what changed and what to check. No headings, no lists.
If the person asks a question that needs no work, answer in two sentences without tools. Keep every message short.`;

/** The system prompt, sized to the swarm the person set in the composer's Captain control. */
export function system(captain?: { enabled?: boolean; size?: number }) {
  if (!captain) return BASE;
  if (!captain.enabled) return `${BASE}\nThe person turned the Captain off: plan 2 or 3 steps with 1 agent each.`;
  const n = Math.min(36, Math.max(1, Math.round(captain.size ?? 12)));
  return `${BASE}\nThe person set the Captain's swarm to ${n} agents. Spread about that many across the plan's steps, at most 6 per step.`;
}
