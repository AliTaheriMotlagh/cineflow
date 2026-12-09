import { useMemo, useState } from 'react';
import { Check, Download, FileText, Plus, Sparkles, Trash2 } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import type { Project, Shot } from '@/store/types';
import { formatEighths, parseScreenplay, SAMPLE_SCRIPT } from '@/domain/screenplay';
import { uid } from '@/domain/id';
import { Badge, Button, Card, Empty, PageHeader, Stat, Tabs, download } from '@/components/ui';
import { RequireProject } from '@/components/RequireProject';
import { stripColor } from './Schedule';

const SIZES: Shot['size'][] = ['EWS', 'WS', 'MS', 'MCU', 'CU', 'ECU', 'OTS', 'POV', 'INSERT'];
const MOVES: Shot['movement'][] = ['Static', 'Pan', 'Tilt', 'Dolly', 'Handheld', 'Gimbal', 'Crane', 'Drone', 'Zoom'];

function ShotList({ project }: { project: Project }) {
  const { t } = useT();
  const { addItem, updateItem, removeItem } = useProjects();
  const openAI = useUI((s) => s.openAI);
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  const [scene, setScene] = useState(bd.scenes[0]?.number ?? 1);
  const shots = project.shots.filter((s) => s.scene === scene);
  const sc = bd.scenes.find((s) => s.number === scene);
  const csv = () =>
    ['Scene,Shot,Size,Angle,Movement,Lens,Description,Done', ...project.shots.map((s, i) => [s.scene, i + 1, s.size, s.angle, s.movement, s.lens, `"${s.description.replace(/"/g, '""')}"`, s.done].join(','))].join('\n');

  return (
    <div className="space-y-4">
      <Card className="p-4 flex flex-wrap items-center gap-3">
        <select aria-label="scene" className="field w-auto max-w-full" value={scene} onChange={(e) => setScene(Number(e.target.value))}>
          {bd.scenes.length ? bd.scenes.map((s) => <option key={s.number} value={s.number}>{s.number}. {s.heading}</option>) : <option value={1}>Scene 1</option>}
        </select>
        <Button variant="primary" onClick={() => addItem('shots', { id: uid('s'), scene, size: 'WS', angle: 'Eye level', movement: 'Static', lens: '35mm', description: '', done: false })}><Plus size={16} /> {t('script.addShot')}</Button>
        <Button onClick={() => openAI('script', sc?.heading)}><Sparkles size={16} /> AI</Button>
        <Button className="ms-auto" onClick={() => download(`${project.title}-shotlist.csv`, csv(), 'text/csv')}><Download size={16} /> CSV</Button>
      </Card>
      {sc && <p className="text-sm text-muted" dir="auto">{sc.synopsis}</p>}
      <Card className="overflow-x-auto">
        <table className="w-full text-sm min-w-[760px]">
          <thead className="text-xs text-muted"><tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium"><th>#</th><th>Size</th><th>Angle</th><th>Movement</th><th>Lens</th><th>Description</th><th /></tr></thead>
          <tbody>
            {shots.map((s, i) => (
              <tr key={s.id} className="border-t border-line/60 [&>td]:px-3 [&>td]:py-1.5">
                <td>
                  <button aria-label={`shot ${i + 1} done`} onClick={() => updateItem('shots', s.id, { done: !s.done })} className={`grid place-items-center size-6 rounded-md border text-xs ${s.done ? 'bg-mint border-mint text-ink' : 'border-white/25'}`}>{s.done ? <Check size={12} /> : i + 1}</button>
                </td>
                <td><select aria-label="size" className="field field-sm w-24" value={s.size} onChange={(e) => updateItem('shots', s.id, { size: e.target.value as Shot['size'] })}>{SIZES.map((x) => <option key={x}>{x}</option>)}</select></td>
                <td><input aria-label="angle" className="field field-sm w-28" value={s.angle} onChange={(e) => updateItem('shots', s.id, { angle: e.target.value })} /></td>
                <td><select aria-label="movement" className="field field-sm w-28" value={s.movement} onChange={(e) => updateItem('shots', s.id, { movement: e.target.value as Shot['movement'] })}>{MOVES.map((x) => <option key={x}>{x}</option>)}</select></td>
                <td><input aria-label="lens" className="field field-sm w-20" value={s.lens} onChange={(e) => updateItem('shots', s.id, { lens: e.target.value })} /></td>
                <td><input aria-label="description" className="field field-sm" value={s.description} onChange={(e) => updateItem('shots', s.id, { description: e.target.value })} dir="auto" /></td>
                <td><Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => removeItem('shots', s.id)}><Trash2 size={14} /></Button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shots.length && <p className="p-6 text-center text-sm text-muted">{t('script.addShot')} ↑</p>}
      </Card>
    </div>
  );
}

function Breakdown({ project }: { project: Project }) {
  const { t, num } = useT();
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  if (!bd.scenes.length) return <Card><Empty icon={<FileText />} title={t('script.hint')} /></Card>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label={t('script.scenes')} value={<span data-testid="scene-count">{num(bd.scenes.length)}</span>} />
        <Stat label={t('script.pages')} value={num(bd.pages)} color="#5fa8d3" />
        <Stat label={t('script.characters')} value={num(bd.characters.length)} color="#9b8afb" />
        <Stat label={t('script.locations')} value={num(bd.locations.length)} color="#4fd1a5" />
      </div>
      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <Card className="overflow-x-auto">
          <table className="w-full text-sm min-w-[600px]">
            <thead className="text-xs text-muted"><tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium"><th>#</th><th>I/E</th><th>{t('script.locations')}</th><th>Time</th><th>{t('script.pages')}</th><th>{t('script.characters')}</th></tr></thead>
            <tbody>
              {bd.scenes.map((s) => (
                <tr key={s.number} className="border-t border-line/60 [&>td]:px-3 [&>td]:py-2">
                  <td><span className="inline-block w-1.5 h-4 rounded-sm me-2 align-middle" style={{ background: stripColor(s) }} />{s.number}</td>
                  <td>{s.intExt}</td>
                  <td dir="auto">{s.location}</td>
                  <td>{s.time}</td>
                  <td className="tabular-nums">{formatEighths(s.eighths)}</td>
                  <td className="text-xs text-muted" dir="auto">{s.characters.join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-2">{t('script.characters')}</h3>
            <ul className="space-y-1.5 text-sm">
              {bd.characters.map((c) => (
                <li key={c.name} className="flex justify-between gap-2"><span dir="auto">{c.name}</span><span className="text-xs text-muted">{c.scenes.length} sc · {c.dialogueLines} lines</span></li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <h3 className="font-semibold mb-2">{t('script.locations')}</h3>
            <ul className="space-y-1.5 text-sm">
              {bd.locations.map((l) => <li key={l.name} className="flex justify-between gap-2"><span dir="auto">{l.name}</span><Badge>{l.scenes.length}</Badge></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ScriptView({ project }: { project: Project }) {
  const { t } = useT();
  const patch = useProjects((s) => s.patch);
  const openAI = useUI((s) => s.openAI);
  const [tab, setTab] = useState<'editor' | 'breakdown' | 'shots'>('editor');
  const words = project.script.trim() ? project.script.trim().split(/\s+/).length : 0;
  return (
    <div>
      <PageHeader
        title={t('script.title')}
        sub={project.title}
        actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'editor', label: t('script.editor') }, { id: 'breakdown', label: t('script.breakdown') }, { id: 'shots', label: t('script.shots') }]} />}
      />
      {tab === 'editor' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <Button onClick={() => patch({ script: SAMPLE_SCRIPT })}>{t('script.sample')}</Button>
            <Button onClick={() => download(`${project.title}.fountain`, project.script)} disabled={!words}><Download size={16} /> .fountain</Button>
            <Button onClick={() => openAI('script')} disabled={!words}><Sparkles size={16} /> AI</Button>
            <span className="text-xs text-muted ms-auto">{words} words</span>
          </div>
          <p className="text-xs text-muted">{t('script.hint')}</p>
          <textarea
            aria-label={t('script.editor')}
            className="field font-mono text-[13px] leading-6 min-h-[65vh] bg-[#0b0b10]"
            dir="auto"
            spellCheck={false}
            value={project.script}
            onChange={(e) => patch({ script: e.target.value })}
            placeholder={'INT. KITCHEN - NIGHT\n\nSARA pours tea.\n\nSARA\nYou\'re late.'}
          />
        </div>
      )}
      {tab === 'breakdown' && <Breakdown project={project} />}
      {tab === 'shots' && <ShotList project={project} />}
    </div>
  );
}

export function ScriptPage() {
  const { t } = useT();
  return <RequireProject title={t('script.title')}>{(p) => <ScriptView project={p} />}</RequireProject>;
}
