/** Where a turn is. The same four states as the Vercel AI SDK's `useChat().status`. */
export type ComposerStatus = 'ready' | 'submitted' | 'streaming' | 'error';

/** Something the `@` or `/` menu can insert: an agent, a file, a skill, anything with an id. */
export interface MentionItem {
  id: string;
  label: string;
  /** What it is. `agent`, `file` and `skill` have built-in marks; any other string works. */
  kind?: 'agent' | 'file' | 'skill' | (string & {});
  description?: string;
  /** An agent type (`build`, `review`...) colours the mark with `--captain-type-<type>`. */
  type?: string;
  /** A shortcut shown at the end of the row, such as `⌘⇧S`. */
  shortcut?: string;
  group?: string;
}

/** A mention as it ended up in the sent text. */
export interface Mention {
  id: string;
  label: string;
  kind: string;
  trigger: string;
}

export type AttachmentStatus = 'uploading' | 'ready' | 'error';

export interface Attachment {
  id: string;
  name: string;
  /** Bytes. */
  size?: number;
  /** MIME type. */
  type?: string;
  /** A preview or uploaded URL. Object URLs made by the composer are revoked when the attachment goes. */
  url?: string;
  file?: File;
  status: AttachmentStatus;
  error?: string;
}

export interface ModelOption {
  id: string;
  label: string;
  /** Matched against the built-in brand marks (`claude`, `openai`, `gemini`...). Defaults to the label. */
  brand?: string;
  group?: string;
}

/** Everything a send carries. */
export interface ComposerMessage {
  text: string;
  mentions: Mention[];
  attachments: Attachment[];
  model?: string;
  /** Whether the Captain leads: it plans the work and fans it out. Absent when there is no Captain control. */
  captain?: boolean;
  /** True when this message waited in the queue while a turn ran. */
  queued?: boolean;
}

export interface QueuedMessage extends ComposerMessage {
  id: string;
}

export interface TriggerConfig {
  /** One character, such as `@` or `/`. */
  char: string;
  /** A fixed list, or a function of the query (sync or async). */
  items: MentionItem[] | ((query: string) => MentionItem[] | Promise<MentionItem[]>);
  /** Only open at the very start of the input (slash commands). Default false. */
  startOnly?: boolean;
  /** How many rows to show. Default 8. */
  limit?: number;
}

export interface ComposerOptions {
  /** Controlled text. Pair with `onValueChange`. */
  value?: string;
  /** Uncontrolled starting text. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;

  /** The turn's status. Drive it from your backend, or from `useChat().status`. Default `ready`. */
  status?: ComposerStatus;
  /** Called with the message on send. Not called for an empty message. */
  onSubmit?: (message: ComposerMessage) => void | Promise<void>;
  /** Called when the person stops a running turn (the stop button, or Escape). */
  onStop?: () => void;
  disabled?: boolean;
  /** Why it is disabled, read out and shown as the placeholder. */
  disabledReason?: string;

  /** Messages added while a turn runs wait here and go out in order when it ends. Default true. */
  queue?: boolean;

  /** `@` mentions, `/` skills, or any other trigger characters. */
  triggers?: TriggerConfig[];

  models?: ModelOption[];
  model?: string;
  defaultModel?: string;
  onModelChange?: (id: string) => void;

  /** The Captain toggle: on, the Captain plans and delegates (it decides the swarm); off, one agent answers. */
  captain?: boolean;
  defaultCaptain?: boolean;
  onCaptainChange?: (on: boolean) => void;

  /** File types for the picker and drop, as in `<input accept>`. */
  accept?: string;
  /** Bytes. Larger files are kept but marked as errors. Default 25 MB. */
  maxFileSize?: number;
  maxAttachments?: number;
  /** Upload a file and return its URL. Without it, files stay local (`file` and an object URL). */
  upload?: (file: File) => Promise<{ url: string }>;

  /** The label for the agent that is working, read out to screen readers. Default `Agent`. */
  agentLabel?: string;
}

export interface MenuState {
  trigger: TriggerConfig;
  query: string;
  /** Where the trigger character sits in the value. */
  start: number;
  items: MentionItem[];
  active: number;
}
