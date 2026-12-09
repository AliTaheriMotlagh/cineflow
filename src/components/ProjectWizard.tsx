import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { ArrowLeft, ArrowRight, Check, Clapperboard, Film, Megaphone, Music2, Tv, Video } from 'lucide-react';
import { useT, type Key } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useSettings } from '@/store/settings';
import { useUI } from '@/store/ui';
import { REGION_LIST, REGIONS, type RegionId } from '@/domain/regions';
import { estimateBudget, summarize, type CrewSize, type FilmFormat } from '@/domain/budget';
import { formatMoneyShort } from '@/domain/currency';
import { toISO } from '@/domain/schedule';
import { DateField, NumberField, Segmented, TextArea, TextField } from './form';
import { Button, Modal } from './ui';

const FORMATS: { id: FilmFormat; icon: React.ReactNode; color: string }[] = [
  { id: 'short', icon: <Video size={22} />, color: '#f5b942' },
  { id: 'feature', icon: <Film size={22} />, color: '#ef6461' },
  { id: 'documentary', icon: <Clapperboard size={22} />, color: '#4fd1a5' },
  { id: 'music_video', icon: <Music2 size={22} />, color: '#9b8afb' },
  { id: 'commercial', icon: <Megaphone size={22} />, color: '#5fa8d3' },
  { id: 'series_episode', icon: <Tv size={22} />, color: '#e0457b' },
];
const CREW: CrewSize[] = ['micro', 'small', 'medium', 'large'];
const DEFAULT_DAYS: Record<FilmFormat, number> = { short: 3, feature: 24, documentary: 15, music_video: 2, commercial: 2, series_episode: 8 };

