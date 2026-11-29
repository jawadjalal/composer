import { StrictMode, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { CaptainComposer, type ComposerMessage, type ComposerStatus } from '../src';

const q = new URLSearchParams(location.search);
if (q.get('dark')) document.documentElement.classList.add('dark');
if (q.get('rtl')) document.documentElement.dir = 'rtl';

const MODELS = [
  { id: 'opus-5-5', label: 'Opus 5.5', description: 'medium' },
  { id: 'sonnet-5-5', label: 'Sonnet 5.5', description: 'fast' },
  { id: 'gpt-5', label: 'GPT-5', brand: 'openai' },
  { id: 'gemini-3', label: 'Gemini 3 Pro', brand: 'gemini' },
];
const TRIGGERS = [
  { char: '@', items: [
    { id: 'swarm', label: 'swarm', kind: 'agent' as const, type: 'captain', description: 'Every agent' },
    { id: 'agent-1', label: 'agent-1', kind: 'agent' as const, type: 'build', description: 'Move every colour to tokens' },
    { id: 'agent-3', label: 'agent-3', kind: 'agent' as const, type: 'design', description: 'Dark pass on settings' },
    { id: 'agent-7', label: 'agent-7', kind: 'agent' as const, type: 'tests', description: 'Screenshot tests' },
    { id: 'src/Field.tsx', label: 'Field.tsx', kind: 'file' as const, description: 'src' },
  ] },
  { char: '/', startOnly: true, items: [
    { id: 'plan', label: 'plan', kind: 'skill' as const, description: 'Write a plan before touching code' },
    { id: 'review', label: 'review', kind: 'skill' as const, description: 'Review the diff against the house rules' },
  ] },
];
const REPLY = 'Here is the plan: five lanes across twelve agents. Tokens first, then the nine screens, screenshot tests per screen, a contrast audit and the docs.';

type Msg = { role: 'user' | 'assistant'; text: string };

/** A scripted chat with the same shape as useChat(): status, send, stop. No model is called. */
function App() {
  const [status, setStatus] = useState<ComposerStatus>(q.get('state') === 'busy' ? 'streaming' : 'ready');
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [usage, setUsage] = useState({ tokens: 0, usd: 0 });
  const timer = useRef<ReturnType<typeof setInterval>>(undefined);
  const stop = () => { clearInterval(timer.current); setStatus('ready'); };
  const send = (m: ComposerMessage) => {
    setMsgs(x => [...x, { role: 'user', text: m.text || `${m.attachments.length} file(s)` }, { role: 'assistant', text: '' }]);
    setStatus('submitted');
    let i = 0;
    setTimeout(() => {
      setStatus('streaming');
      timer.current = setInterval(() => {
        i += 3;
        setMsgs(x => { const y = x.slice(); y[y.length - 1] = { role: 'assistant', text: REPLY.slice(0, i) }; return y; });
        setUsage(u => ({ tokens: u.tokens + 140, usd: u.usd + .002 }));
        if (i >= REPLY.length) stop();
      }, 30);
    }, 500);
  };
  return (
    <main>
      <h1>Captain composer</h1>
      <p className="lede">Scripted demo data. No model is called.</p>
      <div className="log" role="log" aria-label="Conversation" aria-live="polite">
        {msgs.map((m, i) => <div key={i} className={m.role === 'user' ? 'u' : 'a'}>{m.role === 'assistant' && <b>Captain </b>}{m.text}</div>)}
      </div>
      <CaptainComposer models={MODELS} triggers={TRIGGERS} status={status} onSubmit={send} onStop={stop} agentLabel="Captain"
        defaultCaptain={{ enabled: true, size: 12, autonomy: 'risk', budget: 2, types: ['build', 'design', 'tests', 'review', 'docs'] }}
        usage={usage.tokens ? usage : undefined} footer={<><span>composer</span><span>main</span></>} />
    </main>
  );
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
