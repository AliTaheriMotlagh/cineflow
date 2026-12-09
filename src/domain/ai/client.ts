import type Anthropic from '@anthropic-ai/sdk';

type SDK = typeof import('@anthropic-ai/sdk');
/** The SDK is loaded on first AI use, keeping it out of the initial bundle. */
const loadSDK = (): Promise<SDK> => import('@anthropic-ai/sdk');

export type Provider = 'anthropic' | 'openrouter';
export type AIModel = 'claude-opus-5-5' | 'claude-sonnet-5-5' | 'claude-haiku-5-5';
export type Effort = 'low' | 'medium' | 'high';

export const MODELS: { id: AIModel; label: string; note: string }[] = [
  { id: 'claude-opus-5-5', label: 'Claude Opus 5.5', note: 'Best quality · $4 / $20 per 1M tokens' },
  { id: 'claude-sonnet-5-5', label: 'Claude Sonnet 5.5', note: 'Fast & capable · $2 / $10 per 1M tokens' },
  { id: 'claude-haiku-5-5', label: 'Claude Haiku 5.5', note: 'Cheapest & fastest · $0.10 / $0.50 per 1M tokens' },
];

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1';
export const OPENROUTER_DEFAULT_MODEL = 'openrouter/auto';

export interface AISettings {
  provider: Provider;
  apiKey: string;
  /** Override for users behind a proxy / gateway (useful where api.anthropic.com is unreachable). */
  baseURL: string;
  model: AIModel;
  /** Retry on a safer fallback model server-side if the main model declines (Anthropic only). */
  fallback: boolean;
  openrouterKey: string;
  openrouterModel: string;
  openrouterBaseURL: string;
}

export const DEFAULT_AI: AISettings = {
  provider: 'anthropic',
  apiKey: '',
  baseURL: '',
  model: 'claude-opus-5-5',
  fallback: true,
  openrouterKey: '',
  openrouterModel: OPENROUTER_DEFAULT_MODEL,
  openrouterBaseURL: '',
};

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

export const hasKey = (s: AISettings) => !!(s.provider === 'openrouter' ? s.openrouterKey : s.apiKey).trim();

/** Keep the conversation short: last N turns, always starting with a user turn. Text-only history is safe to trim. */
export function trimHistory(messages: ChatTurn[], maxTurns = 12): ChatTurn[] {
  let out = messages.slice(-maxTurns);
  while (out.length && out[0].role !== 'user') out = out.slice(1);
  return out;
}

// ---------- Anthropic (official SDK) ----------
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

async function streamAnthropic(req: StreamRequest): Promise<StreamResult> {
  const { settings } = req;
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

// ---------- OpenRouter (OpenAI-compatible chat completions over SSE) ----------

/** Splits an SSE buffer into complete `data:` payloads; returns the unfinished remainder. */
export function parseSSE(buffer: string): { events: string[]; rest: string } {
  const parts = buffer.split('\n');
  const rest = parts.pop() ?? '';
  const events = parts.map((l) => l.trim()).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim());
  return { events, rest };
}

let fetcher: typeof fetch = (...a) => fetch(...a);
/** Test seam for the OpenRouter HTTP call. */
export function setFetcher(f: typeof fetch | null) {
  fetcher = f ?? ((...a) => fetch(...a));
}

async function streamOpenRouter(req: StreamRequest): Promise<StreamResult> {
  const s = req.settings;
  const base = (s.openrouterBaseURL || OPENROUTER_URL).replace(/\/$/, '');
  let res: Response;
  try {
    res = await fetcher(`${base}/chat/completions`, {
      method: 'POST',
      signal: req.signal,
      headers: {
        Authorization: `Bearer ${s.openrouterKey}`,
        'Content-Type': 'application/json',
        'X-Title': 'CineFlow',
      },
      body: JSON.stringify({
        model: s.openrouterModel || OPENROUTER_DEFAULT_MODEL,
        stream: true,
        max_tokens: req.maxTokens ?? 4000,
        usage: { include: true },
        messages: [{ role: 'system', content: req.system }, ...trimHistory(req.messages)],
      }),
    });
  } catch (e) {
    if ((e as Error)?.name === 'AbortError') throw e;
    throw new AIError('Could not reach OpenRouter. Check your connection or set a proxy Base URL in Settings.', 'network');
  }
  if (!res.ok || !res.body) {
    const body = await res.text().catch(() => '');
    const msg = (() => {
      try {
        return JSON.parse(body).error?.message as string;
      } catch {
        return body.slice(0, 200);
      }
    })();
    throw new AIError(msg || `OpenRouter error ${res.status}`, res.status === 401 || res.status === 403 ? 'auth' : res.status === 429 ? 'rate-limit' : 'api');
  }
  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buf = '';
  let full = '';
  let usage: Usage = { input: 0, output: 0, cacheRead: 0 };
  let stopReason: string | null = null;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += decoder.decode(value, { stream: true });
    const { events, rest } = parseSSE(buf);
    buf = rest;
    for (const ev of events) {
      if (ev === '[DONE]') continue;
      let chunk: {
        error?: { message?: string };
        choices?: { delta?: { content?: string }; finish_reason?: string | null }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number; prompt_tokens_details?: { cached_tokens?: number } };
      };
      try {
        chunk = JSON.parse(ev);
      } catch {
        continue;
      }
      if (chunk.error) throw new AIError(chunk.error.message ?? 'OpenRouter stream error', 'api');
      const delta = chunk.choices?.[0]?.delta?.content;
      if (delta) {
        full += delta;
        req.onText?.(delta, full);
      }
      stopReason = chunk.choices?.[0]?.finish_reason ?? stopReason;
      if (chunk.usage) usage = { input: chunk.usage.prompt_tokens ?? 0, output: chunk.usage.completion_tokens ?? 0, cacheRead: chunk.usage.prompt_tokens_details?.cached_tokens ?? 0 };
    }
  }
  return { text: full, usage, stopReason };
}

export interface OpenRouterModel {
  id: string;
  name: string;
  free: boolean;
  context: number;
}

/** Public model list (no key needed). */
export async function fetchOpenRouterModels(base = OPENROUTER_URL): Promise<OpenRouterModel[]> {
  const res = await fetcher(`${base.replace(/\/$/, '')}/models`);
  if (!res.ok) throw new AIError(`Could not load models (${res.status})`, 'network');
  const json = (await res.json()) as { data: { id: string; name: string; context_length?: number; pricing?: { prompt?: string; completion?: string } }[] };
  return json.data
    .map((m) => ({ id: m.id, name: m.name, context: m.context_length ?? 0, free: m.id.endsWith(':free') || (Number(m.pricing?.prompt) === 0 && Number(m.pricing?.completion) === 0) }))
    .sort((a, b) => Number(b.free) - Number(a.free) || a.name.localeCompare(b.name));
}

export async function streamChat(req: StreamRequest): Promise<StreamResult> {
  if (!hasKey(req.settings)) throw new AIError('Add your API key in Settings to use AI features.', 'no-key');
  return req.settings.provider === 'openrouter' ? streamOpenRouter(req) : streamAnthropic(req);
}
