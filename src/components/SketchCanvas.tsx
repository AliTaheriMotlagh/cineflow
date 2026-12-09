import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ArrowUpRight, Brush, Eraser, Grid3x3, ImagePlus, Minus, PenLine, Redo2, Save, Square, Trash2, Undo2 } from 'lucide-react';
import { useT } from '@/i18n';
import { Button } from './ui';
import { Slider } from './form';

type Tool = 'pen' | 'marker' | 'eraser' | 'line' | 'rect' | 'arrow';
const COLORS = ['#ffffff', '#111111', '#f5b942', '#ef6461', '#5fa8d3', '#4fd1a5', '#9b8afb'];
const W = 1280;

/**
 * Storyboard sketch pad. Drawing happens on its own layer over an optional background photo,
 * so the eraser never removes the photo. Saves a composited PNG.
 */
export function SketchCanvas({ aspect, initial, background, onSave }: { aspect: number; initial?: string; background?: string; onSave: (png: Blob) => void }) {
  const { t } = useT();
  const H = Math.round(W / aspect);
  const draw = useRef<HTMLCanvasElement>(null);
  const preview = useRef<HTMLCanvasElement>(null);
  const [tool, setTool] = useState<Tool>('pen');
  const [color, setColor] = useState('#ffffff');
  const [size, setSize] = useState(6);
  const [grid, setGrid] = useState(true);
  const [bg, setBg] = useState<string | undefined>(background);
  const undo = useRef<ImageData[]>([]);
  const redo = useRef<ImageData[]>([]);
  const start = useRef<{ x: number; y: number } | null>(null);
  const [, force] = useState(0);
  const ctx = () => draw.current?.getContext('2d') ?? null;

  useEffect(() => {
    setBg(background);
  }, [background]);
  useEffect(() => {
    const c = ctx();
    if (!c || !initial) return;
    const img = new Image();
    img.onload = () => c.drawImage(img, 0, 0, W, H);
    img.src = initial;
  }, [initial, H]);

  const pos = (e: React.PointerEvent) => {
    const r = draw.current!.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
  };
  const snapshot = () => {
    const c = ctx();
    if (!c) return;
    undo.current.push(c.getImageData(0, 0, W, H));
    if (undo.current.length > 40) undo.current.shift();
    redo.current = [];
    force((n) => n + 1);
  };
  const style = (c: CanvasRenderingContext2D) => {
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.lineWidth = tool === 'marker' ? size * 3 : size;
    c.strokeStyle = color;
    c.globalAlpha = tool === 'marker' ? 0.35 : 1;
    c.globalCompositeOperation = tool === 'eraser' ? 'destination-out' : 'source-over';
  };
  const shape = (c: CanvasRenderingContext2D, a: { x: number; y: number }, b: { x: number; y: number }) => {
    c.beginPath();
    if (tool === 'rect') c.strokeRect(a.x, a.y, b.x - a.x, b.y - a.y);
    else {
      c.moveTo(a.x, a.y);
      c.lineTo(b.x, b.y);
      if (tool === 'arrow') {
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        const h = 14 + size * 2;
        c.moveTo(b.x, b.y);
        c.lineTo(b.x - h * Math.cos(ang - 0.45), b.y - h * Math.sin(ang - 0.45));
        c.moveTo(b.x, b.y);
        c.lineTo(b.x - h * Math.cos(ang + 0.45), b.y - h * Math.sin(ang + 0.45));
      }
    }
    c.stroke();
  };

  const down = (e: React.PointerEvent) => {
    const c = ctx();
    if (!c) return;
    (e.target as Element).setPointerCapture?.(e.pointerId);
    snapshot();
    start.current = pos(e);
    if (['pen', 'marker', 'eraser'].includes(tool)) {
      style(c);
      c.beginPath();
      c.moveTo(start.current.x, start.current.y);
    }
  };
  const move = (e: React.PointerEvent) => {
    if (!start.current) return;
    const p = pos(e);
    if (['pen', 'marker', 'eraser'].includes(tool)) {
      const c = ctx()!;
      c.lineTo(p.x, p.y);
      c.stroke();
    } else {
      const pc = preview.current?.getContext('2d');
      if (!pc) return;
      pc.clearRect(0, 0, W, H);
      style(pc);
      pc.globalCompositeOperation = 'source-over';
      shape(pc, start.current, p);
    }
  };
  const up = (e: React.PointerEvent) => {
    if (!start.current) return;
    if (!['pen', 'marker', 'eraser'].includes(tool)) {
      const c = ctx()!;
      style(c);
      shape(c, start.current, pos(e));
      preview.current?.getContext('2d')?.clearRect(0, 0, W, H);
    }
    start.current = null;
  };

  const doUndo = () => {
    const c = ctx();
    const prev = undo.current.pop();
    if (!c || !prev) return;
    redo.current.push(c.getImageData(0, 0, W, H));
    c.putImageData(prev, 0, 0);
    force((n) => n + 1);
  };
  const doRedo = () => {
    const c = ctx();
    const nxt = redo.current.pop();
    if (!c || !nxt) return;
    undo.current.push(c.getImageData(0, 0, W, H));
    c.putImageData(nxt, 0, 0);
    force((n) => n + 1);
  };

  const save = async () => {
    const out = document.createElement('canvas');
    out.width = W;
    out.height = H;
    const o = out.getContext('2d');
    if (!o || !draw.current) return;
    o.fillStyle = '#1a1a22';
    o.fillRect(0, 0, W, H);
    if (bg) {
      await new Promise<void>((res) => {
        const img = new Image();
        img.onload = () => {
          const s = Math.max(W / img.width, H / img.height);
          o.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
          res();
        };
        img.onerror = () => res();
        img.src = bg;
      });
    }
    o.drawImage(draw.current, 0, 0);
    out.toBlob((b) => b && onSave(b), 'image/png');
  };

  const tools: { id: Tool; icon: React.ReactNode; label: string }[] = [
    { id: 'pen', icon: <PenLine size={16} />, label: t('sk.pen') },
    { id: 'marker', icon: <Brush size={16} />, label: t('sk.marker') },
    { id: 'eraser', icon: <Eraser size={16} />, label: t('sk.eraser') },
    { id: 'line', icon: <Minus size={16} />, label: t('sk.line') },
    { id: 'rect', icon: <Square size={16} />, label: t('sk.rect') },
    { id: 'arrow', icon: <ArrowUpRight size={16} />, label: t('sk.arrow') },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-xl border border-line p-1 gap-1" role="toolbar" aria-label="tools">
          {tools.map((x) => (
            <button key={x.id} type="button" title={x.label} aria-label={x.label} aria-pressed={tool === x.id} onClick={() => setTool(x.id)} className={clsx('grid place-items-center size-8 rounded-lg', tool === x.id ? 'bg-gold text-ink' : 'text-muted hover:text-fg hover:bg-white/10')}>{x.icon}</button>
          ))}
        </div>
        <div className="flex gap-1" role="radiogroup" aria-label="colour">
          {COLORS.map((c) => (
            <button key={c} type="button" role="radio" aria-checked={color === c} aria-label={c} onClick={() => setColor(c)} className={clsx('size-7 rounded-full border-2 transition', color === c ? 'border-gold scale-110' : 'border-white/20')} style={{ background: c }} />
          ))}
          <input type="color" aria-label="custom colour" value={color} onChange={(e) => setColor(e.target.value)} className="size-7 rounded-full bg-transparent cursor-pointer" />
        </div>
        <div className="w-36"><Slider label={t('sk.size')} min={1} max={30} value={size} onChange={setSize} /></div>
        <div className="flex gap-1 ms-auto">
          <Button size="sm" variant="ghost" onClick={doUndo} disabled={!undo.current.length} aria-label={t('sk.undo')} title={t('sk.undo')}><Undo2 size={15} /></Button>
          <Button size="sm" variant="ghost" onClick={doRedo} disabled={!redo.current.length} aria-label={t('sk.redo')} title={t('sk.redo')}><Redo2 size={15} /></Button>
          <Button size="sm" variant="ghost" aria-pressed={grid} onClick={() => setGrid(!grid)} title={t('sk.grid')} aria-label={t('sk.grid')}><Grid3x3 size={15} /></Button>
          <label className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs text-muted hover:text-fg hover:bg-white/[0.06] cursor-pointer" title={t('sk.bg')}>
            <ImagePlus size={15} />
            <input type="file" accept="image/*" className="hidden" aria-label={t('sk.bg')} onChange={(e) => { const f = e.target.files?.[0]; if (f) setBg(URL.createObjectURL(f)); }} />
          </label>
          <Button size="sm" variant="ghost" onClick={() => { snapshot(); ctx()?.clearRect(0, 0, W, H); setBg(undefined); }} aria-label={t('sk.clear')} title={t('sk.clear')}><Trash2 size={15} /></Button>
        </div>
      </div>
      <div className="relative w-full rounded-xl overflow-hidden border border-line bg-[#1a1a22] touch-none select-none" style={{ aspectRatio: `${aspect}` }}>
        {bg && <img src={bg} alt="" className="absolute inset-0 w-full h-full object-cover opacity-90" />}
        <canvas ref={draw} width={W} height={H} className="absolute inset-0 w-full h-full cursor-crosshair" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} aria-label={t('sk.title')} />
        <canvas ref={preview} width={W} height={H} className="absolute inset-0 w-full h-full pointer-events-none" />
        {grid && (
          <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3">
            {Array.from({ length: 9 }, (_, i) => <div key={i} className="border border-white/10" />)}
          </div>
        )}
      </div>
      <div className="flex justify-end">
        <Button variant="primary" onClick={save}><Save size={16} /> {t('sk.save')}</Button>
      </div>
    </div>
  );
}
