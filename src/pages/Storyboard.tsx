import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronLeft, ChevronRight, ImagePlus, Pause, PenTool, Play, Plus, Printer, Trash2, Wand2 } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { toast } from '@/store/toast';
import type { Frame, Project } from '@/store/types';
import { parseScreenplay } from '@/domain/screenplay';
import { moveItem } from '@/domain/edit';
import { uid } from '@/domain/id';
import { MOVES, SHOT_SIZES, moveLabel, sizeLabel } from '@/data/shots';
import { mediaDel, mediaSet } from '@/lib/idb';
import { useMediaURL } from '@/lib/useMedia';
import { Badge, Button, Card, Empty, Modal, PageHeader } from '@/components/ui';
import { NumberField, SelectField, Segmented } from '@/components/form';
import { SketchCanvas } from '@/components/SketchCanvas';
import { RequireProject } from '@/components/RequireProject';

const ASPECTS = [
  { value: '1.78', label: '16:9' },
  { value: '1.85', label: '1.85' },
  { value: '2.39', label: '2.39' },
  { value: '1.33', label: '4:3' },
  { value: '0.5625', label: '9:16' },
];

function FrameImage({ k, version, className }: { k?: string; version: number; className?: string }) {
  const url = useMediaURL(k, version);
  return url ? <img src={url} alt="" className={className ?? 'absolute inset-0 w-full h-full object-cover'} /> : null;
}

function LocationBg({ project, frame, onUrl }: { project: Project; frame: Frame; onUrl: (u?: string) => void }) {
  const loc = project.locations.find((l) => l.id === frame.locationId);
  const url = useMediaURL(loc?.photoKeys[0]);
  useEffect(() => {
    onUrl(url);
  }, [url, onUrl]);
  return null;
}

function Animatic({ frames, versions, aspect, onClose }: { frames: Frame[]; versions: Record<string, number>; aspect: number; onClose: () => void }) {
  const { t, lang, num } = useT();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(true);
  const f = frames[i];
  useEffect(() => {
    if (!playing || !f) return;
    const id = setTimeout(() => (i < frames.length - 1 ? setI(i + 1) : setPlaying(false)), f.duration * 1000);
    return () => clearTimeout(id);
  }, [i, playing, f, frames.length]);
  const total = frames.reduce((a, x) => a + x.duration, 0);
  const elapsed = frames.slice(0, i).reduce((a, x) => a + x.duration, 0);
  return (
    <Modal open onClose={onClose} title={t('sb.play')} wide>
      <div className="relative rounded-xl overflow-hidden bg-black" style={{ aspectRatio: `${aspect}` }}>
        <AnimatePresence mode="wait">
          {f && (
            <motion.div key={f.id} className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <FrameImage k={f.imageKey} version={versions[f.id] ?? 0} className="w-full h-full object-contain" />
            </motion.div>
          )}
        </AnimatePresence>
        {f && (
          <div className="absolute inset-x-0 bottom-0 p-4 bg-gradient-to-t from-black/90 to-transparent">
            <div className="text-xs text-gold">{t('sb.scene')} {num(f.scene)} · {sizeLabel(f.size, lang)} · {moveLabel(f.movement, lang)}</div>
            <div className="text-sm" dir="auto">{f.action}</div>
            {f.dialogue && <div className="text-sm italic text-white/80" dir="auto">«{f.dialogue}»</div>}
          </div>
        )}
      </div>
      <div className="h-1 bg-white/10 rounded-full mt-3 overflow-hidden"><div className="h-full bg-gold transition-all" style={{ width: `${total ? ((elapsed + (f?.duration ?? 0)) / total) * 100 : 0}%` }} /></div>
      <div className="flex items-center justify-center gap-2 mt-3">
        <Button size="sm" variant="ghost" aria-label="previous" onClick={() => setI(Math.max(0, i - 1))}><ChevronLeft size={16} className="rtl:rotate-180" /></Button>
        <Button size="sm" variant="primary" aria-label={playing ? 'pause' : 'play'} onClick={() => { if (i === frames.length - 1 && !playing) setI(0); setPlaying(!playing); }}>{playing ? <Pause size={16} /> : <Play size={16} />}</Button>
        <Button size="sm" variant="ghost" aria-label="next" onClick={() => setI(Math.min(frames.length - 1, i + 1))}><ChevronRight size={16} className="rtl:rotate-180" /></Button>
        <span className="text-xs text-muted tabular-nums ms-2">{num(i + 1)} / {num(frames.length)}</span>
      </div>
    </Modal>
  );
}

