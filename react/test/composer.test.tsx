import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { useState } from 'react';
import { renderToString } from 'react-dom/server';
import { claude } from '../src/captain-composer-brands';
import { describe, expect, it, vi } from 'vitest';
import { CaptainComposer, Composer, fromChat, type ComposerMessage, type ComposerStatus, type RootProps } from '../src';

const MODELS = [
  { id: 'opus', label: 'Opus 5.5', description: 'medium' },
  { id: 'sonnet', label: 'Sonnet 5.5' },
  { id: 'gpt', label: 'GPT-5', brand: 'openai' },
];
const TRIGGERS = [
  { char: '@', items: [{ id: 'agent-1', label: 'agent-1', kind: 'agent' as const, type: 'build', description: 'Build' }, { id: 'agent-2', label: 'agent-2', kind: 'agent' as const, type: 'review' }] },
  { char: '/', startOnly: true, items: [{ id: 'review', label: 'review', kind: 'skill' as const, description: 'Review the diff' }] },
];

function setup(props: Partial<RootProps> = {}) {
  const onSubmit = vi.fn<(m: ComposerMessage) => void>();
  const onStop = vi.fn();
  const user = userEvent.setup();
  const r = render(<CaptainComposer models={MODELS} triggers={TRIGGERS} defaultCaptain={{ enabled: true, size: 12, autonomy: 'risk', budget: 2, types: ['build', 'review'] }}
    onSubmit={onSubmit} onStop={onStop} {...props} />);
  const input = screen.getByRole('textbox', { name: 'Message' });
  return { ...r, user, input, onSubmit, onStop };
}

