import { describe, it, expect, vi, afterEach } from 'vitest';
import type Anthropic from '@anthropic-ai/sdk';
import { AIError, setClientFactory, streamChat, trimHistory, type AISettings } from './client';

const settings: AISettings = { apiKey: 'sk-test', baseURL: '', model: 'claude-opus-5-5', fallback: true };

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

afterEach(() => setClientFactory(null));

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
