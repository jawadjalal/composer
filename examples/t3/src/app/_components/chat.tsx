"use client";

import { useChat } from "@ai-sdk/react";
import { lastAssistantMessageIsCompleteWithToolCalls } from "ai";
import { useMemo, useState } from "react";

import { CaptainComposer } from "~/components/captain-composer";
import { fromChat } from "~/components/captain-composer-ai-sdk";
import { DEFAULT_CAPTAIN } from "~/components/captain-composer-core";
import { deepseek } from "~/components/captain-composer-brands";
import type { MentionItem, ModelOption } from "~/components/captain-composer-types";
import { CaptainMark, CaptainTranscript } from "~/components/captain-transcript";
import { fromUIMessages, toolOutputFor } from "~/components/captain-transcript-ai-sdk";
import { Thinking } from "~/components/loaders/thinking";

const models: ModelOption[] = [
  { id: "morph-dsv41flash-1017", label: "DeepSeek V4.1 Flash", description: "fast", brand: "deepseek" },
  { id: "morph-kimik31", label: "Kimi K3.1", description: "deep" },
];

const agents: MentionItem[] = [
  { id: "build", label: "build", kind: "agent", type: "build", description: "writes the code" },
  { id: "design", label: "design", kind: "agent", type: "design", description: "shapes the screens" },
  { id: "tests", label: "tests", kind: "agent", type: "tests", description: "writes and runs the tests" },
  { id: "review", label: "review", kind: "agent", type: "review", description: "reviews the diff" },
  { id: "security", label: "security", kind: "agent", type: "security", description: "checks auth and secrets" },
];

const skills: MentionItem[] = [
  { id: "plan", label: "plan", kind: "skill", description: "plan before any code" },
  { id: "review", label: "review", kind: "skill", description: "review the open diff" },
];

export function Chat({ live, example }: { live: boolean; example: string }) {
  const chat = useChat({ sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithToolCalls });
  const [draft, setDraft] = useState("");
  const view = useMemo(() => fromUIMessages(chat.messages, { status: chat.status }), [chat.messages, chat.status]);

  return (
    <div className="captain-page">
      <header className="captain-top">
        <CaptainMark s={20} />
        <h1>Captain</h1>
        <span className="captain-mode">{live ? "DeepSeek on Morph, live" : "Replaying a recorded Morph run. Set MORPH_API_KEY to go live."}</span>
      </header>

      <main className="captain-thread">
        <CaptainTranscript
          messages={view}
          onAction={(e) => {
            const out = toolOutputFor(e, chat.messages);
            if (out) void chat.addToolOutput(out as Parameters<typeof chat.addToolOutput>[0]);
          }}
          empty={
            <div className="captain-empty">
              <CaptainMark s={44} />
              <p>Tell the Captain what to build. It plans, you approve, a swarm does the work.</p>
              <button type="button" onClick={() => setDraft(example)}>{example}</button>
            </div>
          }
        />
      </main>

      <section className="captain-dock" aria-label="Ask the Captain">
        <CaptainComposer
          {...fromChat(chat)}
          value={draft}
          onValueChange={setDraft}
          models={models}
          brands={[deepseek]}
          triggers={[
            { char: "@", items: agents },
            { char: "/", items: skills, startOnly: true },
          ]}
          agentLabel="Captain"
          defaultCaptain={{ ...DEFAULT_CAPTAIN, size: 24 }}
          thinking={<><Thinking size={18} label="Thinking" />Thinking</>}
          footer={chat.error ? <span className="captain-error">The reply failed: {chat.error.message}</span> : "examples/t3 · main"}
        />
      </section>
    </div>
  );
}
