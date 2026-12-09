import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { Images, Palette, StickyNote, Trash2, Upload } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { toast } from '@/store/toast';
import type { MoodItem, Project } from '@/store/types';
import { contrastText, extractPalette } from '@/domain/color';
import { uid } from '@/domain/id';
import { mediaDel, mediaSet } from '@/lib/idb';
import { useMediaURL } from '@/lib/useMedia';
import { Button, Card, Empty, Modal, PageHeader } from '@/components/ui';
import { RequireProject } from '@/components/RequireProject';

/** Reads a small thumbnail of an image file and extracts its dominant colours. */
async function paletteOf(file: Blob): Promise<string[]> {
  try {
    const url = URL.createObjectURL(file);
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = rej;
      i.src = url;
    });
    const c = document.createElement('canvas');
    const s = 80 / Math.max(img.width, img.height);
    c.width = Math.max(1, Math.round(img.width * s));
    c.height = Math.max(1, Math.round(img.height * s));
    const ctx = c.getContext('2d');
    URL.revokeObjectURL(url);
    if (!ctx) return [];
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return extractPalette(ctx.getImageData(0, 0, c.width, c.height).data, 5, 1);
  } catch {
    return [];
  }
}

const copy = (hex: string) => {
  navigator.clipboard?.writeText(hex);
  toast(hex);
};

function Swatches({ colors }: { colors: string[] }) {
  return (
    <div className="flex h-7">
      {colors.map((c) => (
        <button key={c} title={c} aria-label={c} onClick={() => copy(c)} className="flex-1 first:rounded-s-md last:rounded-e-md hover:flex-[1.6] transition-all" style={{ background: c }} />
      ))}
    </div>
  );
}

function ImageItem({ item, onOpen }: { item: MoodItem; onOpen: (url: string) => void }) {
  const url = useMediaURL(item.imageKey);
  return url ? <img src={url} alt={item.tag ?? ''} className="w-full rounded-xl cursor-zoom-in" onClick={() => onOpen(url)} /> : <div className="aspect-video rounded-xl bg-white/[0.04] animate-pulse" />;
}