export function ProjectWizard() {
  const { t, lang } = useT();
  const open = useUI((s) => s.wizardOpen);
  const setWizard = useUI((s) => s.setWizard);
  const create = useProjects((s) => s.create);
  const rates = useSettings((s) => s.rates);
  const nav = useNavigate();
  const [step, setStep] = useState(0);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: '', logline: '', genre: '', format: 'short' as FilmFormat, regionId: (lang === 'fa' ? 'iran' : 'usa') as RegionId,
    startDate: toISO(new Date()), shootDays: 3, crewSize: 'small' as CrewSize,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));
  const close = () => {
    setWizard(false);
    setStep(0);
    setError('');
  };
  const preview = summarize(estimateBudget({ ...form, currency: REGIONS[form.regionId].currency, rates, lang }));
  const steps = [t('wiz.step1'), t('wiz.step2'), t('wiz.step3')];

  const next = () => {
    if (step === 0 && !form.title.trim()) {
      setError(lang === 'fa' ? 'نام فیلم را بنویسید' : 'Give your film a title');
      return;
    }
    setError('');
    setStep((s) => Math.min(2, s + 1));
  };
  const submit = () => {
    if (!form.title.trim()) {
      setStep(0);
      setError(lang === 'fa' ? 'نام فیلم را بنویسید' : 'Give your film a title');
      return;
    }
    create(form);
    close();
    nav('/');
  };

  return (
    <Modal open={open} onClose={close} title={t('project.new')} wide>
      <ol className="flex items-center gap-2 mb-6" aria-label="steps">
        {steps.map((s, i) => (
          <li key={s} className="flex items-center gap-2 flex-1">
            <span className={clsx('grid place-items-center size-7 rounded-full text-xs font-bold transition', i < step ? 'bg-mint text-ink' : i === step ? 'bg-gold text-ink shadow-[0_0_20px_rgba(245,185,66,0.6)]' : 'bg-white/10 text-muted')}>{i < step ? <Check size={14} /> : i + 1}</span>
            <span className={clsx('text-sm', i === step ? 'text-fg font-medium' : 'text-muted')}>{s}</span>
            {i < 2 && <span className="flex-1 h-px bg-line" />}
          </li>
        ))}
      </ol>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (step < 2) next();
          else submit();
        }}
      >
        <AnimatePresence mode="wait">
          <motion.div key={step} initial={{ opacity: 0, x: lang === 'fa' ? -20 : 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="min-h-[280px]">
            {step === 0 && (
              <div className="space-y-4">
                <TextField label={t('project.title')} value={form.title} onChange={(v) => set('title', v)} autoFocus error={error} placeholder={lang === 'fa' ? 'مثلاً: آخرین حلقه' : 'e.g. The Last Reel'} />
                <TextArea label={t('project.logline')} rows={3} value={form.logline} onChange={(v) => set('logline', v)} />
                <TextField label={t('project.genre')} value={form.genre} onChange={(v) => set('genre', v)} placeholder={lang === 'fa' ? 'درام، کمدی، مستند…' : 'Drama, comedy…'} />
              </div>
            )}
            {step === 1 && (
              <div role="radiogroup" aria-label={t('project.format')} className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {FORMATS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    role="radio"
                    aria-checked={form.format === f.id}
                    onClick={() => setForm((x) => ({ ...x, format: f.id, shootDays: DEFAULT_DAYS[f.id] }))}
                    className={clsx('relative rounded-2xl border p-4 text-start transition overflow-hidden', form.format === f.id ? 'border-gold bg-gold/10' : 'border-line hover:bg-white/[0.04]')}
                  >
                    <span className="grid place-items-center size-11 rounded-xl mb-3" style={{ background: `${f.color}22`, color: f.color }}>{f.icon}</span>
                    <span className="block font-semibold">{t(`format.${f.id}` as Key)}</span>
                    <span className="block text-xs text-muted mt-0.5">≈ {DEFAULT_DAYS[f.id]} {lang === 'fa' ? 'روز فیلمبرداری' : 'shoot days'}</span>
                    {form.format === f.id && <Check size={16} className="absolute top-3 end-3 text-gold" />}
                  </button>
                ))}
              </div>
            )}
            {step === 2 && (
              <div className="space-y-5">
                <div>
                  <div className="text-xs font-medium text-muted mb-2">{t('project.region')}</div>
                  <div role="radiogroup" aria-label={t('project.region')} className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                    {REGION_LIST.map((r) => (
                      <button key={r.id} type="button" role="radio" aria-checked={form.regionId === r.id} onClick={() => set('regionId', r.id)} className={clsx('rounded-xl border px-2 py-2.5 text-sm transition flex items-center gap-2', form.regionId === r.id ? 'border-gold bg-gold/10 text-fg' : 'border-line text-muted hover:text-fg')}>
                        <span className="text-lg">{r.flag}</span>
                        <span className="truncate">{lang === 'fa' ? r.nameFa : r.name}</span>
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted mb-2">{t('project.crew')}</div>
                  <Segmented ariaLabel={t('project.crew')} value={form.crewSize} onChange={(v) => set('crewSize', v)} options={CREW.map((c) => ({ value: c, label: t(`crew.${c}` as Key) }))} />
                </div>
                <div className="grid sm:grid-cols-2 gap-4">
                  <DateField label={t('project.start')} value={form.startDate} onChange={(v) => set('startDate', v)} />
                  <NumberField label={t('project.shootDays')} value={form.shootDays} onChange={(v) => set('shootDays', Math.max(1, v ?? 1))} min={1} max={300} stepper />
                </div>
                <div className="rounded-2xl border border-gold/30 bg-gradient-to-br from-gold/10 to-rose/5 p-4 flex items-center justify-between">
                  <span className="text-sm text-muted">{t('wiz.preview')}</span>
                  <span className="text-2xl font-semibold tabular-nums">{formatMoneyShort(preview.grandTotal, REGIONS[form.regionId].currency, lang)}</span>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
        <div className="flex justify-between gap-2 pt-5 mt-2 border-t border-line">
          {step > 0 ? (
            <Button type="button" variant="ghost" onClick={() => setStep((s) => s - 1)}><ArrowLeft size={16} className="rtl:rotate-180" /> {t('common.back')}</Button>
          ) : (
            <Button type="button" variant="ghost" onClick={close}>{t('common.cancel')}</Button>
          )}
          {step < 2 ? (
            <Button type="submit" variant="primary">{t('common.next')} <ArrowRight size={16} className="rtl:rotate-180" /></Button>
          ) : (
            <Button type="submit" variant="primary"><Check size={16} /> {t('project.create')}</Button>
          )}
        </div>
      </form>
    </Modal>
  );
}
