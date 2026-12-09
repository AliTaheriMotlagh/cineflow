import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CalendarDays, Plus, Printer, Sparkles, Trash2, Wand2, X } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import type { Project } from '@/store/types';
import { PIPELINE } from '@/data/pipeline';
import { REGIONS } from '@/domain/regions';
import { formatEighths, parseScreenplay, type Scene } from '@/domain/screenplay';
import { addDays, autoSchedule, castForDay, dayLoad, formatDate, phaseTimeline, type ShootDay } from '@/domain/schedule';
import { uid } from '@/domain/id';
import { Badge, Button, Card, Empty, Field, Modal, PageHeader, Tabs } from '@/components/ui';
import { RequireProject } from '@/components/RequireProject';

/** Industry stripboard colours: INT day white, EXT day yellow, INT night blue, EXT night green. */
export function stripColor(s: Scene): string {
  const night = s.time === 'NIGHT' || s.time === 'DUSK';
  if (s.intExt === 'EXT') return night ? '#4fd1a5' : '#f5d742';
  return night ? '#5fa8d3' : '#ececf1';
}

function Strip({ scene, onRemove }: { scene: Scene; onRemove?: () => void }) {
  return (
    <div className="group flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs text-ink font-medium" style={{ background: stripColor(scene) }}>
      <span className="tabular-nums font-bold w-6">{scene.number}</span>
      <span className="truncate flex-1" dir="auto">{scene.intExt} {scene.location} — {scene.time}</span>
      <span className="tabular-nums opacity-70">{formatEighths(scene.eighths)}</span>
      {onRemove && <button aria-label={`remove scene ${scene.number}`} className="opacity-50 hover:opacity-100" onClick={onRemove}><X size={12} /></button>}
    </div>
  );
}

