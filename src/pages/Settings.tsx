import { useRef, useState } from 'react';
import { Download, Eye, EyeOff, Upload } from 'lucide-react';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useProjects } from '@/store/projects';
import { CURRENCIES, type CurrencyCode } from '@/domain/currency';
import { MODELS, type AIModel } from '@/domain/ai/client';
import { Button, Card, Field, PageHeader, Toggle, download } from '@/components/ui';

export function SettingsPage() {
  const { t, lang } = useT();
  const s = useSettings();
  const projects = useProjects();
  const [show, setShow] = useState(false);
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="max-w-3xl">
      <PageHeader title={t('settings.title')} />
      <div className="space-y-4">
        <Card className="p-5 space-y-4">
          <Field label={t('settings.language')}>
            <select className="field" value={s.lang} onChange={(e) => s.setLang(e.target.value as 'en' | 'fa')}>
              <option value="en">English</option>
              <option value="fa">فارسی (Persian)</option>
            </select>
          </Field>
        </Card>

        <Card className="p-5">
          <h2 className="font-semibold">{t('settings.rates')}</h2>
          <p className="text-xs text-muted mb-4">{t('settings.ratesHint')}</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {(Object.keys(CURRENCIES) as CurrencyCode[]).filter((c) => c !== 'USD').map((c) => (
              <Field key={c} label={`${c} — ${lang === 'fa' ? CURRENCIES[c].nameFa : CURRENCIES[c].name}`}>
                <input aria-label={`rate ${c}`} type="number" min={0} step="any" className="field" value={s.rates[c]} onChange={(e) => s.setRate(c, Number(e.target.value))} />
              </Field>
            ))}
          </div>
        </Card>

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">{t('settings.ai')}</h2>
          <Field label={t('settings.apiKey')} hint={t('settings.apiKeyHint')}>
            <div className="flex gap-2">
              <input aria-label={t('settings.apiKey')} type={show ? 'text' : 'password'} autoComplete="off" className="field font-mono" placeholder="sk-ant-…" value={s.ai.apiKey} onChange={(e) => s.setAI({ apiKey: e.target.value.trim() })} />
              <Button type="button" variant="subtle" onClick={() => setShow(!show)} aria-label="show key">{show ? <EyeOff size={16} /> : <Eye size={16} />}</Button>
            </div>
          </Field>
          <Field label={t('settings.model')}>
            <select className="field" value={s.ai.model} onChange={(e) => s.setAI({ model: e.target.value as AIModel })}>
              {MODELS.map((m) => <option key={m.id} value={m.id}>{m.label} — {m.note}</option>)}
            </select>
          </Field>
          <Field label={t('settings.baseURL')} hint="e.g. https://your-gateway.example.com — leave empty for api.anthropic.com">
            <input className="field font-mono" value={s.ai.baseURL} onChange={(e) => s.setAI({ baseURL: e.target.value.trim() })} />
          </Field>
          <Toggle checked={s.ai.fallback} onChange={(v) => s.setAI({ fallback: v })} label={t('settings.fallback')} />
          <p className="text-xs text-muted">Token-saving: quick actions use low effort and short answers, chats keep only the last 12 turns, and repeated context is prompt-cached. Used so far: {s.tokensUsed.toLocaleString()} {t('ai.tokens')}.</p>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-semibold">{t('settings.data')}</h2>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => download('cineflow-backup.json', JSON.stringify({ projects: projects.projects, activeId: projects.activeId }, null, 2), 'application/json')}>
              <Download size={16} /> {t('settings.exportData')}
            </Button>
            <Button onClick={() => fileRef.current?.click()}><Upload size={16} /> {t('settings.importData')}</Button>
            <input
              ref={fileRef} type="file" accept="application/json" className="hidden" aria-label={t('settings.importData')}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                try {
                  projects.importAll(JSON.parse(await f.text()));
                  setMsg('✓');
                } catch (err) {
                  setMsg(err instanceof Error ? err.message : 'Invalid file');
                }
              }}
            />
            <Button variant="danger" onClick={() => { if (confirm(t('settings.resetConfirm'))) { projects.clear(); s.reset(); } }}>{t('settings.reset')}</Button>
          </div>
          {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
          <p className="text-xs text-muted">All data is stored locally in your browser — CineFlow works offline and never uploads your projects.</p>
        </Card>
      </div>
    </div>
  );
}
