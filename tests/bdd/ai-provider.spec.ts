import { expect } from 'vitest';
import { describeFeature, loadFeature } from '@amiceli/vitest-cucumber';
import { DEFAULT_AI, setFetcher, streamChat, type AISettings, type StreamResult } from '@/domain/ai/client';

const feature = await loadFeature('tests/bdd/features/ai-provider.feature');

describeFeature(feature, ({ Scenario }) => {
  Scenario('OpenRouter streams a reply', ({ Given, When, Then, And }) => {
    let settings: AISettings;
    let url = '';
    let res: StreamResult;
    Given('OpenRouter is selected with a key and a free model', () => {
      settings = { ...DEFAULT_AI, provider: 'openrouter', openrouterKey: 'k', openrouterModel: 'qwen/qwen3:free' };
      setFetcher((async (u: string) => {
        url = u;
        const body = new ReadableStream({ start(c) { c.enqueue(new TextEncoder().encode('data: {"choices":[{"delta":{"content":"Shoot at dawn."}}]}\n\ndata: [DONE]\n\n')); c.close(); } });
        return new Response(body);
      }) as unknown as typeof fetch);
    });
    When('I ask the assistant a question', async () => {
      res = await streamChat({ settings, system: 's', messages: [{ role: 'user', content: 'When should I shoot?' }] });
      setFetcher(null);
    });
    Then('the reply streams back from OpenRouter', () => expect(res.text).toBe('Shoot at dawn.'));
    And('the request was sent to the OpenRouter chat endpoint', () => expect(url).toBe('https://openrouter.ai/api/v1/chat/completions'));
  });
});