function CallSheet({ project, day, index, scenes, onClose }: { project: Project; day: ShootDay; index: number; scenes: Scene[]; onClose: () => void }) {
  const { t, lang } = useT();
  const dayScenes = day.sceneNumbers.map((n) => scenes.find((s) => s.number === n)).filter(Boolean) as Scene[];
  const cast = castForDay(day, scenes);
  return (
    <Modal open onClose={onClose} title={t('schedule.callSheet')} wide>
      <div className="print-area space-y-4 text-sm" data-testid="call-sheet">
        <div className="flex justify-between items-start border-b border-line pb-3">
          <div>
            <div className="font-display text-2xl font-semibold">{project.title}</div>
            <div className="text-muted">{t('schedule.day')} {index + 1} / {project.schedule.length} · {formatDate(day.date, lang, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
          </div>
          <div className="text-end">
            <div className="text-xs text-muted">{t('schedule.callTime')}</div>
            <div className="text-3xl font-bold tabular-nums">{day.callTime}</div>
          </div>
        </div>
        <table className="w-full">
          <thead className="text-xs text-muted text-start"><tr className="[&>th]:text-start [&>th]:py-1"><th>#</th><th>Scene</th><th>D/N</th><th>Cast</th><th>Pages</th></tr></thead>
          <tbody>
            {dayScenes.map((s) => (
              <tr key={s.number} className="border-t border-line [&>td]:py-1.5">
                <td className="font-semibold">{s.number}</td><td dir="auto">{s.heading}</td><td>{s.time}</td><td>{s.characters.join(', ')}</td><td>{formatEighths(s.eighths)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <div className="text-xs uppercase tracking-widest text-muted mb-1">Cast</div>
            {cast.length ? cast.map((c) => <div key={c}>{c}</div>) : '—'}
          </div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted mb-1">Crew</div>
            {project.crew.length ? project.crew.map((c) => <div key={c.id}>{c.role}: {c.name} {c.phone}</div>) : '—'}
          </div>
        </div>
        <div>
          <div className="text-xs uppercase tracking-widest text-muted mb-1">Notes</div>
          <p dir="auto">{day.notes || '—'}</p>
          <p className="mt-2 text-xs text-muted">Safety: nearest hospital, weather, sunrise/sunset, parking & no smoking near equipment.</p>
        </div>
      </div>
      <div className="flex justify-end gap-2 mt-5 no-print">
        <Button onClick={() => window.print()}><Printer size={16} /> {t('common.print')}</Button>
      </div>
    </Modal>
  );
}

function ShootingSchedule({ project }: { project: Project }) {
  const { t, lang, num } = useT();
  const { patch, updateItem, removeItem, addItem } = useProjects();
  const openAI = useUI((s) => s.openAI);
  const [pages, setPages] = useState(5);
  const [start, setStart] = useState(project.schedule[0]?.date ?? addDays(phaseTimeline(project.startDate, project.format, project.shootDays)[2].start, 0));
  const [sheet, setSheet] = useState<number | null>(null);
  const bd = parseScreenplay(project.script);
  const scheduled = new Set(project.schedule.flatMap((d) => d.sceneNumbers));
  const unscheduled = bd.scenes.filter((s) => !scheduled.has(s.number));
  const daysOff = REGIONS[project.regionId].daysOff;

  if (!bd.scenes.length && !project.schedule.length) {
    return (
      <Card>
        <Empty icon={<CalendarDays />} title={t('schedule.noScript')}>
          <Link to="/script"><Button variant="primary">{t('nav.script')}</Button></Link>
        </Empty>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-end gap-4">
        <Field label={t('project.start')}><input type="date" className="field" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label={t('schedule.pagesPerDay')}><input type="number" min={1} max={15} className="field w-24" value={pages} onChange={(e) => setPages(Math.max(1, Number(e.target.value)))} /></Field>
        <Button variant="primary" onClick={() => patch({ schedule: autoSchedule(bd.scenes, { startDate: start, eighthsPerDay: pages * 8, daysOff }) })}><Wand2 size={16} /> {t('schedule.auto')}</Button>
        <Button onClick={() => addItem('schedule', { id: uid('d'), date: project.schedule.length ? addDays(project.schedule.at(-1)!.date, 1) : start, sceneNumbers: [], callTime: '07:00', notes: '' })}><Plus size={16} /> {t('schedule.addDay')}</Button>
        <Button onClick={() => openAI('schedule')}><Sparkles size={16} /> AI</Button>
        <div className="flex gap-2 text-[11px] text-muted ms-auto items-center flex-wrap">
          {[['INT/DAY', '#ececf1'], ['EXT/DAY', '#f5d742'], ['INT/NIGHT', '#5fa8d3'], ['EXT/NIGHT', '#4fd1a5']].map(([l, c]) => (
            <span key={l} className="flex items-center gap-1"><span className="size-2.5 rounded-sm" style={{ background: c }} />{l}</span>
          ))}
        </div>
      </Card>

      {unscheduled.length > 0 && (
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-2">{t('schedule.unscheduled')} ({num(unscheduled.length)})</h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-1.5">{unscheduled.map((s) => <Strip key={s.number} scene={s} />)}</div>
        </Card>
      )}

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3" data-testid="shoot-days">
        {project.schedule.map((d, i) => {
          const load = dayLoad(d, bd.scenes);
          return (
            <Card key={d.id} className="p-4 space-y-3 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <div className="grid place-items-center size-10 rounded-xl bg-gold/15 text-gold font-bold tabular-nums">{num(i + 1)}</div>
                <div className="flex-1 min-w-[120px]">
                  <div className="font-semibold text-sm whitespace-nowrap">{formatDate(d.date, lang)}</div>
                  <div className="text-xs text-muted">{formatEighths(load)} {t('script.pages')} · {castForDay(d, bd.scenes).length} cast</div>
                </div>
                <input aria-label={t('schedule.callTime')} type="time" className="field field-sm w-32" value={d.callTime} onChange={(e) => updateItem('schedule', d.id, { callTime: e.target.value })} />
              </div>
              <input aria-label="date" type="date" className="field field-sm" value={d.date} onChange={(e) => updateItem('schedule', d.id, { date: e.target.value })} />
              <div className="space-y-1">
                {d.sceneNumbers.map((n) => {
                  const sc = bd.scenes.find((s) => s.number === n);
                  return sc ? <Strip key={n} scene={sc} onRemove={() => updateItem('schedule', d.id, { sceneNumbers: d.sceneNumbers.filter((x) => x !== n) })} /> : null;
                })}
              </div>
              {unscheduled.length > 0 && (
                <select aria-label="add scene" className="field field-sm" value="" onChange={(e) => updateItem('schedule', d.id, { sceneNumbers: [...d.sceneNumbers, Number(e.target.value)] })}>
                  <option value="">+ {t('script.scenes')}</option>
                  {unscheduled.map((s) => <option key={s.number} value={s.number}>{s.number}. {s.location}</option>)}
                </select>
              )}
              <input aria-label="notes" className="field field-sm" placeholder="Notes / location" value={d.notes} onChange={(e) => updateItem('schedule', d.id, { notes: e.target.value })} dir="auto" />
              <div className="flex justify-between">
                <Button size="sm" onClick={() => setSheet(i)}><Printer size={14} /> {t('schedule.callSheet')}</Button>
                <Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => removeItem('schedule', d.id)}><Trash2 size={14} /></Button>
              </div>
            </Card>
          );
        })}
      </div>
      {sheet !== null && project.schedule[sheet] && <CallSheet project={project} day={project.schedule[sheet]} index={sheet} scenes={bd.scenes} onClose={() => setSheet(null)} />}
    </div>
  );
}

function ProductionTimeline({ project }: { project: Project }) {
  const { t, p, lang, num } = useT();
  const patch = useProjects((s) => s.patch);
  const spans = phaseTimeline(project.startDate, project.format, project.shootDays);
  return (
    <Card className="p-5 space-y-4">
      <div className="flex flex-wrap gap-4">
        <Field label={t('project.start')}><input type="date" className="field" value={project.startDate} onChange={(e) => patch({ startDate: e.target.value })} /></Field>
        <Field label={t('project.shootDays')}><input type="number" min={1} className="field w-28" value={project.shootDays} onChange={(e) => patch({ shootDays: Math.max(1, Number(e.target.value)) })} /></Field>
      </div>
      <ol className="relative border-s border-line ms-3 space-y-6">
        {spans.map((s, i) => {
          const ph = PIPELINE[i];
          return (
            <li key={s.phaseId} className="ms-6">
              <span className="absolute -start-[9px] size-4 rounded-full ring-4 ring-ink" style={{ background: ph.color }} />
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-semibold">{p(ph.title)}</h3>
                <Badge color={ph.color}>{num(s.weeks)} {t('common.weeks')}</Badge>
              </div>
              <div className="text-sm text-muted">{formatDate(s.start, lang, { year: 'numeric', month: 'long', day: 'numeric' })} → {formatDate(s.end, lang, { year: 'numeric', month: 'long', day: 'numeric' })}</div>
              <div className="mt-1 text-xs text-muted">{ph.steps.map((x) => p(x.title)).join(' · ')}</div>
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

export function SchedulePage() {
  const { t } = useT();
  const [tab, setTab] = useState<'shoot' | 'timeline'>('shoot');
  return (
    <RequireProject title={t('schedule.title')}>
      {(project) => (
        <div>
          <PageHeader title={t('schedule.title')} sub={project.title} actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'shoot', label: t('schedule.shoot') }, { id: 'timeline', label: t('schedule.timeline') }]} />} />
          {tab === 'shoot' ? <ShootingSchedule project={project} /> : <ProductionTimeline project={project} />}
        </div>
      )}
    </RequireProject>
  );
}
