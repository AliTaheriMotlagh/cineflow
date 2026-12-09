import type Anthropic from '@anthropic-ai/sdk';

type SDK = typeof import('@anthropic-ai/sdk');
/** The SDK is loaded on first AI use, keeping it out of the initial bundle. */
const loadSDK = (): Promise<SDK> => import('@anthropic-ai/sdk');

export type AIModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5';
export type Effort = 'low' | 'medium' | 'high';

export const MODELS: { id: AIModel; label: string; note: string }[] = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', note: 'Best quality · $4 / $20 per 1M tokens' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', note: 'Fast & capable · $2 / $10 per 1M tokens' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', note: 'Cheapest & fastest · $0.10 / $0.50 per 1M tokens' },
];

export interface AISettings {
  apiKey: string;
  /** Override for users behind a proxy / gateway (useful where api.anthropic.com is unreachable). */
  baseURL: string;
  model: AIModel;
  /** Retry on a safer fallback model server-side if the main model declines. */
  fallback: boolean;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface Usage {
  input: number;
  output: number;
  cacheRead: number;
}

export interface StreamRequest {
  settings: AISettings;
  system: string;
  messages: ChatTurn[];
  effort?: Effort;
  maxTokens?: number;
  onText?: (delta: string, full: string) => void;
  signal?: AbortSignal;
}

export interface StreamResult {
  text: string;
  usage: Usage;
  stopReason: string | null;
}

export class AIError extends Error {
  constructor(
    message: string,
    public readonly kind: 'no-key' | 'auth' | 'rate-limit' | 'network' | 'refusal' | 'api',
  ) {
    super(message);
  }
}

/** Keep the conversation short: last N turns, always starting with a user turn. Text-only history is safe to trim. */
export function trimHistory(messages: ChatTurn[], maxTurns = 12): ChatTurn[] {
  let out = messages.slice(-maxTurns);
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  return out;
}

type ClientFactory = (s: AISettings, sdk: SDK) => Anthropic;
const defaultFactory: ClientFactory = (s, sdk) =>
  new sdk.default({
    apiKey: s.apiKey,
    baseURL: s.baseURL || undefined,
    // The key is the user's own, kept only in their browser storage.
    dangerouslyAllowBrowser: true,
    maxRetries: 2,
  });
let factory: ClientFactory = defaultFactory;

/** Test seam: swap the SDK client for a fake. */
export function setClientFactory(f: ((s: AISettings) => Anthropic) | null) {
  factory = f ? (s) => f(s) : defaultFactory;
}

function mapError(e: unknown, { default: A }: SDK): AIError {
  if (e instanceof AIError) return e;
  if (e instanceof A.AuthenticationError || e instanceof A.PermissionDeniedError) return new AIError('Your API key was rejected. Check it in Settings.', 'auth');
  if (e instanceof A.RateLimitError) return new AIError('Rate limited — wait a moment and try again.', 'rate-limit');
  if (e instanceof A.APIConnectionError) return new AIError('Could not reach the AI service. Check your connection or set a proxy Base URL in Settings.', 'network');
  if (e instanceof A.APIError) return new AIError(e.message, 'api');
  return new AIError(e instanceof Error ? e.message : String(e), 'api');
}

export async function streamChat(req: StreamRequest): Promise<StreamResult> {
  const { settings } = req;
  if (!settings.apiKey.trim()) throw new AIError('Add your Anthropic API key in Settings to use AI features.', 'no-key');
  const sdk = await loadSDK();
  const client = factory(settings, sdk);
  const useFallback = settings.fallback && !settings.baseURL && settings.model !== 'claude-haiku-5-5';
  const params = {
    model: settings.model,
    max_tokens: req.maxTokens ?? 4000,
    // Top-level auto caching: repeated turns re-read the cached system + history prefix at ~10% cost.
    cache_control: { type: 'ephemeral' as const },
    system: req.system,
    output_config: { effort: req.effort ?? 'low' },
    messages: trimHistory(req.messages),
    ...(useFallback ? { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' } : {}),
  };
  try {
    const stream = client.beta.messages.stream(params as unknown as Parameters<typeof client.beta.messages.stream>[0], { signal: req.signal });
    let full = '';
    stream.on('text', (delta: string) => {
      full += delta;
      req.onText?.(delta, full);
    });
    const msg = await stream.finalMessage();
    if (msg.stop_reason === 'refusal') throw new AIError('The model declined this request. Try rephrasing it.', 'refusal');
    const text = msg.content.map((b) => (b.type === 'text' ? b.text : '')).join('') || full;
    return {
      text,
      stopReason: msg.stop_reason,
      usage: { input: msg.usage.input_tokens, output: msg.usage.output_tokens, cacheRead: msg.usage.cache_read_input_tokens ?? 0 },
    };
  } catch (e) {
    throw mapError(e, sdk);
  }
}
