"use client";

import { useChat } from "@ai-sdk/react";

import { CaptainComposer } from "~/components/captain-composer";
import { fromChat } from "~/components/captain-composer-ai-sdk";
import type { MentionItem, ModelOption } from "~/components/captain-composer-types";

const models: ModelOption[] = [
  { id: "morph-dsv41flash-1017", label: "DeepSeek V4 Flash", description: "fast", brand: "deepseek" },
  { id: "morph-kimik31", label: "Kimi K3.1", description: "deep", brand: "kimi" },
];

const agents: MentionItem[] = [
  { id: "agent-1", label: "agent-1", kind: "agent", type: "build", description: "builds the feature" },
  { id: "agent-2", label: "agent-2", kind: "agent", type: "tests", description: "writes the tests" },
  { id: "agent-3", label: "agent-3", kind: "agent", type: "review", description: "reviews the diff" },
];

const skills: MentionItem[] = [
  { id: "plan", label: "plan", kind: "skill", description: "write a plan before any code" },
  { id: "review", label: "review", kind: "skill", description: "review the open diff" },
];

export function Chat() {
  const chat = useChat();

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-2xl flex-col gap-6 px-4 py-10">
      <h1 className="text-[17px] font-medium text-[var(--captain-ink)]">Captain</h1>

      <div
        role="log"
        aria-label="Conversation"
        aria-live="polite"
        className="flex flex-1 flex-col gap-4 text-[14px] leading-relaxed"
      >
        {chat.messages.length === 0 && (
          <p className="text-[var(--captain-ink-3)]">
            Ask Captain for something. Type @ to mention an agent, / for a skill.
          </p>
        )}
        {chat.messages.map((m) => (
          <div
            key={m.id}
            className={
              m.role === "user"
                ? "self-end max-w-[85%] rounded-[var(--captain-radius-inner)] bg-[var(--captain-band)] px-3 py-2 text-[var(--captain-ink)]"
                : "max-w-[85%] text-[var(--captain-ink)]"
            }
          >
            {m.parts.map((p, i) => (p.type === "text" ? <span key={i}>{p.text}</span> : null))}
          </div>
        ))}
        {chat.error && <p className="text-[var(--captain-danger)]">The reply failed: {chat.error.message}</p>}
      </div>

      <div className="sticky bottom-4">
        <CaptainComposer
          {...fromChat(chat)}
          models={models}
          triggers={[
            { char: "@", items: agents },
            { char: "/", items: skills, startOnly: true },
          ]}
          agentLabel="Captain"
          footer="examples/t3 · main"
        />
      </div>
    </div>
  );
}
