import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ChevronLeft, ChevronRight, Circle, Download, Film, Play, Plus, Square, Trash2, Upload } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { toast } from '@/store/toast';
import type { Project } from '@/store/types';
import { clipLength, moveItem, parseSRT, readingSpeed, sequenceDuration, srtTime, subtitleAt, toEDL, toSRT, type Clip } from '@/domain/edit';
import { uid } from '@/domain/id';
import { toPersianDigits } from '@/domain/numbers';
import { Button, Card, Empty, PageHeader, Tabs, download } from '@/components/ui';
import { NumberField, SelectField } from '@/components/form';
import { RequireProject } from '@/components/RequireProject';

/** Object URLs for imported media live only for this browser session (files are never uploaded). */
const MEDIA = new Map<string, string>();
const keyOf = (f: File) => `${f.name}:${f.size}`;
const tc = (s: number, fa: boolean) => {
  const out = `${String(Math.floor(s / 60)).padStart(2, '0')}:${(s % 60).toFixed(1).padStart(4, '0')}`;
  return fa ? toPersianDigits(out) : out;
};

function RoughCut({ project }: { project: Project }) {
  const { t, lang } = useT();
  const fa = lang === 'fa';
  const { addItem, updateItem, removeItem, patch } = useProjects();
  const video = useRef<HTMLVideoElement>(null);
  const [activeId, setActiveId] = useState<string | null>(project.clips[0]?.id ?? null);
  const [, refresh] = useState(0);
  const [playingSeq, setPlayingSeq] = useState<number | null>(null);
  const [fps, setFps] = useState('24');
  const active = project.clips.find((c) => c.id === activeId);
  const seqClips = project.sequence.map((id) => project.clips.find((c) => c.id === id)).filter(Boolean) as Clip[];
  const total = sequenceDuration(project.sequence, project.clips);

  const importFiles = (files: FileList) => {
    for (const f of [...files].filter((x) => x.type.startsWith('video/') || /\.(mov|mp4|m4v|webm|mkv)$/i.test(x.name))) {
      const k = keyOf(f);
      MEDIA.set(k, URL.createObjectURL(f));
      const existing = project.clips.find((c) => c.mediaKey === k);
      if (existing) continue; // relinked
      const id = uid('c');
      addItem('clips', { id, name: f.name, duration: 0, in: 0, out: 0, note: '', circled: false, mediaKey: k });
      setActiveId(id);
    }
    refresh((n) => n + 1);
  };

  const src = active ? MEDIA.get(active.mediaKey) : undefined;
  const mark = (which: 'in' | 'out') => {
    if (!active || !video.current) return;
    const tNow = Math.round(video.current.currentTime * 100) / 100;
    if (which === 'in') updateItem('clips', active.id, { in: Math.min(tNow, active.out || tNow) });
    else updateItem('clips', active.id, { out: Math.max(tNow, active.in) });
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.closest('input,textarea,select')) return;
      if (e.key === 'i' || e.key === 'I') mark('in');
      if (e.key === 'o' || e.key === 'O') mark('out');
      if (e.key === ' ' && video.current) {
        e.preventDefault();
        if (video.current.paused) video.current.play();
        else video.current.pause();
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  });

  // Sequence playback: load each clip, play from in → out, then advance.
  useEffect(() => {
    if (playingSeq === null || !video.current) return;
    const c = seqClips[playingSeq];
    if (!c || !MEDIA.get(c.mediaKey)) {
      setPlayingSeq(null);
      return;
    }
    const v = video.current;
    v.src = MEDIA.get(c.mediaKey)!;
    const onLoaded = () => {
      v.currentTime = c.in;
      v.play().catch(() => undefined);
    };
    const onTime = () => {
      if (v.currentTime >= c.out) setPlayingSeq((i) => (i !== null && i < seqClips.length - 1 ? i + 1 : null));
    };
    v.addEventListener('loadedmetadata', onLoaded, { once: true });
    v.addEventListener('timeupdate', onTime);
    return () => v.removeEventListener('timeupdate', onTime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playingSeq]);

  if (!project.clips.length) {
    return (
      <Card className="border-dashed">
        <Empty icon={<Film />} title={t('ed.empty')}>
          <label className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium bg-gradient-to-r from-gold to-[#f08c3a] text-ink cursor-pointer">
            <Upload size={16} /> {t('ed.import')}
            <input type="file" accept="video/*" multiple className="hidden" aria-label={t('ed.import')} onChange={(e) => e.target.files && importFiles(e.target.files)} />
          </label>
        </Empty>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-[280px_1fr] gap-4">
        <Card className="p-3 h-fit space-y-2">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-sm">{t('ed.bin')}</h3>
            <label className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs bg-white/[0.06] hover:bg-white/10 cursor-pointer">
              <Plus size={12} /> {t('ed.import')}
              <input type="file" accept="video/*" multiple className="hidden" aria-label={t('ed.import')} onChange={(e) => e.target.files && importFiles(e.target.files)} />
            </label>
          </div>
          <ul className="space-y-1 max-h-[420px] overflow-y-auto">
            {project.clips.map((c) => (
              <li key={c.id}>
                <button onClick={() => { setActiveId(c.id); setPlayingSeq(null); }} className={clsx('w-full text-start rounded-xl px-3 py-2 text-sm border transition', activeId === c.id ? 'border-gold/60 bg-gold/10' : 'border-transparent hover:bg-white/[0.04]')}>
                  <div className="flex items-center gap-2">
                    {c.circled && <Circle size={10} className="text-gold fill-gold" />}
                    <span className="truncate flex-1" dir="ltr">{c.name}</span>
                    {!MEDIA.get(c.mediaKey) && <span className="size-2 rounded-full bg-ember" title={t('ed.relink')} />}
                  </div>
                  <div className="text-[11px] text-muted tabular-nums">{tc(c.in, fa)} → {tc(c.out, fa)}</div>
                </button>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-3 space-y-3">
          <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
            {src || playingSeq !== null ? (
              <video
                ref={video}
                src={playingSeq === null ? src : undefined}
                controls
                className="w-full h-full"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration;
                  if (active && playingSeq === null && !active.duration) updateItem('clips', active.id, { duration: d, out: active.out || d });
                }}
              />
            ) : (
              <div className="absolute inset-0 grid place-items-center text-sm text-muted p-6 text-center">{t('ed.relink')}</div>
            )}
          </div>
          {active && playingSeq === null && (
            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" onClick={() => mark('in')}>[ {t('ed.markIn')}</Button>
              <Button size="sm" onClick={() => mark('out')}>{t('ed.markOut')} ]</Button>
              <span className="text-xs text-muted tabular-nums">{tc(active.in, fa)} → {tc(active.out, fa)} · {tc(clipLength(active), fa)}</span>
              <Button size="sm" variant={active.circled ? 'primary' : 'ghost'} onClick={() => updateItem('clips', active.id, { circled: !active.circled })}><Circle size={12} /> {t('ed.circle')}</Button>
              <Button size="sm" variant="primary" className="ms-auto" disabled={clipLength(active) <= 0} onClick={() => { patch({ sequence: [...project.sequence, active.id] }); toast(t('ed.addSeq')); }}><Plus size={14} /> {t('ed.addSeq')}</Button>
              <Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => { removeItem('clips', active.id); setActiveId(null); }}><Trash2 size={14} /></Button>
              <textarea aria-label={t('ed.noteph')} placeholder={t('ed.noteph')} dir="auto" rows={2} className="field field-sm w-full" value={active.note} onChange={(e) => updateItem('clips', active.id, { note: e.target.value })} />
            </div>
          )}
        </Card>
      </div>

      <Card className="p-4 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold">{t('ed.sequence')}</h3>
          <span className="text-xs text-muted tabular-nums">{t('ed.total')}: <span data-testid="seq-total">{tc(total, fa)}</span></span>
          <div className="ms-auto flex flex-wrap gap-2 items-end">
            <SelectField size="sm" className="w-24" ariaLabel="fps" value={fps} onChange={setFps} options={['23.976', '24', '25', '30'].map((v) => ({ value: v, label: `${v} fps` }))} />
            {playingSeq === null ? (
              <Button size="sm" variant="primary" disabled={!seqClips.length} onClick={() => setPlayingSeq(0)}><Play size={14} /> {t('ed.playSeq')}</Button>
            ) : (
              <Button size="sm" onClick={() => { setPlayingSeq(null); video.current?.pause(); }}><Square size={14} /> {t('ed.stop')}</Button>
            )}
            <Button size="sm" disabled={!seqClips.length} onClick={() => download(`${project.title}.edl`, toEDL(project.title, project.sequence, project.clips, Math.round(Number(fps))))}><Download size={14} /> {t('ed.exportEdl')}</Button>
          </div>
        </div>
        <div className="flex gap-1 overflow-x-auto pb-2 min-h-[64px] rounded-xl bg-black/30 p-2" data-testid="timeline">
          {seqClips.map((c, i) => (
            <div key={`${c.id}-${i}`} className={clsx('shrink-0 rounded-lg p-2 text-[11px] border', playingSeq === i ? 'border-gold bg-gold/25' : 'border-sky/40 bg-sky/15')} style={{ width: `${Math.max(90, (clipLength(c) / Math.max(1, total)) * 900)}px` }}>
              <div className="truncate font-medium" dir="ltr">{c.name}</div>
              <div className="text-muted tabular-nums">{tc(clipLength(c), fa)}</div>
              <div className="flex gap-1 mt-1">
                <button aria-label="move earlier" onClick={() => patch({ sequence: moveItem(project.sequence, i, i - 1) })}><ChevronLeft size={12} className="rtl:rotate-180" /></button>
                <button aria-label="move later" onClick={() => patch({ sequence: moveItem(project.sequence, i, i + 1) })}><ChevronRight size={12} className="rtl:rotate-180" /></button>
                <button aria-label="remove from sequence" className="ms-auto hover:text-ember" onClick={() => patch({ sequence: project.sequence.filter((_, j) => j !== i) })}><Trash2 size={12} /></button>
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Subtitles({ project }: { project: Project }) {
  const { t, lang } = useT();
  const fa = lang === 'fa';
  const { addItem, updateItem, removeItem, patch } = useProjects();
  const video = useRef<HTMLVideoElement>(null);
  const [src, setSrc] = useState<string>();
  const [now, setNow] = useState(0);
  const subs = [...project.subtitles].sort((a, b) => a.start - b.start);
  const current = subtitleAt(subs, now);
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <Card className="p-3 space-y-3 h-fit lg:sticky lg:top-6">
        <div className="relative rounded-xl overflow-hidden bg-black aspect-video">
          {src ? <video ref={video} src={src} controls className="w-full h-full" onTimeUpdate={(e) => setNow(e.currentTarget.currentTime)} /> : <div className="absolute inset-0 grid place-items-center text-sm text-muted">{t('st.loadVideo')}</div>}
          {current && (
            <div className="absolute inset-x-0 bottom-12 flex justify-center pointer-events-none px-6">
              <span className="rounded bg-black/75 px-3 py-1 text-lg text-white text-center whitespace-pre-line" dir="auto">{current.text}</span>
            </div>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm border border-line hover:bg-white/[0.06] cursor-pointer">
            <Upload size={14} /> {t('st.loadVideo')}
            <input type="file" accept="video/*" className="hidden" aria-label={t('st.loadVideo')} onChange={(e) => { const f = e.target.files?.[0]; if (f) setSrc(URL.createObjectURL(f)); }} />
          </label>
          <Button size="sm" variant="primary" onClick={() => { const s = video.current?.currentTime ?? (subs.at(-1)?.end ?? 0); addItem('subtitles', { id: uid('st'), start: s, end: s + 2.5, text: '' }); }}><Plus size={14} /> {t('st.add')}</Button>
          <label className="inline-flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm border border-line hover:bg-white/[0.06] cursor-pointer">
            {t('st.import')}
            <input type="file" accept=".srt,text/plain" className="hidden" aria-label={t('st.import')} onChange={async (e) => { const f = e.target.files?.[0]; if (f) { patch({ subtitles: parseSRT(await f.text(), () => uid('st')) }); toast(t('common.saved')); } }} />
          </label>
          <Button size="sm" disabled={!subs.length} onClick={() => download(`${project.title}${fa ? '.fa' : ''}.srt`, '﻿' + toSRT(subs), 'application/x-subrip')}><Download size={14} /> {t('st.export')}</Button>
        </div>
      </Card>
      <div className="space-y-2">
        {!subs.length && <Card className="p-6 text-sm text-muted text-center">{t('st.empty')}</Card>}
        {subs.map((s, i) => {
          const fast = s.text && readingSpeed(s) > 17;
          return (
            <Card key={s.id} className={clsx('p-3 space-y-2', current?.id === s.id && 'border-gold/60')}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-gold w-6">{fa ? toPersianDigits(i + 1) : i + 1}</span>
                <NumberField size="sm" className="w-24" ariaLabel={t('st.start')} min={0} value={Math.round(s.start * 100) / 100} onChange={(v) => updateItem('subtitles', s.id, { start: v ?? 0 })} />
                <span>→</span>
                <NumberField size="sm" className="w-24" ariaLabel={t('st.end')} min={0} value={Math.round(s.end * 100) / 100} onChange={(v) => updateItem('subtitles', s.id, { end: v ?? 0 })} />
                <span className="text-muted tabular-nums" dir="ltr">{srtTime(s.start)}</span>
                {fast && <span className="text-ember">⚠ {t('st.fast')}</span>}
                <button className="ms-auto text-xs text-gold hover:underline" onClick={() => { if (video.current) video.current.currentTime = s.start; }}>▶</button>
                <button aria-label={t('common.delete')} className="text-muted hover:text-ember" onClick={() => removeItem('subtitles', s.id)}><Trash2 size={13} /></button>
              </div>
              <textarea aria-label={t('st.text')} rows={2} dir="auto" className="field field-sm" value={s.text} onChange={(e) => updateItem('subtitles', s.id, { text: e.target.value })} />
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function EditView({ project }: { project: Project }) {
  const { t } = useT();
  const [tab, setTab] = useState<'rough' | 'subs'>('rough');
  return (
    <div>
      <PageHeader title={t('ed.title')} sub={t('ed.sub')} actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'rough', label: t('ed.rough') }, { id: 'subs', label: t('ed.subs') }]} />} />
      {tab === 'rough' ? <RoughCut project={project} /> : <Subtitles project={project} />}
    </div>
  );
}

export function EditPage() {
  const { t } = useT();
  return <RequireProject title={t('ed.title')}>{(p) => <EditView project={p} />}</RequireProject>;
}