async function noViolations(node: Element) {
  // color-contrast needs real layout, so the Playwright suite checks it in a browser.
  // region is a page rule (content belongs in landmarks); the bare test render has no page around it.
  const r = await axe.run(node, { rules: { 'color-contrast': { enabled: false }, region: { enabled: false } } });
  expect(r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`)).toEqual([]);
}

describe('sending', () => {
  it('sends the Captain settings it shows when none are passed', async () => {
    const onSubmit = vi.fn<(m: ComposerMessage) => void>();
    const user = userEvent.setup();
    render(<CaptainComposer models={MODELS} onSubmit={onSubmit} />);
    expect(screen.getByRole('button', { name: /Captain, swarm of 12/ })).toBeInTheDocument();
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'go{Enter}');
    expect(onSubmit.mock.calls[0]![0].captain).toMatchObject({ enabled: true, size: 12 });
  });

  it('sends no Captain settings when the control is hidden', async () => {
    const onSubmit = vi.fn<(m: ComposerMessage) => void>();
    const user = userEvent.setup();
    render(<CaptainComposer models={MODELS} onSubmit={onSubmit} noCaptain />);
    await user.type(screen.getByRole('textbox', { name: 'Message' }), 'go{Enter}');
    expect(onSubmit.mock.calls[0]![0].captain).toBeUndefined();
  });

  it('sends on Enter with the text, model and Captain settings', async () => {
    const { user, input, onSubmit } = setup();
    await user.type(input, 'Ship dark mode{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ text: 'Ship dark mode', model: 'opus', captain: { enabled: true, size: 12 } });
    expect(input).toHaveValue('');
  });
  it('makes a new line on Shift+Enter and sends nothing empty', async () => {
    const { user, input, onSubmit } = setup();
    await user.type(input, '{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    await user.type(input, 'a{Shift>}{Enter}{/Shift}b');
    expect(input).toHaveValue('a\nb');
  });
  it('brings back the last message with ArrowUp on an empty field', async () => {
    const { user, input } = setup();
    await user.type(input, 'first{Enter}');
    await user.keyboard('{ArrowUp}');
    expect(input).toHaveValue('first');
  });
  it('works controlled', async () => {
    function Controlled() {
      const [v, setV] = useState('preset');
      return <><CaptainComposer value={v} onValueChange={setV} /><output data-testid="mirror">{v}</output></>;
    }
    const user = userEvent.setup();
    render(<Controlled />);
    await user.type(screen.getByRole('textbox'), '!');
    expect(screen.getByTestId('mirror')).toHaveTextContent('preset!');
  });
  it('disables the send button until there is something to send', async () => {
    const { user, input } = setup();
    const send = screen.getByRole('button', { name: 'Send' });
    expect(send).toBeDisabled();
    await user.type(input, 'x');
    expect(send).toBeEnabled();
  });
});

describe('the @ and / menu', () => {
  it('opens a listbox, moves with arrows and inserts the mention', async () => {
    const { user, input, onSubmit } = setup();
    await user.type(input, 'ask @ag');
    const list = screen.getByRole('listbox', { name: 'Mentions' });
    expect(within(list).getAllByRole('option')).toHaveLength(2);
    expect(input).toHaveAttribute('aria-controls', list.id);
    await user.keyboard('{ArrowDown}');
    const active = within(list).getAllByRole('option')[1];
    expect(active).toHaveAttribute('aria-selected', 'true');
    expect(input).toHaveAttribute('aria-activedescendant', active!.id);
    await user.keyboard('{Enter}');
    expect(input).toHaveValue('ask @agent-2 ');
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.type(input, 'go{Enter}');
    expect(onSubmit.mock.calls[0]![0].mentions).toEqual([{ id: 'agent-2', label: 'agent-2', kind: 'agent', trigger: '@' }]);
  });
  it('closes on Escape without sending, and stays closed for that mention', async () => {
    const { user, input, onSubmit } = setup();
    await user.type(input, '@ag');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.type(input, 'e');
    expect(screen.queryByRole('listbox')).toBeNull();
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('draws a picked mention as a token, and Backspace removes it whole', async () => {
    const { user, input, container } = setup();
    await user.type(input, 'ask @age{ArrowDown}{Enter}');
    expect(input).toHaveValue('ask @agent-2 ');
    expect(container.querySelector('.cap-hl mark')).toHaveTextContent('@agent-2');
    await user.keyboard('{Backspace}');
    expect(container.querySelector('.cap-hl mark')).toHaveTextContent('@agent-2');
    await user.keyboard('{Backspace}');
    expect(input).toHaveValue('ask ');
    expect(container.querySelector('.cap-hl')).toBeNull();
  });
  it('stops marking a mention once its text is edited', async () => {
    const { user, input, container } = setup();
    await user.type(input, '@age{ArrowDown}{Enter}');
    // put the caret inside the token, after the pick's own caret move has landed
    await act(() => new Promise(r => setTimeout(r, 30)));
    (input as HTMLTextAreaElement).setSelectionRange(8, 8);
    await user.keyboard('x');
    expect(input).toHaveValue('@agent-2x ');
    expect(container.querySelector('.cap-hl mark')).toBeNull();
  });
  it('leaves a mention alone when Backspace is not right after the whole token', async () => {
    const { user, input } = setup();
    await user.type(input, '@age{ArrowDown}{Enter}');
    // let the pick's own caret move land first
    await act(() => new Promise(r => setTimeout(r, 30)));
    await user.keyboard('{Backspace}x{ArrowLeft}{Backspace}');
    expect(input).toHaveValue('@agent-x');
  });
  it('runs your onScroll as well as its own', () => {
    const onScroll = vi.fn();
    render(<Composer.Root><Composer.Input onScroll={onScroll} /></Composer.Root>);
    fireEvent.scroll(screen.getByRole('textbox'));
    expect(onScroll).toHaveBeenCalledTimes(1);
  });
  it('offers slash commands only at the start', async () => {
    const { user, input } = setup();
    await user.type(input, '/re');
    expect(screen.getByRole('listbox', { name: 'Commands' })).toBeInTheDocument();
  });
  it('has no axe violations with the menu open', async () => {
    const { user, input, container } = setup();
    await user.type(input, '@');
    await noViolations(container);
  });
});

describe('a running turn', () => {
  function Driven({ onSubmit }: { onSubmit: (m: ComposerMessage) => void }) {
    const [status, setStatus] = useState<ComposerStatus>('streaming');
    return <><CaptainComposer status={status} onSubmit={onSubmit} onStop={() => setStatus('ready')} /><button onClick={() => setStatus('ready')}>finish</button></>;
  }
  it('shows Stop, which stops; Escape stops too', async () => {
    const { user, input, onStop } = setup({ status: 'streaming' });
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onStop).toHaveBeenCalledTimes(1);
    input.focus(); await user.keyboard('{Escape}');
    expect(onStop).toHaveBeenCalledTimes(2);
  });
  it('queues what you send and sends it when the turn ends', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<Driven onSubmit={onSubmit} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'and add tests');
    expect(screen.getByRole('button', { name: 'Queue message' })).toBeEnabled();
    await user.keyboard('{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('list', { name: 'Queued, 1 waiting' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'finish' }));
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]![0]).toMatchObject({ text: 'and add tests', queued: true });
  });
  it('Stop does not send the queue; it waits', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<Driven onSubmit={onSubmit} />);
    await user.type(screen.getByRole('textbox'), 'and add tests{Enter}');
    await user.click(screen.getByRole('button', { name: 'Stop' }));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('list', { name: 'Queued, 1 waiting' })).toBeInTheDocument();
  });
  it('with the queue off, Enter during a turn keeps the draft', async () => {
    const { user, input, onSubmit } = setup({ status: 'streaming', queue: false });
    await user.type(input, 'fix the typo{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
    expect(input).toHaveValue('fix the typo');
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument();
  });
  it('holds the next message while a send is still settling, then sends it in order', async () => {
    let settle = () => {};
    const onSubmit = vi.fn((_m: ComposerMessage) => new Promise<void>(r => { settle = r; }));
    const user = userEvent.setup();
    render(<CaptainComposer onSubmit={onSubmit} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'analyse this{Enter}');
    await user.type(input, 'also X{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('list', { name: 'Queued, 1 waiting' })).toBeInTheDocument();
    await act(async () => { settle(); });
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(2));
    expect(onSubmit.mock.calls[1]![0]).toMatchObject({ text: 'also X', queued: true });
  });
  it('puts a message back when the send fails', async () => {
    const onSubmit = vi.fn((_m: ComposerMessage) => Promise.reject(new Error("offline")));
    const user = userEvent.setup();
    render(<CaptainComposer onSubmit={onSubmit} />);
    const input = screen.getByRole('textbox');
    await user.type(input, 'ship it{Enter}');
    await waitFor(() => expect(input).toHaveValue('ship it'));
  });
  it('announces the turn to screen readers', async () => {
    const { rerender } = render(<CaptainComposer status="ready" agentLabel="Captain" />);
    rerender(<CaptainComposer status="submitted" agentLabel="Captain" />);
    await waitFor(() => expect(screen.getByRole('status', { name: '' })).toHaveTextContent('Sent. Captain is thinking.'));
    rerender(<CaptainComposer status="streaming" agentLabel="Captain" />);
    await waitFor(() => expect(screen.getAllByRole('status')[0]).toHaveTextContent('Captain is responding.'));
    rerender(<CaptainComposer status="ready" agentLabel="Captain" />);
    await waitFor(() => expect(screen.getAllByRole('status')[0]).toHaveTextContent('Captain finished.'));
  });
});

describe('the model picker', () => {
  it('opens a listbox, picks with arrows and Enter, and returns focus', async () => {
    const onModelChange = vi.fn();
    const { user } = setup({ onModelChange });
    const btn = screen.getByRole('button', { name: 'Model: Opus 5.5' });
    await user.click(btn);
    const lb = screen.getByRole('listbox', { name: 'Model' });
    expect(lb).toHaveFocus();
    await noViolations(document.body);
    await user.keyboard('{ArrowDown}{Enter}');
    expect(onModelChange).toHaveBeenCalledWith('sonnet');
    expect(screen.queryByRole('listbox', { name: 'Model' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Model: Sonnet 5.5' })).toHaveFocus();
  });
  it('shows the real brand mark', () => {
    const { container } = setup();
    expect(container.querySelector('.cap-brand')).not.toBeNull();
  });
  it('shows only the marks you pass to the parts', () => {
    const models = [{ id: 'o', label: 'Opus 5.5' }];
    const { container, rerender } = render(<Composer.Root models={models}><Composer.ModelPicker /></Composer.Root>);
    expect(container.querySelector('.cap-brand')).toBeNull();
    rerender(<Composer.Root models={models} brands={[claude]}><Composer.ModelPicker /></Composer.Root>);
    expect(container.querySelector('.cap-brand')).not.toBeNull();
  });
});

describe('the Captain', () => {
  it('opens a dialog of radio groups and switches, keyboard only', async () => {
    const onCaptainChange = vi.fn();
    const { user } = setup({ onCaptainChange });
    await user.click(screen.getByRole('button', { name: 'Captain, swarm of 12' }));
    const dlg = screen.getByRole('dialog', { name: 'Captain' });
    await noViolations(document.body);
    const swarm = within(dlg).getByRole('radiogroup', { name: 'Swarm' });
    within(swarm).getByRole('radio', { name: '12' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onCaptainChange).toHaveBeenLastCalledWith(expect.objectContaining({ size: 24 }));
    expect(within(swarm).getByRole('radio', { name: '24' })).toHaveFocus();
    await user.click(within(dlg).getByRole('switch', { name: 'Tests' }));
    expect(onCaptainChange).toHaveBeenLastCalledWith(expect.objectContaining({ types: ['build', 'review', 'tests'] }));
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('button', { name: /Captain, swarm of/ })).toHaveFocus();
  });
});

describe('attachments', () => {
  it('takes pasted files, flags ones that are too big, and removes them', async () => {
    const { user, input, onSubmit } = setup({ maxFileSize: 1000 });
    const small = new File(['hi'], 'notes.md', { type: 'text/markdown' });
    const big = new File([new Uint8Array(5000)], 'video.mov', { type: 'video/quicktime' });
    input.focus();
    await user.paste({ files: [small, big], getData: () => '', types: ['Files'] } as unknown as DataTransfer);
    const list = screen.getByRole('list', { name: 'Attachments' });
    expect(within(list).getAllByRole('listitem')).toHaveLength(2);
    expect(within(list).getByText(/Too large/)).toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(onSubmit.mock.calls[0]![0].attachments.map((a: { name: string }) => a.name)).toEqual(['notes.md']);
    await user.click(screen.getByRole('button', { name: 'Remove video.mov' }));
    expect(screen.queryByRole('list', { name: 'Attachments' })).toBeNull();
  });
});

describe('feel', () => {
  it('shows your thinking indicator until the first token', () => {
    const { rerender } = render(<CaptainComposer status="submitted" thinking={<i data-testid="dots" />} />);
    expect(screen.getByTestId('dots')).toBeInTheDocument();
    rerender(<CaptainComposer status="streaming" thinking={<i data-testid="dots" />} />);
    expect(screen.queryByTestId('dots')).toBeNull();
  });
  it('lights up while a file is dragged over it', () => {
    const { container } = render(<CaptainComposer />);
    const root = container.querySelector('.cap-composer')!;
    fireEvent.dragEnter(root, { dataTransfer: { types: ['Files'] } });
    expect(root).toHaveAttribute('data-dragging');
    fireEvent.dragLeave(root, { dataTransfer: { types: ['Files'] } });
    expect(root).not.toHaveAttribute('data-dragging');
  });
  it('lets go of the drag even when your onDrop takes the files', () => {
    const onDrop = vi.fn((e: { preventDefault: () => void }) => e.preventDefault());
    const { container } = render(<CaptainComposer onDrop={onDrop} />);
    const root = container.querySelector('.cap-composer')!;
    const file = new File(['x'], 'a.txt', { type: 'text/plain' });
    fireEvent.dragEnter(root, { dataTransfer: { types: ['Files'] } });
    fireEvent.drop(root, { dataTransfer: { types: ['Files'], files: [file] } });
    expect(onDrop).toHaveBeenCalled();
    expect(root).not.toHaveAttribute('data-dragging');
    expect(screen.queryByRole('list', { name: 'Attachments' })).toBeNull();
  });
});

describe('paste and handlers', () => {
  it('keeps pasted text when the clipboard also carries an image (spreadsheets)', async () => {
    const { user, input } = setup();
    const png = new File(['x'], 'cells.png', { type: 'image/png' });
    input.focus();
    await user.paste({ files: [png], getData: (t: string) => (t === 'text/plain' || t === 'text' ? 'a\tb' : ''), types: ['text/plain', 'Files'] } as unknown as DataTransfer);
    expect(screen.queryByRole('list', { name: 'Attachments' })).toBeNull();
  });
  it('runs your onKeyDown and still sends on Enter', async () => {
    const onSubmit = vi.fn(), onKeyDown = vi.fn();
    const user = userEvent.setup();
    render(<Composer.Root onSubmit={onSubmit}><Composer.Input onKeyDown={onKeyDown} /><Composer.Send /></Composer.Root>);
    await user.type(screen.getByRole('textbox'), 'hi{Enter}');
    expect(onKeyDown).toHaveBeenCalled();
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
  it('shows the reason it is disabled', () => {
    render(<CaptainComposer disabled disabledReason="Out of credits" />);
    expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', 'Out of credits');
    expect(screen.getByRole('button', { name: 'Attach files' })).toBeDisabled();
  });
});

describe('axe, default states', () => {
  it('light, empty', async () => { const { container } = setup(); await noViolations(container); });
  it('dark, running, with a meter and a footer', async () => {
    const { container } = render(<div className="dark"><CaptainComposer status="streaming" usage={{ tokens: 96000, usd: .42 }} footer={<span>main</span>} defaultCaptain={{ enabled: true, size: 24, autonomy: 'full', budget: 2, types: ['build'] }} /></div>);
    await noViolations(container);
  });
  it('right to left', async () => { const { container } = render(<div dir="rtl"><CaptainComposer models={MODELS} /></div>); await noViolations(container); });
});

describe('parts compose', () => {
  it('works with only the parts you place', async () => {
    const onSubmit = vi.fn();
    const user = userEvent.setup();
    render(<Composer.Root onSubmit={onSubmit} label="Reply"><Composer.Input placeholder="Reply" /><Composer.Toolbar><Composer.Send /></Composer.Toolbar></Composer.Root>);
    expect(screen.getByRole('group', { name: 'Reply' })).toBeInTheDocument();
    await user.type(screen.getByRole('textbox'), 'hi');
    await user.click(screen.getByRole('button', { name: 'Send' }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ text: 'hi' }));
  });
  it('throws a clear error outside Root', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Composer.Send />)).toThrow('inside <Composer.Root>');
  });
});

describe('server rendering', () => {
  it('renders to a string without touching the DOM', () => {
    const html = renderToString(<CaptainComposer models={MODELS} triggers={TRIGGERS} placeholder="Ask" />);
    expect(html).toContain('Ask');
    expect(html).toContain('cap-composer');
  });
});

describe('fromChat (Vercel AI SDK)', () => {
  it('maps status, send and stop, and sends the Captain settings in the body', async () => {
    const chat = { status: 'ready' as const, sendMessage: vi.fn(), stop: vi.fn() };
    const p = fromChat(chat, { body: () => ({ thread: 't1' }) });
    expect(p.status).toBe('ready');
    await act(async () => { await p.onSubmit!({ text: 'hi', mentions: [], attachments: [], model: 'opus', captain: { enabled: true, size: 6, autonomy: 'ask', budget: 1, types: [] } }); });
    expect(chat.sendMessage).toHaveBeenCalledWith({ text: 'hi', files: undefined }, { headers: undefined, body: { model: 'opus', captain: expect.objectContaining({ size: 6 }), mentions: [], thread: 't1' } });
    p.onStop!();
    expect(chat.stop).toHaveBeenCalled();
  });
  it('turns local files into data URL file parts', async () => {
    const chat = { status: 'ready' as const, sendMessage: vi.fn(), stop: vi.fn() };
    const file = new File(['hello'], 'a.txt', { type: 'text/plain' });
    await fromChat(chat).onSubmit!({ text: '', mentions: [], attachments: [{ id: '1', name: 'a.txt', type: 'text/plain', file, status: 'ready' }] });
    const files = chat.sendMessage.mock.calls[0]![0].files;
    expect(files[0]).toMatchObject({ type: 'file', mediaType: 'text/plain', filename: 'a.txt' });
    expect(files[0]!.url).toMatch(/^data:text\/plain;base64,/);
  });
});
