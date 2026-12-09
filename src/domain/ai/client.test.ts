import { describe, it, expect, vi, afterEach } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { AIError, DEFAULT_AI, parseSSE, setClientFactory, setFetcher, streamChat, trimHistory, fetchOpenRouterModels, type AISettings } from './client';

const settings: AISettings = { ...DEFAULT_AI, apiKey: 'sk-test' };

function fakeClient(chunks: string[], stop = 'end_turn') {
  const calls: unknown[] = [];
  const client = {
    beta: {
      messages: {
        stream: (params: unknown) => {
          calls.push(params);
          let onText: (t: string) => void = () => {};
          return {
            on: (_e: string, cb: (t: string) => void) => (onText = cb),
            finalMessage: async () => {
              chunks.forEach((c) => onText(c));
              return { stop_reason: stop, content: [{ type: 'text', text: chunks.join('') }], usage: { input_tokens: 50, output_tokens: 20, cache_read_input_tokens: 30 } };
            },
          };
        },
      },
    },
  };
  return { client: client as unknown as Anthropic, calls };
}

afterEach(() => {
  setClientFactory(null);
  setFetcher(null);
});

describe('trimHistory', () => {
  it('keeps the last N turns and starts with a user turn', () => {
    const msgs = Array.from({ length: 15 }, (_, i) => ({ role: (i % 2 ? 'assistant' : 'user') as 'user' | 'assistant', content: String(i) }));
    const out = trimHistory(msgs, 4);
    expect(out[0].role).toBe('user');
    expect(out.length).toBeLessThanOrEqual(4);
    expect(out.at(-1)!.content).toBe('14');
  });
});

describe('streamChat', () => {
  it('requires an API key', async () => {
    await expect(streamChat({ settings: { ...settings, apiKey: ' ' }, system: '', messages: [] })).rejects.toMatchObject({ kind: 'no-key' });
  });

  it('streams text, reports usage and sends a token-efficient request', async () => {
    const { client, calls } = fakeClient(['Hel', 'lo']);
    setClientFactory(() => client);
    const onText = vi.fn();
    const res = await streamChat({ settings, system: 'SYS', messages: [{ role: 'user', content: 'hi' }], effort: 'low', maxTokens: 500, onText });
    expect(res.text).toBe('Hello');
    expect(onText).toHaveBeenLastCalledWith('lo', 'Hello');
    expect(res.usage).toEqual({ input: 50, output: 20, cacheRead: 30 });
    const p = calls[0] as Record<string, unknown>;
    expect(p.model).toBe('claude-opus-5-5');
    expect(p.max_tokens).toBe(500);
    expect(p.cache_control).toEqual({ type: 'ephemeral' });
    expect(p.output_config).toEqual({ effort: 'low' });
    expect(p.fallbacks).toBe('default');
    expect(p).not.toHaveProperty('thinking');
  });

  it('omits server-side fallbacks behind a custom proxy or on Haiku', async () => {
    const { client, calls } = fakeClient(['x']);
    setClientFactory(() => client);
    await streamChat({ settings: { ...settings, baseURL: 'https://proxy.example' }, system: '', messages: [{ role: 'user', content: 'a' }] });
    await streamChat({ settings: { ...settings, model: 'claude-haiku-5-5' }, system: '', messages: [{ role: 'user', content: 'a' }] });
    calls.forEach((c) => expect(c).not.toHaveProperty('fallbacks'));
  });

  it('surfaces refusals as a typed error', async () => {
    const { client } = fakeClient([''], 'refusal');
    setClientFactory(() => client);
    const err = await streamChat({ settings, system: '', messages: [{ role: 'user', content: 'x' }] }).catch((e) => e);
    expect(err).toBeInstanceOf(AIError);
    expect(err.kind).toBe('refusal');
  });
});

function sseResponse(chunks: string[], status = 200) {
  const enc = new TextEncoder();
  const body = new ReadableStream({
    start(c) {
      chunks.forEach((x) => c.enqueue(enc.encode(x)));
      c.close();
    },
  });
  return new Response(body, { status });
}

describe('OpenRouter provider', () => {
  const or: AISettings = { ...DEFAULT_AI, provider: 'openrouter', openrouterKey: 'or-key', openrouterModel: 'meta-llama/llama-3.3-70b-instruct:free' };

  it('parses SSE lines and keeps partial ones for the next chunk', () => {
    expect(parseSSE('data: {"a":1}\n: comment\ndata: [DONE]\ndata: {"b"')).toEqual({ events: ['{"a":1}', '[DONE]'], rest: 'data: {"b"' });
  });

  it('streams deltas split across network chunks and reports usage', async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    setFetcher((async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return sseResponse([
        ': OPENROUTER PROCESSING\n\n',
        'data: {"choices":[{"delta":{"content":"سلام"}}]}\n\ndata: {"choices":[{"delta":{"con',
        'tent":" دنیا"},"finish_reason":"stop"}]}\n\n',
        'data: {"choices":[],"usage":{"prompt_tokens":12,"completion_tokens":5}}\n\ndata: [DONE]\n\n',
      ]);
    }) as unknown as typeof fetch);
    const res = await streamChat({ settings: or, system: 'SYS', messages: [{ role: 'user', content: 'hi' }], maxTokens: 300 });
    expect(res.text).toBe('سلام دنیا');
    expect(res.usage).toEqual({ input: 12, output: 5, cacheRead: 0 });
    expect(res.stopReason).toBe('stop');
    expect(calls[0].url).toBe('https://openrouter.ai/api/v1/chat/completions');
    const body = JSON.parse(calls[0].init.body as string);
    expect(body).toMatchObject({ model: or.openrouterModel, stream: true, max_tokens: 300 });
    expect(body.messages[0]).toEqual({ role: 'system', content: 'SYS' });
    expect((calls[0].init.headers as Record<string, string>).Authorization).toBe('Bearer or-key');
  });

  it('maps HTTP errors', async () => {
    setFetcher((async () => new Response(JSON.stringify({ error: { message: 'No auth' } }), { status: 401 })) as unknown as typeof fetch);
    await expect(streamChat({ settings: or, system: '', messages: [{ role: 'user', content: 'x' }] })).rejects.toMatchObject({ kind: 'auth', message: 'No auth' });
  });

  it('requires the OpenRouter key when that provider is selected', async () => {
    await expect(streamChat({ settings: { ...or, openrouterKey: '' }, system: '', messages: [] })).rejects.toMatchObject({ kind: 'no-key' });
  });

  it('lists models with free ones first', async () => {
    setFetcher((async () =>
      new Response(JSON.stringify({ data: [{ id: 'a/paid', name: 'Paid', pricing: { prompt: '0.001', completion: '0.002' } }, { id: 'b/x:free', name: 'Free X', pricing: { prompt: '0', completion: '0' } }] }))) as unknown as typeof fetch);
    const models = await fetchOpenRouterModels();
    expect(models.map((m) => m.id)).toEqual(['b/x:free', 'a/paid']);
    expect(models[0].free).toBe(true);
  });
});