function StoryboardView({ project }: { project: Project }) {
  const { t, lang, num } = useT();
  const { addItem, updateItem, removeItem, patch } = useProjects();
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  const [scene, setScene] = useState<string>('all');
  const [aspect, setAspect] = useState('1.78');
  const [editing, setEditing] = useState<Frame | null>(null);
  const [versions, setVersions] = useState<Record<string, number>>({});
  const [play, setPlay] = useState(false);
  const [locBg, setLocBg] = useState<string>();
  const frames = project.storyboard.filter((f) => scene === 'all' || String(f.scene) === scene);
  const editingUrl = useMediaURL(editing?.imageKey, editing ? versions[editing.id] ?? 0 : 0);

  const sceneOptions = [{ value: 'all', label: t('sb.allScenes') }, ...(bd.scenes.length ? bd.scenes.map((s) => ({ value: String(s.number), label: `${num(s.number)}. ${s.heading}` })) : [{ value: '1', label: `${t('sb.scene')} ${num(1)}` }])];
  const bump = (id: string) => setVersions((v) => ({ ...v, [id]: (v[id] ?? 0) + 1 }));

  const addFrame = () => addItem('storyboard', { id: uid('f'), scene: scene === 'all' ? bd.scenes[0]?.number ?? 1 : Number(scene), size: 'WS', movement: 'Static', action: '', dialogue: '', duration: 3 });
  const fromShots = () => {
    const have = new Set(project.storyboard.map((f) => f.shotId));
    const fresh = project.shots.filter((s) => !have.has(s.id));
    fresh.forEach((s) => addItem('storyboard', { id: uid('f'), shotId: s.id, scene: s.scene, size: s.size, movement: s.movement, action: s.description, dialogue: s.dialogue ?? '', duration: s.duration ?? 3 }));
    toast(`${num(fresh.length)} ${t('sb.frame')}`);
  };
  const upload = async (f: Frame, file: File) => {
    const key = f.imageKey ?? `sb-${f.id}`;
    await mediaSet(key, file);
    updateItem('storyboard', f.id, { imageKey: key });
    bump(f.id);
  };
  const move = (id: string, dir: number) => {
    const i = project.storyboard.findIndex((f) => f.id === id);
    patch({ storyboard: moveItem(project.storyboard, i, i + dir) });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={t('sb.title')}
        sub={t('sb.sub')}
        actions={
          <>
            <Button variant="primary" onClick={addFrame}><Plus size={16} /> {t('sb.addFrame')}</Button>
            <Button onClick={fromShots} disabled={!project.shots.length}><Wand2 size={16} /> {t('sb.fromShots')}</Button>
            <Button onClick={() => setPlay(true)} disabled={!frames.length}><Play size={16} /> {t('sb.play')}</Button>
            <Button onClick={() => window.print()} disabled={!frames.length}><Printer size={16} /></Button>
          </>
        }
      />
      <Card className="p-3 flex flex-wrap items-end gap-3 no-print">
        <SelectField className="w-72 max-w-full" label={t('sb.scene')} value={scene} onChange={setScene} options={sceneOptions} />
        <div>
          <div className="text-xs font-medium text-muted mb-1.5">{t('sb.aspect')}</div>
          <Segmented size="sm" ariaLabel={t('sb.aspect')} value={aspect} onChange={setAspect} options={ASPECTS} />
        </div>
      </Card>

      {!frames.length ? (
        <Card><Empty icon={<PenTool />} title={t('sb.empty')} /></Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4 print-area" data-testid="frames">
          {frames.map((f, i) => (
            <motion.div key={f.id} layout initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <Card className="overflow-hidden">
                <div className="relative bg-[#1a1a22] group" style={{ aspectRatio: aspect }}>
                  <FrameImage k={f.imageKey} version={versions[f.id] ?? 0} />
                  {!f.imageKey && <div className="absolute inset-0 grid place-items-center text-muted/40"><PenTool size={34} /></div>}
                  <span className="absolute top-2 start-2 rounded-md bg-black/70 px-2 py-0.5 text-xs font-bold text-gold">{num(i + 1)}</span>
                  <div className="absolute top-2 end-2 flex gap-1">
                    <Badge color="#f5b942" className="bg-black/70">{sizeLabel(f.size, lang)}</Badge>
                    <Badge color="#5fa8d3" className="bg-black/70">{moveLabel(f.movement, lang)}</Badge>
                  </div>
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition flex items-center justify-center gap-2 no-print">
                    <Button size="sm" variant="primary" onClick={() => setEditing(f)}><PenTool size={14} /> {t('sb.draw')}</Button>
                    <label className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs bg-white/15 hover:bg-white/25 cursor-pointer">
                      <ImagePlus size={14} /> {t('sb.upload')}
                      <input type="file" accept="image/*" className="hidden" aria-label={t('sb.upload')} onChange={(e) => e.target.files?.[0] && upload(f, e.target.files[0])} />
                    </label>
                  </div>
                </div>
                <div className="p-3 space-y-2">
                  <div className="grid grid-cols-3 gap-2">
                    <SelectField size="sm" ariaLabel={t('dc.size')} value={f.size} onChange={(v) => updateItem('storyboard', f.id, { size: v })} options={SHOT_SIZES.map((s) => ({ value: s.id, label: s.label[lang] }))} />
                    <SelectField size="sm" ariaLabel={t('dc.move')} value={f.movement} onChange={(v) => updateItem('storyboard', f.id, { movement: v })} options={MOVES.map((s) => ({ value: s.id, label: s.label[lang] }))} />
                    <NumberField size="sm" ariaLabel={t('sb.duration')} min={0.5} max={60} value={f.duration} onChange={(v) => updateItem('storyboard', f.id, { duration: v ?? 3 })} suffix={t('common.sec')} />
                  </div>
                  <textarea aria-label={t('sb.action')} placeholder={t('sb.action')} rows={2} dir="auto" className="field field-sm resize-none" value={f.action} onChange={(e) => updateItem('storyboard', f.id, { action: e.target.value })} />
                  <input aria-label={t('sb.dialogue')} placeholder={t('sb.dialogue')} dir="auto" className="field field-sm" value={f.dialogue} onChange={(e) => updateItem('storyboard', f.id, { dialogue: e.target.value })} />
                  {project.locations.length > 0 && (
                    <SelectField size="sm" ariaLabel={t('nav.locations')} value={f.locationId ?? ''} onChange={(v) => updateItem('storyboard', f.id, { locationId: v || undefined })} options={[{ value: '', label: `— ${t('nav.locations')}` }, ...project.locations.map((l) => ({ value: l.id, label: l.name }))]} />
                  )}
                  <div className="flex items-center justify-between no-print">
                    <div className="flex gap-1">
                      <Button size="sm" variant="ghost" aria-label="move back" onClick={() => move(f.id, -1)}><ChevronLeft size={14} className="rtl:rotate-180" /></Button>
                      <Button size="sm" variant="ghost" aria-label="move forward" onClick={() => move(f.id, 1)}><ChevronRight size={14} className="rtl:rotate-180" /></Button>
                    </div>
                    <span className="text-[11px] text-muted">{t('sb.scene')} {num(f.scene)}</span>
                    <Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => { if (f.imageKey) mediaDel(f.imageKey); removeItem('storyboard', f.id); }}><Trash2 size={14} /></Button>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {editing && (
        <Modal open onClose={() => setEditing(null)} title={`${t('sk.title')} — ${sizeLabel(editing.size, lang)}`} wide>
          <LocationBg project={project} frame={editing} onUrl={setLocBg} />
          <SketchCanvas
            aspect={Number(aspect)}
            initial={editingUrl}
            background={editing.imageKey ? undefined : locBg}
            onSave={async (png) => {
              const key = editing.imageKey ?? `sb-${editing.id}`;
              await mediaSet(key, png);
              updateItem('storyboard', editing.id, { imageKey: key });
              bump(editing.id);
              setEditing(null);
              toast(t('common.saved'));
            }}
          />
        </Modal>
      )}
      {play && <Animatic frames={frames} versions={versions} aspect={Number(aspect)} onClose={() => setPlay(false)} />}
    </div>
  );
}

export function StoryboardPage() {
  const { t } = useT();
  return <RequireProject title={t('sb.title')}>{(p) => <StoryboardView project={p} />}</RequireProject>;
}
