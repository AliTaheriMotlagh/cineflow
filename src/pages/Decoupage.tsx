import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Camera, Check, Download, Lamp, Package, PenTool, Play, Plus, Printer, RectangleHorizontal, Trash2, User } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { toast } from '@/store/toast';
import type { DiagramItem, DiagramKind, Project, Shot } from '@/store/types';
import { parseScreenplay } from '@/domain/screenplay';
import { uid } from '@/domain/id';
import { toPersianDigits } from '@/domain/numbers';
import { ANGLES, MOVES, SHOT_SIZES } from '@/data/shots';
import { MOVE_LIBRARY } from '@/data/moves';
import { Badge, Button, Card, PageHeader, Tabs, download } from '@/components/ui';
import { NumberField, SelectField, Slider, TextField } from '@/components/form';
import { MoveAnimation } from '@/components/MoveAnimation';
import { RequireProject } from '@/components/RequireProject';

const LENSES = ['14mm', '18mm', '24mm', '28mm', '35mm', '50mm', '85mm', '100mm', '135mm'];
const fmtDur = (s: number, fa: boolean) => {
  const out = `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  return fa ? toPersianDigits(out) : out;
};

function useScenes(project: Project) {
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  return bd.scenes.length ? bd.scenes : [{ number: 1, heading: '—', location: '', intExt: 'INT' as const, time: 'DAY' as const, characters: [], lines: 0, eighths: 1, synopsis: '' }];
}

function ShotTable({ project }: { project: Project }) {
  const { t, lang, num } = useT();
  const fa = lang === 'fa';
  const { addItem, updateItem, removeItem } = useProjects();
  const scenes = useScenes(project);
  const [scene, setScene] = useState(scenes[0].number);
  const shots = project.shots.filter((s) => s.scene === scene);
  const sc = scenes.find((s) => s.number === scene);
  const total = shots.reduce((a, s) => a + (s.duration ?? 0), 0);
  const csv = () =>
    ['Scene,Shot,Size,Angle,Movement,Lens,Seconds,Description,Dialogue,Sound,Notes,Done', ...project.shots.map((s, i) => [s.scene, i + 1, s.size, s.angle, s.movement, s.lens, s.duration ?? '', s.description, s.dialogue ?? '', s.sound ?? '', s.notes ?? '', s.done].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))].join('\n');
  const toFrame = (s: Shot) => {
    if (project.storyboard.some((f) => f.shotId === s.id)) return toast(t('dc.frameMade'), 'info');
    addItem('storyboard', { id: uid('f'), shotId: s.id, scene: s.scene, size: s.size, movement: s.movement, action: s.description, dialogue: s.dialogue ?? '', duration: s.duration ?? 3 });
    toast(t('dc.frameMade'));
  };

  return (
    <div className="space-y-4">
      <datalist id="angles">{ANGLES.map((a) => <option key={a.en} value={a[lang]} />)}</datalist>
      <datalist id="lenses">{LENSES.map((l) => <option key={l} value={l} />)}</datalist>
      <Card className="p-4 flex flex-wrap items-end gap-3 no-print">
        <SelectField className="w-80 max-w-full" label={t('sb.scene')} value={String(scene)} onChange={(v) => setScene(Number(v))} options={scenes.map((s) => ({ value: String(s.number), label: `${num(s.number)}. ${s.heading}` }))} />
        <Button variant="primary" onClick={() => addItem('shots', { id: uid('s'), scene, size: 'WS', angle: ANGLES[0][lang], movement: 'Static', lens: '35mm', description: '', done: false, duration: 4 })}><Plus size={16} /> {t('script.addShot')}</Button>
        <Button onClick={() => download(`${project.title}-decoupage.csv`, '﻿' + csv(), 'text/csv')}><Download size={16} /> CSV</Button>
        <Button onClick={() => window.print()}><Printer size={16} /> {t('dc.print')}</Button>
        <div className="ms-auto flex gap-2">
          <Badge color="#f5b942" className="text-xs px-3 py-1">{num(shots.length)} {t('dc.shots')}</Badge>
          <Badge color="#5fa8d3" className="text-xs px-3 py-1" >{t('dc.total')}: <span data-testid="scene-duration">{fmtDur(total, fa)}</span></Badge>
        </div>
      </Card>
      {sc?.synopsis && <p className="text-sm text-muted" dir="auto">{sc.synopsis}</p>}
      <Card className="overflow-x-auto print-area">
        <table className="w-full text-sm min-w-[1200px]">
          <thead className="text-xs text-muted">
            <tr className="[&>th]:px-2 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
              <th>#</th><th>{t('dc.size')}</th><th>{t('dc.angle')}</th><th>{t('dc.move')}</th><th>{t('dc.lens')}</th><th>{t('dc.dur')}</th><th>{t('dc.desc')}</th><th>{t('dc.dialogue')}</th><th>{t('dc.sound')}</th><th />
            </tr>
          </thead>
          <tbody>
            {shots.map((s, i) => (
              <tr key={s.id} className={clsx('border-t border-line/60 [&>td]:px-2 [&>td]:py-1.5 align-top', s.done && 'opacity-60')}>
                <td>
                  <button aria-label={`shot ${i + 1} done`} onClick={() => updateItem('shots', s.id, { done: !s.done })} className={`grid place-items-center size-7 rounded-md border text-xs font-bold ${s.done ? 'bg-mint border-mint text-ink' : 'border-white/25 text-gold'}`}>{s.done ? <Check size={13} /> : num(i + 1)}</button>
                </td>
                <td className="w-40"><SelectField size="sm" ariaLabel="size" value={s.size} onChange={(v) => updateItem('shots', s.id, { size: v })} options={SHOT_SIZES.map((x) => ({ value: x.id, label: `${x.id} · ${x.label[lang]}` }))} /></td>
                <td className="w-32"><input list="angles" aria-label="angle" dir="auto" className="field field-sm" value={s.angle} onChange={(e) => updateItem('shots', s.id, { angle: e.target.value })} /></td>
                <td className="w-32"><SelectField size="sm" ariaLabel="movement" value={s.movement} onChange={(v) => updateItem('shots', s.id, { movement: v })} options={MOVES.map((x) => ({ value: x.id, label: x.label[lang] }))} /></td>
                <td className="w-24"><input list="lenses" aria-label="lens" dir="ltr" className="field field-sm" value={s.lens} onChange={(e) => updateItem('shots', s.id, { lens: e.target.value })} /></td>
                <td className="w-20"><NumberField size="sm" ariaLabel={t('dc.dur')} min={0} max={600} value={s.duration} allowEmpty onChange={(v) => updateItem('shots', s.id, { duration: v })} /></td>
                <td><textarea aria-label="description" rows={1} dir="auto" className="field field-sm resize-y min-w-[180px]" value={s.description} onChange={(e) => updateItem('shots', s.id, { description: e.target.value })} /></td>
                <td><textarea aria-label="dialogue" rows={1} dir="auto" className="field field-sm resize-y min-w-[140px]" value={s.dialogue ?? ''} onChange={(e) => updateItem('shots', s.id, { dialogue: e.target.value })} /></td>
                <td><input aria-label="sound" dir="auto" className="field field-sm min-w-[100px]" value={s.sound ?? ''} onChange={(e) => updateItem('shots', s.id, { sound: e.target.value })} /></td>
                <td className="whitespace-nowrap no-print">
                  <Button size="sm" variant="ghost" title={t('dc.toFrame')} aria-label={t('dc.toFrame')} onClick={() => toFrame(s)}><PenTool size={14} /></Button>
                  <Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => removeItem('shots', s.id)}><Trash2 size={14} /></Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!shots.length && <p className="p-8 text-center text-sm text-muted">{t('script.addShot')} ↑</p>}
      </Card>
    </div>
  );
}

const KINDS: { id: DiagramKind; icon: React.ReactNode; key: 'dc.camera' | 'dc.actor' | 'dc.light' | 'dc.prop' | 'dc.wall'; color: string }[] = [
  { id: 'camera', icon: <Camera size={15} />, key: 'dc.camera', color: '#f5b942' },
  { id: 'actor', icon: <User size={15} />, key: 'dc.actor', color: '#5fa8d3' },
  { id: 'light', icon: <Lamp size={15} />, key: 'dc.light', color: '#fde68a' },
  { id: 'prop', icon: <Package size={15} />, key: 'dc.prop', color: '#9b8afb' },
  { id: 'wall', icon: <RectangleHorizontal size={15} />, key: 'dc.wall', color: '#9a9aab' },
];

function DiagramShape({ it, selected, pos }: { it: DiagramItem; selected: boolean; pos: { x: number; y: number } }) {
  const k = KINDS.find((x) => x.id === it.kind)!;
  return (
    <g transform={`translate(${pos.x} ${pos.y}) rotate(${it.rot})`} style={{ cursor: 'grab' }}>
      {it.kind === 'camera' && (
        <>
          <path d="M0 0 L18 -9 L18 9 Z" fill={`${k.color}22`} stroke={`${k.color}66`} strokeWidth={0.3} />
          <rect x={-3.5} y={-2.5} width={6} height={5} rx={0.8} fill={k.color} />
          <rect x={2.3} y={-1.5} width={2} height={3} fill={k.color} />
        </>
      )}
      {it.kind === 'actor' && (
        <>
          <circle r={3.2} fill={k.color} />
          <path d="M3 0 L5 0" stroke="#fff" strokeWidth={0.8} />
        </>
      )}
      {it.kind === 'light' && (
        <>
          <path d="M0 0 L14 -6 L14 6 Z" fill="#fde68a22" />
          <circle r={2.6} fill={k.color} stroke="#000" strokeWidth={0.3} />
        </>
      )}
      {it.kind === 'prop' && <rect x={-3} y={-3} width={6} height={6} rx={1} fill={k.color} />}
      {it.kind === 'wall' && <rect x={-15} y={-0.8} width={30} height={1.6} fill={k.color} />}
      {selected && <circle r={5.5} fill="none" stroke="#fff" strokeDasharray="1 1" strokeWidth={0.4} />}
      <text y={it.kind === 'wall' ? -2.5 : 7} textAnchor="middle" fontSize={2.6} fill="#ececf1" transform={`rotate(${-it.rot})`} style={{ pointerEvents: 'none' }}>{it.label}</text>
    </g>
  );
}

function Blocking({ project }: { project: Project }) {
  const { t, lang, num } = useT();
  const { addItem, updateItem } = useProjects();
  const scenes = useScenes(project);
  const [scene, setScene] = useState(scenes[0].number);
  const [sel, setSel] = useState<string | null>(null);
  const [anim, setAnim] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<{ id: string; end?: boolean } | null>(null);
  const diagram = project.diagrams.find((d) => d.scene === scene);
  const items = diagram?.items ?? [];
  const selected = items.find((i) => i.id === sel);

  const setItems = (next: DiagramItem[]) => {
    if (diagram) updateItem('diagrams', diagram.id, { items: next });
    else addItem('diagrams', { id: uid('g'), scene, items: next });
  };
  const patchItem = (id: string, p: Partial<DiagramItem>) => setItems(items.map((i) => (i.id === id ? { ...i, ...p } : i)));
  const pt = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return { x: Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100)), y: Math.max(0, Math.min(70, ((e.clientY - r.top) / r.height) * 70)) };
  };
  useEffect(() => {
    if (anim === null) return;
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 3000);
      setAnim(p);
      if (p < 1) raf = requestAnimationFrame(tick);
      else setTimeout(() => setAnim(null), 600);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [anim === null]);
  const posOf = (it: DiagramItem) => {
    if (anim === null || it.toX === undefined || it.toY === undefined) return { x: it.x, y: it.y };
    const e = anim < 0.5 ? 2 * anim * anim : 1 - (-2 * anim + 2) ** 2 / 2;
    return { x: it.x + (it.toX - it.x) * e, y: it.y + (it.toY - it.y) * e };
  };

  return (
    <div className="grid lg:grid-cols-[1fr_300px] gap-4">
      <div className="space-y-3">
        <Card className="p-3 flex flex-wrap items-end gap-2">
          <SelectField className="w-64 max-w-full" label={t('sb.scene')} value={String(scene)} onChange={(v) => { setScene(Number(v)); setSel(null); }} options={scenes.map((s) => ({ value: String(s.number), label: `${num(s.number)}. ${s.heading}` }))} />
          {KINDS.map((k) => (
            <Button key={k.id} size="sm" onClick={() => { const id = uid('i'); const n = items.length; setItems([...items, { id, kind: k.id, x: 20 + ((n * 17) % 60), y: 18 + ((n * 11) % 36), rot: k.id === 'camera' ? 0 : 0, label: t(k.key) }]); setSel(id); }}>
              <span style={{ color: k.color }}>{k.icon}</span> {t(k.key)}
            </Button>
          ))}
          <Button size="sm" variant="primary" className="ms-auto" disabled={!items.some((i) => i.toX !== undefined)} onClick={() => setAnim(0)}><Play size={14} /> {t('mv.play')}</Button>
        </Card>
        <div className="rounded-2xl border border-line overflow-hidden bg-[#0f1118] touch-none">
          <svg
            ref={svg}
            viewBox="0 0 100 70"
            className="w-full h-auto select-none"
            role="img"
            aria-label={t('dc.blocking')}
            onPointerMove={(e) => {
              if (!drag.current) return;
              const p = pt(e);
              if (drag.current.end) patchItem(drag.current.id, { toX: p.x, toY: p.y });
              else patchItem(drag.current.id, { x: p.x, y: p.y });
            }}
            onPointerUp={() => (drag.current = null)}
            onPointerLeave={() => (drag.current = null)}
            onPointerDown={(e) => e.target === svg.current && setSel(null)}
          >
            <defs>
              <pattern id="grid" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0 L0 0 0 5" fill="none" stroke="#ffffff10" strokeWidth={0.2} /></pattern>
              <marker id="arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L10 5 L0 10 z" fill="#f5b942" /></marker>
            </defs>
            <rect width="100" height="70" fill="url(#grid)" />
            {items.filter((i) => i.toX !== undefined).map((i) => (
              <g key={`m${i.id}`}>
                <line x1={i.x} y1={i.y} x2={i.toX} y2={i.toY} stroke="#f5b942" strokeWidth={0.5} strokeDasharray="1.5 1" markerEnd="url(#arrow)" />
                <circle cx={i.toX} cy={i.toY} r={1.6} fill="#f5b942" style={{ cursor: 'move' }} onPointerDown={(e) => { e.stopPropagation(); drag.current = { id: i.id, end: true }; setSel(i.id); }} />
              </g>
            ))}
            {items.map((i) => (
              <g key={i.id} onPointerDown={(e) => { e.stopPropagation(); drag.current = { id: i.id }; setSel(i.id); }}>
                <DiagramShape it={i} selected={sel === i.id} pos={posOf(i)} />
              </g>
            ))}
          </svg>
        </div>
        <p className="text-xs text-muted">{t('dc.dragHint')}</p>
      </div>
      <Card className="p-4 h-fit space-y-4">
        {selected ? (
          <>
            <TextField label={t('dc.label')} value={selected.label} onChange={(v) => patchItem(selected.id, { label: v })} />
            <Slider label={t('dc.rotate')} min={-180} max={180} value={selected.rot} onChange={(v) => patchItem(selected.id, { rot: v })} format={(v) => `${lang === 'fa' ? toPersianDigits(v) : v}°`} />
            {selected.kind !== 'wall' && selected.toX === undefined && <Button className="w-full" onClick={() => patchItem(selected.id, { toX: Math.min(95, selected.x + 20), toY: selected.y })}>{t('dc.addMove')}</Button>}
            {selected.toX !== undefined && <Button className="w-full" variant="ghost" onClick={() => patchItem(selected.id, { toX: undefined, toY: undefined })}>✕ {t('dc.addMove')}</Button>}
            <Button className="w-full" variant="danger" onClick={() => { setItems(items.filter((i) => i.id !== selected.id)); setSel(null); }}><Trash2 size={14} /> {t('common.delete')}</Button>
          </>
        ) : (
          <p className="text-sm text-muted">{t('dc.dragHint')}</p>
        )}
      </Card>
    </div>
  );
}

function SizeGuide() {
  const { lang } = useT();
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {SHOT_SIZES.map((s) => (
        <Card key={s.id} className="p-3">
          <div className="relative aspect-video rounded-lg overflow-hidden bg-gradient-to-b from-[#26314a] to-[#3a2c18]">
            <svg viewBox="-50 -28 100 56" className="absolute inset-0 w-full h-full">
              <g transform={`scale(${s.show}) translate(0 ${s.id === 'ECU' ? 26 : s.id === 'CU' || s.id === 'INSERT' ? 20 : s.id === 'MCU' ? 14 : 8})`}>
                <circle cx="0" cy="-16" r="5" fill="#ececf1" />
                <circle cx="-1.8" cy="-16.5" r="0.7" fill="#111" />
                <circle cx="1.8" cy="-16.5" r="0.7" fill="#111" />
                <rect x="-6" y="-10" width="12" height="16" rx="3" fill="#ef6461" />
                <rect x="-5" y="6" width="4" height="13" fill="#5fa8d3" />
                <rect x="1" y="6" width="4" height="13" fill="#5fa8d3" />
              </g>
              {s.id === 'OTS' && <ellipse cx="-34" cy="18" rx="22" ry="20" fill="#0008" />}
            </svg>
            <span className="absolute top-2 start-2 rounded bg-black/70 px-2 py-0.5 text-xs font-bold text-gold">{s.id}</span>
          </div>
          <div className="mt-2 font-medium">{s.label[lang]}</div>
        </Card>
      ))}
    </div>
  );
}

export function MovesLibrary() {
  const { lang } = useT();
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
      {MOVE_LIBRARY.map((m) => (
        <Card key={m.id} className="p-3 space-y-2">
          <MoveAnimation kind={m.id} />
          <div className="font-semibold">{m.name[lang]}</div>
          <p className="text-xs text-muted">{m.what[lang]}</p>
          <p className="text-xs text-fg/80">🎬 {m.why[lang]}</p>
        </Card>
      ))}
    </div>
  );
}

function DecoupageView({ project }: { project: Project }) {
  const { t } = useT();
  const [tab, setTab] = useState<'table' | 'blocking' | 'guide' | 'moves'>('table');
  return (
    <div>
      <PageHeader
        title={t('dc.title')}
        sub={t('dc.sub')}
        actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'table', label: t('dc.table') }, { id: 'blocking', label: t('dc.blocking') }, { id: 'guide', label: t('dc.guide') }, { id: 'moves', label: t('mv.title') }]} />}
      />
      {tab === 'table' && <ShotTable project={project} />}
      {tab === 'blocking' && <Blocking project={project} />}
      {tab === 'guide' && <SizeGuide />}
      {tab === 'moves' && <MovesLibrary />}
    </div>
  );
}

export function DecoupagePage() {
  const { t } = useT();
  return <RequireProject title={t('dc.title')}>{(p) => <DecoupageView project={p} />}</RequireProject>;
}
