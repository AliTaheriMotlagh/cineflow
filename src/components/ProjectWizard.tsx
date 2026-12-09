import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import { REGION_LIST, type RegionId } from '@/domain/regions';
import type { CrewSize, FilmFormat } from '@/domain/budget';
import { toISO } from '@/domain/schedule';
import { Button, Field, Modal } from './ui';

const FORMATS: FilmFormat[] = ['short', 'feature', 'documentary', 'music_video', 'commercial', 'series_episode'];
const CREW: CrewSize[] = ['micro', 'small', 'medium', 'large'];
const DEFAULT_DAYS: Record<FilmFormat, number> = { short: 3, feature: 24, documentary: 15, music_video: 2, commercial: 2, series_episode: 8 };

export function ProjectWizard() {
  const { t, lang } = useT();
  const open = useUI((s) => s.wizardOpen);
  const setWizard = useUI((s) => s.setWizard);
  const create = useProjects((s) => s.create);
  const nav = useNavigate();
  const [form, setForm] = useState({
    title: '', logline: '', genre: '', format: 'short' as FilmFormat, regionId: (lang === 'fa' ? 'iran' : 'usa') as RegionId,
    startDate: toISO(new Date()), shootDays: 3, crewSize: 'small' as CrewSize,
  });
  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <Modal open={open} onClose={() => setWizard(false)} title={t('project.new')}>
      <form
        className="grid grid-cols-2 gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (!form.title.trim()) return;
          create(form);
          setWizard(false);
          nav('/');
        }}
      >
        <Field label={t('project.title')} className="col-span-2">
          <input className="field" required autoFocus value={form.title} onChange={(e) => set('title', e.target.value)} dir="auto" />
        </Field>
        <Field label={t('project.logline')} className="col-span-2">
          <textarea className="field" rows={2} value={form.logline} onChange={(e) => set('logline', e.target.value)} dir="auto" />
        </Field>
        <Field label={t('project.format')}>
          <select className="field" value={form.format} onChange={(e) => { const f = e.target.value as FilmFormat; setForm((x) => ({ ...x, format: f, shootDays: DEFAULT_DAYS[f] })); }}>
            {FORMATS.map((f) => <option key={f} value={f}>{t(`format.${f}`)}</option>)}
          </select>
        </Field>
        <Field label={t('project.genre')}>
          <input className="field" value={form.genre} onChange={(e) => set('genre', e.target.value)} placeholder="Drama, comedy…" dir="auto" />
        </Field>
        <Field label={t('project.region')}>
          <select className="field" value={form.regionId} onChange={(e) => set('regionId', e.target.value as RegionId)}>
            {REGION_LIST.map((r) => <option key={r.id} value={r.id}>{r.flag} {lang === 'fa' ? r.nameFa : r.name}</option>)}
          </select>
        </Field>
        <Field label={t('project.crew')}>
          <select className="field" value={form.crewSize} onChange={(e) => set('crewSize', e.target.value as CrewSize)}>
            {CREW.map((c) => <option key={c} value={c}>{t(`crew.${c}`)}</option>)}
          </select>
        </Field>
        <Field label={t('project.start')}>
          <input type="date" className="field" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
        </Field>
        <Field label={t('project.shootDays')}>
          <input type="number" min={1} max={200} className="field" value={form.shootDays} onChange={(e) => set('shootDays', Math.max(1, Number(e.target.value)))} />
        </Field>
        <div className="col-span-2 flex justify-end gap-2 pt-2">
          <Button type="button" variant="ghost" onClick={() => setWizard(false)}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">{t('project.create')}</Button>
        </div>
      </form>
    </Modal>
  );
}
