import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import clsx from 'clsx';
import { ArrowLeft, Check, GraduationCap, Plus, Trash2 } from 'lucide-react';
import { useT, type Key } from '@/i18n';
import { useActiveProject, useProjects } from '@/store/projects';
import type { CostumeEntry, Project } from '@/store/types';
import { parseScreenplay } from '@/domain/screenplay';
import { uid } from '@/domain/id';
import { ALL_STEPS, PIPELINE } from '@/data/pipeline';
import { ROLE_BY_ID } from '@/data/roles';
import { Badge, Button, Card, Empty, PageHeader } from '@/components/ui';
import { TextField } from '@/components/form';
import { Icon } from '@/components/icons';
import { NAV_ITEMS } from '@/components/nav';

type DeskId = 'director' | 'dop' | 'editor' | 'costume' | 'design' | 'sound' | 'producer' | 'ad' | 'actor';
const DESKS: { id: DeskId; key: Key; role: string; tools: string[]; color: string }[] = [
  { id: 'director', key: 'desk.director', role: 'director', tools: ['/decoupage', '/storyboard', '/moodboard', '/casting', '/script', '/locations'], color: '#f5b942' },
  { id: 'dop', key: 'desk.dop', role: 'dop', tools: ['/gear', '/decoupage', '/storyboard', '/locations', '/calculators', '/moodboard'], color: '#5fa8d3' },
  { id: 'editor', key: 'desk.editor', role: 'editor', tools: ['/edit', '/decoupage', '/storyboard', '/script'], color: '#9b8afb' },
  { id: 'costume', key: 'desk.costume', role: 'costume', tools: ['/moodboard', '/casting', '/script', '/budget'], color: '#e0457b' },
  { id: 'design', key: 'desk.design', role: 'production_designer', tools: ['/moodboard', '/locations', '/storyboard', '/budget'], color: '#4fd1a5' },
  { id: 'sound', key: 'desk.sound', role: 'sound_mixer', tools: ['/gear', '/locations', '/edit', '/schedule'], color: '#ef6461' },
  { id: 'producer', key: 'desk.producer', role: 'producer', tools: ['/budget', '/schedule', '/casting', '/locations', '/pipeline'], color: '#f5b942' },
  { id: 'ad', key: 'desk.ad', role: 'ad1', tools: ['/schedule', '/script', '/decoupage', '/locations', '/casting'], color: '#5fa8d3' },
  { id: 'actor', key: 'desk.actor', role: 'actor', tools: ['/script', '/schedule', '/academy'], color: '#9b8afb' },
];

const STATUS: CostumeEntry['status'][] = ['idea', 'sourced', 'fitted', 'ready'];
const STATUS_COLOR = { idea: '#9a9aab', sourced: '#5fa8d3', fitted: '#f5b942', ready: '#4fd1a5' } as const;

