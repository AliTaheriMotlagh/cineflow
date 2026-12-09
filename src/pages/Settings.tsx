import { useMemo, useRef, useState } from 'react';
import { Download, Eye, EyeOff, Loader2, RefreshCw, Trash2, Upload } from 'lucide-react';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useProjects } from '@/store/projects';
import { toast } from '@/store/toast';
import { CURRENCIES, formatMoney, type CurrencyCode } from '@/domain/currency';
import { fetchTgjuRates } from '@/domain/rates';
import { fetchOpenRouterModels, MODELS, OPENROUTER_URL, type AIModel, type OpenRouterModel, type Provider } from '@/domain/ai/client';
import { toPersianDigits } from '@/domain/numbers';
import { mediaClear } from '@/lib/idb';
import { Button, Card, PageHeader, Toggle, download } from '@/components/ui';
import { NumberField, SelectField, Segmented, TextField } from '@/components/form';

function SecretField({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (v: string) => void }) {
  const [show, setShow] = useState(false);
  return (
    <div className="flex gap-2 items-end">
      <TextField className="flex-1" label={label} hint={hint} type={show ? 'text' : 'password'} autoComplete="off" dir="ltr" value={value} onChange={(v) => onChange(v.trim())} placeholder="sk-…" />
      <Button type="button" variant="subtle" className="mb-5" onClick={() => setShow(!show)} aria-label="show key">{show ? <EyeOff size={16} /> : <Eye size={16} />}</Button>
    </div>
  );
}