function MoodboardView({ project }: { project: Project }) {
  const { t } = useT();
  const { addItem, updateItem, removeItem } = useProjects();
  const [dragging, setDragging] = useState(false);
  const [lightbox, setLightbox] = useState<string | null>(null);
  const [tag, setTag] = useState('all');
  const [color, setColor] = useState('#f5b942');

  const addFiles = async (files: FileList | File[]) => {
    const imgs = [...files].filter((f) => f.type.startsWith('image/'));
    for (const f of imgs) {
      const id = uid('m');
      const key = `mood-${id}`;
      await mediaSet(key, f);
      addItem('moodboard', { id, kind: 'image', imageKey: key, palette: await paletteOf(f), tag: '' });
    }
    if (imgs.length) toast(`+${imgs.length}`);
  };
  const tags = [...new Set(project.moodboard.map((m) => m.tag).filter(Boolean))] as string[];
  const items = project.moodboard.filter((m) => tag === 'all' || m.tag === tag);
  const projectPalette = useMemo(() => {
    const all = project.moodboard.flatMap((m) => (m.kind === 'color' ? [m.color!] : m.palette ?? []));
    return [...new Set(all)].slice(0, 10);
  }, [project.moodboard]);

  return (
    <div
      className="space-y-5 min-h-[70vh] relative"
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={(e) => { if (e.currentTarget === e.target) setDragging(false); }}
      onDrop={(e) => { e.preventDefault(); setDragging(false); addFiles(e.dataTransfer.files); }}
    >
      <PageHeader
        title={t('mb.title')}
        sub={t('mb.sub')}
        actions={
          <>
            <label className="inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium bg-gradient-to-r from-gold to-[#f08c3a] text-ink cursor-pointer hover:brightness-110">
              <Upload size={16} /> {t('mb.addImages')}
              <input type="file" accept="image/*" multiple className="hidden" aria-label={t('mb.addImages')} onChange={(e) => e.target.files && addFiles(e.target.files)} />
            </label>
            <div className="flex items-center gap-1 rounded-xl border border-line ps-1 pe-1">
              <input type="color" aria-label={t('mb.addColor')} value={color} onChange={(e) => setColor(e.target.value)} className="size-8 bg-transparent cursor-pointer" />
              <Button size="sm" variant="ghost" onClick={() => addItem('moodboard', { id: uid('m'), kind: 'color', color, tag: '' })}><Palette size={14} /> {t('mb.addColor')}</Button>
            </div>
            <Button onClick={() => addItem('moodboard', { id: uid('m'), kind: 'note', text: '', tag: '' })}><StickyNote size={16} /> {t('mb.addNote')}</Button>
          </>
        }
      />

      {projectPalette.length > 0 && (
        <Card className="p-4">
          <div className="text-xs text-muted mb-2">{t('mb.palette')}</div>
          <Swatches colors={projectPalette} />
        </Card>
      )}

      {tags.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {['all', ...tags].map((x) => (
            <button key={x} onClick={() => setTag(x)} className={clsx('rounded-full px-3 py-1 text-xs border', tag === x ? 'border-gold bg-gold/15 text-gold' : 'border-line text-muted')}>{x === 'all' ? t('common.all') : x}</button>
          ))}
        </div>
      )}

      {!items.length ? (
        <Card className="border-dashed"><Empty icon={<Images />} title={t('mb.empty')}>{t('mb.drop')}</Empty></Card>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-4 [&>*]:mb-4" data-testid="mood-items">
          {items.map((m) => (
            <motion.div key={m.id} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} className="break-inside-avoid">
              <Card className="p-2 group">
                {m.kind === 'image' && (
                  <div className="space-y-2">
                    <ImageItem item={m} onOpen={setLightbox} />
                    {m.palette && m.palette.length > 0 && <Swatches colors={m.palette} />}
                  </div>
                )}
                {m.kind === 'color' && (
                  <button onClick={() => copy(m.color!)} className="w-full h-36 rounded-xl grid place-items-center font-mono text-sm" style={{ background: m.color, color: contrastText(m.color!) }}>{m.color}</button>
                )}
                {m.kind === 'note' && (
                  <textarea aria-label={t('mb.addNote')} dir="auto" rows={4} placeholder={t('mb.notePh')} className="w-full bg-[#2a2614] text-[#f5e6b8] rounded-xl p-3 text-sm resize-none font-[cursive]" value={m.text ?? ''} onChange={(e) => updateItem('moodboard', m.id, { text: e.target.value })} />
                )}
                <div className="flex items-center gap-2 mt-2">
                  <input aria-label={t('mb.tag')} placeholder={`# ${t('mb.tag')}`} dir="auto" className="flex-1 bg-transparent text-xs text-muted focus:text-fg" value={m.tag ?? ''} onChange={(e) => updateItem('moodboard', m.id, { tag: e.target.value })} />
                  <button aria-label={t('common.delete')} className="text-muted hover:text-ember opacity-60 group-hover:opacity-100" onClick={() => { if (m.imageKey) mediaDel(m.imageKey); removeItem('moodboard', m.id); }}><Trash2 size={14} /></button>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {dragging && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-gold/10 backdrop-blur-sm border-4 border-dashed border-gold pointer-events-none">
          <div className="text-2xl font-display text-gold">{t('mb.drop')}</div>
        </div>
      )}
      <Modal open={!!lightbox} onClose={() => setLightbox(null)} title={t('mb.title')} wide>
        {lightbox && <img src={lightbox} alt="" className="w-full rounded-xl" />}
      </Modal>
    </div>
  );
}

export function MoodboardPage() {
  const { t } = useT();
  return <RequireProject title={t('mb.title')}>{(p) => <MoodboardView project={p} />}</RequireProject>;
}
