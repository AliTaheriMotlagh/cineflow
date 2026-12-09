import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, KeyRound, Loader2, Send, Square, Trash2, Wand2 } from 'lucide-react';
import clsx from 'clsx';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useActiveProject } from '@/store/projects';
import { streamChat, AIError, hasKey, type ChatTurn } from '@/domain/ai/client';
import { actionsFor, buildSystem, type AISection, type QuickAction } from '@/domain/ai/prompts';
import { renderMarkdown } from '@/domain/markdown';
import { Button } from './ui';

export function AIChat({ section, seed = '', compact }: { section: AISection; seed?: string; compact?: boolean }) {
  const { t, lang } = useT();
  const ai = useSettings((s) => s.ai);
  const addTokens = useSettings((s) => s.addTokens);
  const project = useActiveProject();
  const [messages, setMessages] = useState<ChatTurn[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [usage, setUsage] = useState(0);
  const abort = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages]);
  useEffect(() => () => abort.current?.abort(), []);

  async function send(text: string, action?: QuickAction) {
    const content = text.trim();
    if (!content || busy) return;
    setError('');
    const history: ChatTurn[] = [...messages, { role: 'user', content }];
    setMessages([...history, { role: 'assistant', content: '' }]);
    setInput('');
    setBusy(true);
    abort.current = new AbortController();
    try {
      const res = await streamChat({
        settings: ai,
        system: buildSystem(project, lang, section),
        messages: history,
        effort: action?.effort ?? 'low',
        maxTokens: action?.maxTokens ?? 2000,
        signal: abort.current.signal,
        onText: (_d, full) => setMessages([...history, { role: 'assistant', content: full }]),
      });
      setMessages([...history, { role: 'assistant', content: res.text }]);
      const used = res.usage.input + res.usage.output;
      setUsage((u) => u + used);
      addTokens(used);
    } catch (e) {
      const aborted = abort.current?.signal.aborted;
      setMessages((m) => (m.at(-1)?.content ? m : m.slice(0, -1)));
      if (!aborted) setError(e instanceof AIError || e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  }

  const runAction = (a: QuickAction) => send(a.prompt(project, seed), a);
  const noKey = !hasKey(ai);

  return (
    <div className={clsx('flex flex-col h-full', compact ? 'min-h-0' : 'min-h-[60vh]')}>
      <div className="flex-1 overflow-y-auto p-4 space-y-4" aria-live="polite">
        {noKey && (
          <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm">
            <div className="flex items-center gap-2 font-medium text-gold"><KeyRound size={16} /> {t('ai.assistant')}</div>
            <p className="mt-2 text-muted">{t('ai.noKey')}</p>
            <Link to="/settings" className="inline-block mt-3 text-gold underline underline-offset-4">{t('ai.goSettings')} →</Link>
          </div>
        )}
        {messages.length === 0 && (
          <div>
            <div className="text-xs uppercase tracking-widest text-muted mb-2 flex items-center gap-1.5"><Wand2 size={12} /> {t('ai.quick')}</div>
            <div className="flex flex-wrap gap-2">
              {actionsFor(section).map((a) => (
                <button key={a.id} disabled={noKey || busy} onClick={() => runAction(a)} className="rounded-full border border-line bg-white/[0.03] px-3 py-1.5 text-xs hover:border-gold/50 hover:text-gold transition disabled:opacity-40">
                  {lang === 'fa' ? a.fa : a.en}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={clsx('flex gap-3', m.role === 'user' && 'flex-row-reverse')}>
            {m.role === 'assistant' && <div className="shrink-0 grid place-items-center size-8 rounded-full bg-gradient-to-br from-gold to-rose text-ink"><Bot size={16} /></div>}
            <div className={clsx('rounded-2xl px-4 py-3 max-w-[85%]', m.role === 'user' ? 'bg-gold/15 text-fg whitespace-pre-wrap text-sm' : 'glass')}>
              {m.role === 'assistant' ? (
                m.content ? <div className="prose-ai" dir="auto" dangerouslySetInnerHTML={{ __html: renderMarkdown(m.content) }} /> : <Loader2 className="animate-spin text-gold" size={16} aria-label="thinking" />
              ) : (
                <span dir="auto">{m.content.length > 400 ? `${m.content.slice(0, 400)}…` : m.content}</span>
              )}
            </div>
          </div>
        ))}
        {error && <div role="alert" className="rounded-xl border border-ember/40 bg-ember/10 p-3 text-sm text-ember">{error}</div>}
        <div ref={endRef} />
      </div>
      <form
        className="border-t border-line p-3 flex items-end gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
      >
        <textarea
          aria-label={t('ai.placeholder')}
          className="field resize-none min-h-[44px] max-h-40"
          rows={1}
          dir="auto"
          placeholder={t('ai.placeholder')}
          value={input}
          disabled={noKey}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              send(input);
            }
          }}
        />
        {busy ? (
          <Button type="button" variant="subtle" onClick={() => abort.current?.abort()} aria-label={t('ai.stop')}><Square size={14} /></Button>
        ) : (
          <Button type="submit" variant="primary" disabled={noKey || !input.trim()} aria-label={t('ai.send')}><Send size={14} /></Button>
        )}
        {messages.length > 0 && !busy && (
          <Button type="button" variant="ghost" onClick={() => { setMessages([]); setUsage(0); }} aria-label={t('ai.clear')} title={t('ai.clear')}><Trash2 size={14} /></Button>
        )}
      </form>
      {usage > 0 && <div className="px-4 pb-2 text-[11px] text-muted tabular-nums">≈ {usage.toLocaleString()} {t('ai.tokens')}</div>}
    </div>
  );
}