function OpenRouterModels() {
  const { t } = useT();
  const { ai, setAI } = useSettings();
  const [models, setModels] = useState<OpenRouterModel[]>([]);
  const [busy, setBusy] = useState(false);
  const [freeOnly, setFreeOnly] = useState(true);
  const [q, setQ] = useState('');
  const list = useMemo(() => models.filter((m) => (!freeOnly || m.free) && `${m.id} ${m.name}`.toLowerCase().includes(q.toLowerCase())).slice(0, 80), [models, freeOnly, q]);
  return (
    <div className="space-y-3">
      <TextField label={t('settings.model')} dir="ltr" value={ai.openrouterModel} onChange={(v) => setAI({ openrouterModel: v.trim() })} hint="e.g. openrouter/auto · anthropic/claude-… · meta-llama/…:free" />
      <div className="flex flex-wrap items-center gap-3">
        <Button
          size="sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              setModels(await fetchOpenRouterModels(ai.openrouterBaseURL || OPENROUTER_URL));
            } catch (e) {
              toast((e as Error).message, 'error');
            } finally {
              setBusy(false);
            }
          }}
        >
          {busy ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} {t('settings.loadModels')}
        </Button>
        {models.length > 0 && <Toggle checked={freeOnly} onChange={setFreeOnly} label={t('settings.freeOnly')} />}
      </div>
      {models.length > 0 && (
        <div className="rounded-xl border border-line">
          <input className="field rounded-b-none border-0 border-b" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} aria-label={t('common.search')} dir="ltr" />
          <ul className="max-h-60 overflow-y-auto p-1">
            {list.map((m) => (
              <li key={m.id}>
                <button onClick={() => setAI({ openrouterModel: m.id })} className={`w-full text-start rounded-lg px-3 py-1.5 text-sm hover:bg-white/[0.05] ${ai.openrouterModel === m.id ? 'text-gold' : ''}`} dir="ltr">
                  {m.name} <span className="text-[11px] text-muted">{m.id}{m.free ? ' · free' : ''}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function LiveRates() {
  const { t, lang } = useT();
  const s = useSettings();
  const [busy, setBusy] = useState(false);
  const update = async () => {
    setBusy(true);
    try {
      const live = await fetchTgjuRates(s.rates);
      s.setRates(live.rates, { source: 'tgju', jdate: live.jdate, fetchedAt: live.fetchedAt });
      toast(t('settings.ratesOk'));
    } catch {
      toast(t('settings.ratesFailed'), 'error');
    } finally {
      setBusy(false);
    }
  };
  const info = s.ratesInfo;
  const srcLabel = t(`settings.src.${info.source}` as const);
  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">{t('settings.liveRates')}</h2>
          <p className="text-xs text-muted mt-1">
            {t('settings.ratesFrom')}: {srcLabel}
            {info.jdate && ` · ${lang === 'fa' ? toPersianDigits(info.jdate) : info.jdate}`}
            {info.fetchedAt && ` · ${new Date(info.fetchedAt).toLocaleTimeString(lang === 'fa' ? 'fa-IR' : 'en-US', { hour: '2-digit', minute: '2-digit' })}`}
          </p>
        </div>
        <Button variant="primary" onClick={update} disabled={busy}>{busy ? <Loader2 size={16} className="animate-spin" /> : <RefreshCw size={16} />} {t('settings.updateRates')}</Button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {(['USD', 'EUR', 'GBP', 'AED'] as CurrencyCode[]).map((c) => (
          <div key={c} className="rounded-xl bg-white/[0.04] border border-line p-3">
            <div className="text-[11px] text-muted">1 {lang === 'fa' ? CURRENCIES[c].nameFa : c}</div>
            <div className="font-semibold tabular-nums" data-testid={`rate-${c}`}>{formatMoney(s.rates.IRT / s.rates[c], 'IRT', lang)}</div>
          </div>
        ))}
      </div>
      <Toggle checked={s.autoRates} onChange={s.setAutoRates} label={t('settings.autoRates')} />
      <details className="group">
        <summary className="cursor-pointer text-sm text-muted hover:text-fg">{t('settings.rates')}</summary>
        <p className="text-xs text-muted my-3">{t('settings.ratesHint')}</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {(Object.keys(CURRENCIES) as CurrencyCode[]).filter((c) => c !== 'USD').map((c) => (
            <NumberField key={c} label={`${c} — ${lang === 'fa' ? CURRENCIES[c].nameFa : CURRENCIES[c].name}`} ariaLabel={`rate ${c}`} min={0} value={Math.round(s.rates[c] * 10000) / 10000} onChange={(v) => v && s.setRate(c, v)} />
          ))}
        </div>
      </details>
    </Card>
  );
}

export function SettingsPage() {
  const { t } = useT();
  const s = useSettings();
  const projects = useProjects();
  const [msg, setMsg] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <div className="max-w-3xl">
      <PageHeader title={t('settings.title')} />
      <div className="space-y-4">
        <Card className="p-5">
          <div className="text-xs font-medium text-muted mb-2">{t('settings.language')}</div>
          <Segmented ariaLabel={t('settings.language')} value={s.lang} onChange={s.setLang} options={[{ value: 'fa', label: 'فارسی' }, { value: 'en', label: 'English' }]} />
        </Card>

        <LiveRates />

        <Card className="p-5 space-y-4">
          <h2 className="font-semibold">{t('settings.ai')}</h2>
          <div>
            <div className="text-xs font-medium text-muted mb-2">{t('settings.provider')}</div>
            <Segmented<Provider> ariaLabel={t('settings.provider')} value={s.ai.provider} onChange={(v) => s.setAI({ provider: v })} options={[{ value: 'anthropic', label: t('settings.anthropic') }, { value: 'openrouter', label: t('settings.openrouter') }]} />
          </div>
          {s.ai.provider === 'anthropic' ? (
            <>
              <SecretField label={t('settings.apiKey')} hint={t('settings.apiKeyHint')} value={s.ai.apiKey} onChange={(v) => s.setAI({ apiKey: v })} />
              <SelectField<AIModel> label={t('settings.model')} value={s.ai.model} onChange={(v) => s.setAI({ model: v })} options={MODELS.map((m) => ({ value: m.id, label: `${m.label} — ${m.note}` }))} />
              <TextField label={t('settings.baseURL')} dir="ltr" value={s.ai.baseURL} onChange={(v) => s.setAI({ baseURL: v.trim() })} placeholder="https://api.anthropic.com" />
              <Toggle checked={s.ai.fallback} onChange={(v) => s.setAI({ fallback: v })} label={t('settings.fallback')} />
            </>
          ) : (
            <>
              <SecretField label={t('settings.openrouterKey')} hint={t('settings.openrouterKeyHint')} value={s.ai.openrouterKey} onChange={(v) => s.setAI({ openrouterKey: v })} />
              <OpenRouterModels />
              <TextField label={t('settings.baseURL')} dir="ltr" value={s.ai.openrouterBaseURL} onChange={(v) => s.setAI({ openrouterBaseURL: v.trim() })} placeholder={OPENROUTER_URL} />
            </>
          )}
          <p className="text-xs text-muted">Σ {s.tokensUsed.toLocaleString()} {t('ai.tokens')}</p>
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
                  toast(t('common.saved'));
                } catch (err) {
                  setMsg(err instanceof Error ? err.message : 'Invalid file');
                }
              }}
            />
            <Button onClick={async () => { await mediaClear(); toast(t('common.deleted')); }}><Trash2 size={16} /> {t('settings.media')}</Button>
            <Button variant="danger" onClick={() => { if (confirm(t('settings.resetConfirm'))) { projects.clear(); s.reset(); } }}>{t('settings.reset')}</Button>
          </div>
          {msg && <p role="status" className="text-sm text-muted">{msg}</p>}
        </Card>
      </div>
    </div>
  );
}