function CostumePlot({ project }: { project: Project }) {
  const { t, num } = useT();
  const { addItem, updateItem, removeItem } = useProjects();
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  if (!bd.characters.length) return <Card><Empty icon={<Icon name="Shirt" />} title={t('desk.noScript')} /></Card>;
  return (
    <Card className="overflow-x-auto">
      <table className="w-full text-sm min-w-[720px]">
        <thead>
          <tr className="text-xs text-muted [&>th]:p-2 [&>th]:text-start">
            <th>{t('desk.character')}</th>
            {bd.scenes.map((s) => <th key={s.number} title={s.heading}>{t('sb.scene')} {num(s.number)}</th>)}
          </tr>
        </thead>
        <tbody>
          {bd.characters.map((c) => (
            <tr key={c.name} className="border-t border-line/60 align-top">
              <td className="p-2 font-medium whitespace-nowrap" dir="auto">{c.name}</td>
              {bd.scenes.map((s) => {
                if (!s.characters.includes(c.name)) return <td key={s.number} className="p-2 text-muted/30">—</td>;
                const e = project.costumes.find((x) => x.character === c.name && x.scene === s.number);
                if (!e) {
                  return (
                    <td key={s.number} className="p-2">
                      <button aria-label={`${t('desk.addCostume')} ${c.name} ${s.number}`} onClick={() => addItem('costumes', { id: uid('cs'), character: c.name, scene: s.number, description: '', colors: [], status: 'idea' })} className="grid place-items-center w-full h-16 rounded-lg border border-dashed border-line text-muted hover:text-gold hover:border-gold/50"><Plus size={14} /></button>
                    </td>
                  );
                }
                return (
                  <td key={s.number} className="p-2 min-w-[150px]">
                    <div className="rounded-lg border p-2 space-y-1.5" style={{ borderColor: `${STATUS_COLOR[e.status]}88` }}>
                      <textarea aria-label={t('desk.costumeDesc')} dir="auto" rows={2} placeholder={t('desk.costumeDesc')} className="w-full bg-transparent text-xs resize-none" value={e.description} onChange={(ev) => updateItem('costumes', e.id, { description: ev.target.value })} />
                      <div className="flex items-center gap-1">
                        {e.colors.map((col, i) => <button key={i} aria-label={col} className="size-4 rounded-full border border-white/20" style={{ background: col }} onClick={() => updateItem('costumes', e.id, { colors: e.colors.filter((_, j) => j !== i) })} />)}
                        {e.colors.length < 4 && <input type="color" aria-label={t('desk.colors')} className="size-4 bg-transparent cursor-pointer" onChange={(ev) => updateItem('costumes', e.id, { colors: [...e.colors, ev.target.value] })} />}
                        <select aria-label={t('desk.status')} className="ms-auto bg-transparent text-[10px]" style={{ color: STATUS_COLOR[e.status] }} value={e.status} onChange={(ev) => updateItem('costumes', e.id, { status: ev.target.value as CostumeEntry['status'] })}>
                          {STATUS.map((st) => <option key={st} value={st}>{t(`desk.st.${st}` as Key)}</option>)}
                        </select>
                        <button aria-label={t('common.delete')} className="text-muted hover:text-ember" onClick={() => removeItem('costumes', e.id)}><Trash2 size={11} /></button>
                      </div>
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function SetsBoard({ project }: { project: Project }) {
  const { t } = useT();
  const { addItem, updateItem, removeItem } = useProjects();
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  const [name, setName] = useState('');
  const suggestions = bd.locations.map((l) => l.name).filter((n) => !project.sets.some((s) => s.name === n));
  return (
    <div className="space-y-3">
      <Card className="p-3 flex flex-wrap gap-2 items-end">
        <TextField className="flex-1 min-w-[200px]" label={t('desk.addSet')} value={name} onChange={setName} list="set-suggest" />
        <datalist id="set-suggest">{suggestions.map((s) => <option key={s} value={s} />)}</datalist>
        <Button variant="primary" onClick={() => { if (name.trim()) { addItem('sets', { id: uid('set'), name: name.trim(), notes: '', palette: [], items: [] }); setName(''); } }}><Plus size={16} /> {t('desk.addSet')}</Button>
        {suggestions.length > 0 && <Button onClick={() => suggestions.forEach((n) => addItem('sets', { id: uid('set'), name: n, notes: '', palette: [], items: [] }))}><Plus size={14} /> {t('script.locations')} ({suggestions.length})</Button>}
      </Card>
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3">
        {project.sets.map((s) => {
          const done = s.items.filter((i) => i.done).length;
          return (
            <Card key={s.id} className="p-4 space-y-3">
              <div className="flex items-center gap-2">
                <input aria-label={t('f.name')} className="flex-1 bg-transparent font-semibold" dir="auto" value={s.name} onChange={(e) => updateItem('sets', s.id, { name: e.target.value })} />
                <Badge color="#4fd1a5">{done}/{s.items.length}</Badge>
                <button aria-label={t('common.delete')} className="text-muted hover:text-ember" onClick={() => removeItem('sets', s.id)}><Trash2 size={14} /></button>
              </div>
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-muted me-1">{t('desk.palette')}</span>
                {s.palette.map((c, i) => <button key={i} aria-label={c} className="size-6 rounded-md border border-white/20" style={{ background: c }} onClick={() => updateItem('sets', s.id, { palette: s.palette.filter((_, j) => j !== i) })} />)}
                {s.palette.length < 6 && <input type="color" aria-label={t('desk.palette')} className="size-6 bg-transparent cursor-pointer" onChange={(e) => updateItem('sets', s.id, { palette: [...s.palette, e.target.value] })} />}
              </div>
              <ul className="space-y-1">
                {s.items.map((it) => (
                  <li key={it.id} className="flex items-center gap-2 text-sm">
                    <button aria-label={it.name} onClick={() => updateItem('sets', s.id, { items: s.items.map((x) => (x.id === it.id ? { ...x, done: !x.done } : x)) })} className={clsx('grid place-items-center size-5 rounded border', it.done ? 'bg-mint border-mint text-ink' : 'border-white/25')}>{it.done && <Check size={12} />}</button>
                    <span className={clsx('flex-1', it.done && 'line-through text-muted')} dir="auto">{it.name}</span>
                    <button aria-label={t('common.delete')} className="text-muted hover:text-ember" onClick={() => updateItem('sets', s.id, { items: s.items.filter((x) => x.id !== it.id) })}><Trash2 size={12} /></button>
                  </li>
                ))}
              </ul>
              <form onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); const v = String(f.get('item') ?? '').trim(); if (v) { updateItem('sets', s.id, { items: [...s.items, { id: uid('it'), name: v, done: false }] }); e.currentTarget.reset(); } }}>
                <input name="item" aria-label={t('desk.addItem')} placeholder={`+ ${t('desk.addItem')}`} dir="auto" className="field field-sm" />
              </form>
              <textarea aria-label={t('f.notes')} rows={2} dir="auto" placeholder={t('f.notes')} className="field field-sm resize-none" value={s.notes} onChange={(e) => updateItem('sets', s.id, { notes: e.target.value })} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function SceneIntentions({ project }: { project: Project }) {
  const { t, num } = useT();
  const { addItem, updateItem } = useProjects();
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  if (!bd.scenes.length) return <Card><Empty icon={<Icon name="Clapperboard" />} title={t('desk.noScript')} /></Card>;
  const fields = [['intent', 'desk.intent'], ['emotion', 'desk.emotion'], ['keyImage', 'desk.keyImage'], ['sound', 'desk.soundIdea']] as const;
  return (
    <div className="space-y-3">
      {bd.scenes.map((s) => {
        const n = project.sceneNotes.find((x) => x.scene === s.number);
        const set = (k: (typeof fields)[number][0], v: string) => (n ? updateItem('sceneNotes', n.id, { [k]: v }) : addItem('sceneNotes', { id: uid('sn'), scene: s.number, intent: '', emotion: '', keyImage: '', sound: '', [k]: v }));
        return (
          <Card key={s.number} className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <span className="grid place-items-center size-8 rounded-lg bg-gold/15 text-gold font-bold text-sm">{num(s.number)}</span>
              <span className="font-medium" dir="auto">{s.heading}</span>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
              {fields.map(([k, label]) => (
                <label key={k} className="block">
                  <span className="text-[11px] text-muted">{t(label)}</span>
                  <textarea rows={2} dir="auto" aria-label={`${t(label)} ${s.number}`} className="field field-sm resize-none mt-1" value={n?.[k] ?? ''} onChange={(e) => set(k, e.target.value)} />
                </label>
              ))}
            </div>
          </Card>
        );
      })}
    </div>
  );
}

function DeskView({ id }: { id: DeskId }) {
  const { t, p } = useT();
  const project = useActiveProject();
  const desk = DESKS.find((d) => d.id === id)!;
  const role = ROLE_BY_ID.get(desk.role)!;
  const steps = ALL_STEPS.filter((s) => s.roles.includes(desk.role));
  return (
    <div className="space-y-5">
      <Link to="/desks" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft size={14} className="rtl:rotate-180" /> {t('desk.title')}</Link>
      <PageHeader title={t(desk.key)} sub={p(role.dept)} actions={<Link to={`/academy/${role.id}`}><Button><GraduationCap size={16} /> {t('desk.learn')}</Button></Link>} />
      <section>
        <h2 className="text-xs uppercase tracking-widest text-muted mb-2">{t('desk.tools')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {desk.tools.map((to) => {
            const n = NAV_ITEMS.find((x) => x.to === to)!;
            return (
              <Link key={to} to={to}>
                <Card className="p-4 flex flex-col items-center gap-2 text-center hover:bg-white/[0.06] hover:-translate-y-0.5 transition">
                  <span className="grid place-items-center size-10 rounded-xl" style={{ background: `${desk.color}22`, color: desk.color }}>{n.icon}</span>
                  <span className="text-sm">{t(n.key)}</span>
                </Card>
              </Link>
            );
          })}
        </div>
      </section>
      {project && id === 'costume' && (<section><h2 className="font-semibold mb-2">{t('desk.costumePlot')}</h2><CostumePlot project={project} /></section>)}
      {project && id === 'design' && (<section><h2 className="font-semibold mb-2">{t('desk.sets')}</h2><SetsBoard project={project} /></section>)}
      {project && id === 'director' && (<section><h2 className="font-semibold mb-2">{t('desk.sceneNotes')}</h2><SceneIntentions project={project} /></section>)}
      <section>
        <h2 className="text-xs uppercase tracking-widest text-muted mb-2">{t('desk.steps')}</h2>
        <div className="flex flex-wrap gap-2">
          {steps.map((s) => (
            <Link key={s.id} to={`/pipeline/${s.id}`}><Badge color={PIPELINE.find((x) => x.id === s.phaseId)!.color} className="text-xs px-3 py-1.5">{p(s.title)}</Badge></Link>
          ))}
        </div>
      </section>
    </div>
  );
}

export function DesksPage() {
  const { t, p } = useT();
  const { desk } = useParams();
  if (desk && DESKS.some((d) => d.id === desk)) return <DeskView id={desk as DeskId} />;
  return (
    <div>
      <PageHeader title={t('desk.title')} sub={t('desk.sub')} />
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {DESKS.map((d) => {
          const role = ROLE_BY_ID.get(d.role)!;
          return (
            <Link key={d.id} to={`/desks/${d.id}`}>
              <Card className="p-5 h-full hover:-translate-y-1 hover:bg-white/[0.06] transition overflow-hidden" glow={d.color}>
                <div className="absolute -top-10 -end-10 size-32 rounded-full blur-2xl opacity-25" style={{ background: d.color }} />
                <span className="grid place-items-center size-12 rounded-2xl mb-3" style={{ background: `${d.color}22`, color: d.color }}><Icon name={role.icon} size={22} /></span>
                <div className="font-display text-xl font-semibold">{t(d.key)}</div>
                <div className="text-xs text-muted">{p(role.dept)}</div>
                <div className="flex flex-wrap gap-1 mt-3">
                  {d.tools.slice(0, 4).map((to) => <Badge key={to}>{t(NAV_ITEMS.find((x) => x.to === to)!.key)}</Badge>)}
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
