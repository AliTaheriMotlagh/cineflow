import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { screen } from '@testing-library/react';
import type Anthropic from '@anthropic-ai/sdk';
import { renderApp, resetStores, seedProject } from './helpers';
import { useSettings } from '@/store/settings';
import { setClientFactory } from '@/domain/ai/client';

beforeEach(resetStores);
afterEach(() => setClientFactory(null));

function fake(reply: string) {
  const sent: { system: string; messages: { content: string }[] }[] = [];
  setClientFactory(
    () =>
      ({
        beta: {
          messages: {
            stream: (p: (typeof sent)[number]) => {
              sent.push(p);
              let cb: (t: string) => void = () => {};
              return {
                on: (_: string, f: (t: string) => void) => (cb = f),
                finalMessage: async () => {
                  cb(reply);
                  return { stop_reason: 'end_turn', content: [{ type: 'text', text: reply }], usage: { input_tokens: 100, output_tokens: 40 } };
                },
              };
            },
          },
        },
      }) as unknown as Anthropic,
  );
  return sent;
}

describe('AI assistant', () => {
  it('explains how to enable AI when no key is set', async () => {
    await renderApp('/ai');
    expect(screen.getByText(/add your anthropic or openrouter api key/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Send' })).toBeDisabled();
  });

  it('runs a quick action with project context and renders markdown safely', async () => {
    seedProject({ regionId: 'iran' });
    useSettings.getState().setAI({ apiKey: 'sk-test' });
    const sent = fake('## Plan\n- **Lock** the script\n<script>x</script>');
    const { user } = await renderApp('/ai');
    await user.click(screen.getByRole('button', { name: /what should i do next/i }));
    expect(await screen.findByRole('heading', { name: 'Plan' })).toBeInTheDocument();
    expect(screen.getByText('Lock').tagName).toBe('STRONG');
    expect(document.querySelector('.prose-ai script')).toBeNull();
    expect(sent[0].system).toContain('"The Last Reel"');
    expect(sent[0].system).toContain('Iran');
    expect(useSettings.getState().tokensUsed).toBe(140);
  });

  it('opens the contextual assistant drawer from a page', async () => {
    seedProject();
    const { user } = await renderApp('/budget');
    await user.click(screen.getByRole('button', { name: /^ai assistant$/i }));
    expect(screen.getByRole('button', { name: /review my budget/i })).toBeInTheDocument();
  });
});
