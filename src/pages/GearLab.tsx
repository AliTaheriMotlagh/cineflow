import { useState } from 'react';
import clsx from 'clsx';
import { Check, ImagePlus, Plus } from 'lucide-react';
import { useT } from '@/i18n';
import { useActiveProject, useProjects } from '@/store/projects';
import { useSettings } from '@/store/settings';
import { toast } from '@/store/toast';
import { CAMERAS, LIGHTS, LIGHT_PRESETS, MICS, PRIMES, SENSORS, type CameraSpec } from '@/data/gear';
import { backgroundBlur, colourCast, frameFraction, fullFrameEquivalent, horizontalFov, kelvinToRGB, lensFeel, polar, ratioToStops, rejectionDb, type Pattern } from '@/domain/optics';
import { convert, roundNice } from '@/domain/currency';
import { REGIONS } from '@/domain/regions';
import { Badge, Button, Card, PageHeader, Tabs } from '@/components/ui';
import { SelectField, Segmented, Slider } from '@/components/form';
import { MovesLibrary } from './Decoupage';


const COLORS = ['#f5b942', '#5fa8d3', '#e0457b'];

function Meter({ value, max, color = '#f5b942' }: { value: number; max: number; color?: string }) {
  return <div className="h-1.5 rounded-full bg-white/10 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${(value / max) * 100}%`, background: color }} /></div>;
}

/** Adds a rental line for a piece of gear to the active project's budget (region-adjusted). */
function useAddGear() {
  const project = useActiveProject();
  const addLine = useProjects((s) => s.addLine);
  const rates = useSettings((s) => s.rates);
  const { t, lang } = useT();
  if (!project) return null;
  return (name: string, usd: number, category: string) => {
    const region = REGIONS[project.regionId];
    addLine({ section: 'production', category, description: name, qty: project.shootDays, unit: 'day', rate: roundNice(convert(usd * Math.max(0.3, region.costIndex), 'USD', project.budget.currency, rates)) });
    toast(t('gear.added'));
    void lang;
  };
}

function Cameras() {
  const { t, lang, num } = useT();
  const [cmp, setCmp] = useState<string[]>(['bmpcc6k', 'fx3']);
  const addGear = useAddGear();
  const picked = cmp.map((id) => CAMERAS.find((c) => c.id === id)!);
  const toggle = (id: string) => setCmp((c) => (c.includes(id) ? c.filter((x) => x !== id) : c.length >= 3 ? [...c.slice(1), id] : [...c, id]));
  const maxW = 36;
  const rows: { k: string; v: (c: CameraSpec) => number; max: number; fmt: (c: CameraSpec) => string }[] = [
    { k: t('gear.dr'), v: (c) => c.dr, max: 17, fmt: (c) => `${num(c.dr)} ${lang === 'fa' ? 'استاپ' : 'stops'}` },
    { k: t('gear.lowlight'), v: (c) => c.lowLight, max: 5, fmt: (c) => '●'.repeat(c.lowLight) },
    { k: t('gear.weight'), v: (c) => c.weightKg, max: 4, fmt: (c) => `${num(c.weightKg)} ${lang === 'fa' ? 'کیلوگرم' : 'kg'}` },
    { k: t('gear.price'), v: (c) => c.tier, max: 5, fmt: (c) => '$'.repeat(c.tier) },
  ];
  return (
    <div className="space-y-5">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-semibold">{t('gear.sensorSizes')}</h3>
          <span className="text-xs text-muted">{t('gear.maxCompare')}</span>
        </div>
        <div className="grid md:grid-cols-[1fr_1.2fr] gap-6 items-center">
          <div className="relative mx-auto w-full max-w-sm" style={{ aspectRatio: '36/24' }}>
            {picked.map((c, i) => (
              <div key={c.id} className="absolute border-2 rounded-sm transition-all duration-500" style={{ borderColor: COLORS[i], background: `${COLORS[i]}14`, width: `${(c.sensor.w / maxW) * 100}%`, height: `${(c.sensor.h / 24) * 100}%`, left: `${50 - (c.sensor.w / maxW) * 50}%`, top: `${50 - (c.sensor.h / 24) * 50}%` }}>
                <span className="absolute -top-5 start-0 text-[10px] whitespace-nowrap" style={{ color: COLORS[i] }}>{c.sensor.name}</span>
              </div>
            ))}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr><th />{picked.map((c, i) => <th key={c.id} className="text-start pb-2 text-xs" style={{ color: COLORS[i] }}>{c.name}</th>)}</tr></thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.k} className="border-t border-line/60">
                    <td className="py-2 pe-3 text-xs text-muted whitespace-nowrap">{r.k}</td>
                    {picked.map((c, i) => (
                      <td key={c.id} className="py-2 pe-3 min-w-[110px]">
                        <div className="text-xs mb-1 tabular-nums">{r.fmt(c)}</div>
                        <Meter value={r.v(c)} max={r.max} color={COLORS[i]} />
                      </td>
                    ))}
                  </tr>
                ))}
                <tr className="border-t border-line/60"><td className="py-2 text-xs text-muted">{t('gear.resolution')}</td>{picked.map((c) => <td key={c.id} className="text-xs">{c.maxRes}</td>)}</tr>
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {CAMERAS.map((c) => {
          const i = cmp.indexOf(c.id);
          return (
            <Card key={c.id} className={clsx('p-4 space-y-3 transition', i >= 0 && 'ring-1')} style={i >= 0 ? { boxShadow: `0 0 0 1px ${COLORS[i]}` } : undefined}>
              <div className="flex items-start justify-between gap-2">
                <div className="font-semibold">{c.name}</div>
                <button aria-pressed={i >= 0} aria-label={`${t('gear.addCompare')} ${c.name}`} onClick={() => toggle(c.id)} className={clsx('shrink-0 grid place-items-center size-7 rounded-lg border', i >= 0 ? 'text-ink' : 'border-line text-muted')} style={i >= 0 ? { background: COLORS[i], borderColor: COLORS[i] } : undefined}>{i >= 0 ? <Check size={14} /> : <Plus size={14} />}</button>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative size-14 shrink-0 rounded bg-white/[0.04]">
                  <div className="absolute border border-gold/70 bg-gold/10" style={{ width: `${(c.sensor.w / 36) * 100}%`, height: `${(c.sensor.h / 24) * 66}%`, left: `${50 - (c.sensor.w / 36) * 50}%`, top: `${50 - (c.sensor.h / 24) * 33}%` }} />
                </div>
                <div className="text-xs text-muted">{t('gear.sensor')}: {c.sensor.name}<br />{t('gear.codecs')}: {c.codecs}</div>
              </div>
              <div className="space-y-1.5 text-[11px]">
                <div className="flex justify-between"><span className="text-muted">{t('gear.dr')}</span><span>{num(c.dr)}</span></div><Meter value={c.dr} max={17} />
                <div className="flex justify-between"><span className="text-muted">{t('gear.lowlight')}</span><span>{'●'.repeat(c.lowLight)}</span></div><Meter value={c.lowLight} max={5} color="#5fa8d3" />
              </div>
              <p className="text-xs text-fg/80">🎯 {c.bestFor[lang]}</p>
              <div className="flex items-center justify-between">
                <Badge color="#4fd1a5">{'$'.repeat(c.tier)}</Badge>
                {addGear && c.dayRateUSD > 0 && <Button size="sm" variant="ghost" onClick={() => addGear(c.name, c.dayRateUSD, lang === 'fa' ? 'دوربین' : 'Camera')}><Plus size={12} /> {t('gear.useInProject')}</Button>}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

/** Illustrated reference scene, drawn as a very wide (~104° full-frame 14mm) view. */
const REF_FOV = 104;
/** The illustrated subject stands 3 m away at scale 1; closer/further distances scale them physically. */
function Scene({ blurPx, photo, subjectScale = 1 }: { blurPx: number; photo?: string; subjectScale?: number }) {
  if (photo) return <img src={photo} alt="" className="absolute inset-0 w-full h-full object-cover" />;
  return (
    <>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full" style={{ filter: `blur(${blurPx}px)` }}>
        <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f6c58b" /><stop offset="1" stopColor="#5b6a8f" /></linearGradient></defs>
        <rect width="320" height="180" fill="url(#sky)" />
        <circle cx="250" cy="60" r="18" fill="#ffe7b0" />
        <path d="M0 120 L40 80 L80 110 L130 70 L180 112 L230 76 L280 108 L320 85 L320 180 L0 180Z" fill="#3c4a63" />
        {[20, 60, 100, 210, 250, 290].map((x, i) => <rect key={x} x={x} y={100 - (i % 3) * 12} width="22" height={60 + (i % 3) * 12} fill={['#7a5a3a', '#8e6b4a', '#a06c5a'][i % 3]} />)}
        {[30, 70, 110, 220, 260, 300].map((x) => <rect key={x} x={x - 4} y={108} width="5" height="7" fill="#ffd98a" opacity="0.8" />)}
        <rect y="150" width="320" height="30" fill="#2b2620" />
      </svg>
      <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
        <g transform={`translate(160 128) scale(${subjectScale}) translate(-160 -128)`}>
        <circle cx="160" cy="96" r="9" fill="#e9c4a4" />
        <path d="M151 92 Q160 80 169 92" fill="#2b1d14" />
        <rect x="148" y="105" width="24" height="40" rx="8" fill="#b23a48" />
        <rect x="150" y="143" width="8" height="25" fill="#2d3550" />
        <rect x="162" y="143" width="8" height="25" fill="#2d3550" />
        </g>
      </svg>
    </>
  );
}

function LensPreview({ label, sensorId, focal, aperture, dist, photo, color }: { label: string; sensorId: string; focal: number; aperture: number; dist: number; photo?: string; color: string }) {
  const { t, num } = useT();
  const sensor = SENSORS.find((s) => s.id === sensorId)!;
  const fov = horizontalFov(focal, sensor.w);
  const frac = frameFraction(fov, REF_FOV);
  const blur = Math.min(14, backgroundBlur(focal, aperture, dist, sensor.w) * 600);
  const eq = fullFrameEquivalent(focal, sensor.w);
  return (
    <div className="space-y-2">
      <div className="relative rounded-xl overflow-hidden bg-black aspect-video border-2" style={{ borderColor: color }}>
        <div className="absolute inset-0 transition-transform duration-500" style={{ transform: `scale(${1 / frac})` }}>
          <Scene blurPx={blur * frac} photo={photo} subjectScale={3 / dist} />
        </div>
        <span className="absolute top-2 start-2 rounded bg-black/70 px-2 py-0.5 text-xs font-bold" style={{ color }}>{label} · {num(focal)}mm f/{num(aperture)}</span>
      </div>
      <div className="grid grid-cols-3 gap-2 text-center text-[11px]">
        <div className="rounded-lg bg-white/[0.04] p-2"><div className="text-muted">{t('gear.fov')}</div><div className="font-semibold">{num(Math.round(fov))}°</div></div>
        <div className="rounded-lg bg-white/[0.04] p-2"><div className="text-muted">{t('gear.equiv')}</div><div className="font-semibold">{num(Math.round(eq))}mm</div></div>
        <div className="rounded-lg bg-white/[0.04] p-2"><div className="text-muted">{t('gear.blur')}</div><div className="font-semibold">{'◐'.repeat(Math.max(1, Math.min(5, Math.round(blur / 2.5))))}</div></div>
      </div>
      <p className="text-xs text-muted">{t(`gear.feel.${lensFeel(eq)}` as const)}</p>
    </div>
  );
}

function Lenses() {
  const { t, lang, num } = useT();
  const [sensor, setSensor] = useState('s35');
  const [a, setA] = useState({ focal: 24, ap: 4 });
  const [b2, setB] = useState({ focal: 85, ap: 1.8 });
  const [dist, setDist] = useState(3);
  const [photo, setPhoto] = useState<string>();
  return (
    <div className="space-y-4">
      <Card className="p-4 grid sm:grid-cols-3 gap-4 items-end">
        <SelectField label={t('gear.sensor')} value={sensor} onChange={setSensor} options={SENSORS.map((s) => ({ value: s.id, label: lang === 'fa' ? s.fa : s.name }))} />
        <Slider label={t('gear.subjectDist')} min={0.5} max={15} step={0.5} value={dist} onChange={setDist} format={(v) => num(v)} />
        <label className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm border border-line hover:bg-white/[0.06] cursor-pointer justify-center">
          <ImagePlus size={15} /> {t('gear.ownPhoto')}
          <input type="file" accept="image/*" className="hidden" aria-label={t('gear.ownPhoto')} onChange={(e) => { const f = e.target.files?.[0]; if (f) setPhoto(URL.createObjectURL(f)); }} />
        </label>
      </Card>
      <div className="grid lg:grid-cols-2 gap-4">
        {[{ s: a, set: setA, label: 'A', color: COLORS[0] }, { s: b2, set: setB, label: 'B', color: COLORS[1] }].map(({ s, set, label, color }) => (
          <Card key={label} className="p-4 space-y-3">
            <div className="flex flex-wrap gap-1">
              {PRIMES.map((f) => (
                <button key={f} onClick={() => set({ ...s, focal: f })} className={clsx('rounded-lg px-2 py-1 text-xs border tabular-nums', s.focal === f ? 'text-ink font-bold' : 'border-line text-muted hover:text-fg')} style={s.focal === f ? { background: color, borderColor: color } : undefined}>{num(f)}</button>
              ))}
            </div>
            <Slider label={t('gear.focal')} min={10} max={200} value={s.focal} onChange={(v) => set({ ...s, focal: v })} format={(v) => `${num(v)}mm`} />
            <Slider label={t('calc.aperture')} min={1.2} max={16} step={0.1} value={s.ap} onChange={(v) => set({ ...s, ap: v })} format={(v) => `f/${num(Math.round(v * 10) / 10)}`} />
            <LensPreview label={label} sensorId={sensor} focal={s.focal} aperture={s.ap} dist={dist} photo={photo} color={color} />
          </Card>
        ))}
      </div>
    </div>
  );
}

function PolarPlot({ patterns }: { patterns: { p: Pattern; color: string }[] }) {
  const path = (p: Pattern) => {
    const pts: string[] = [];
    for (let d = 0; d <= 360; d += 4) {
      const th = (d * Math.PI) / 180;
      const r = polar(p, th) * 80;
      pts.push(`${(r * Math.sin(th)).toFixed(1)},${(-r * Math.cos(th)).toFixed(1)}`);
    }
    return `M${pts.join(' L')} Z`;
  };
  return (
    <svg viewBox="-100 -100 200 200" className="w-full max-w-xs mx-auto" role="img" aria-label="polar pattern">
      {[20, 40, 60, 80].map((r) => <circle key={r} r={r} fill="none" stroke="#ffffff14" />)}
      <line x1="-90" x2="90" stroke="#ffffff14" /><line y1="-90" y2="90" stroke="#ffffff14" />
      <text y="-86" textAnchor="middle" fontSize="8" fill="#f5b942">🎭</text>
      <text y="96" textAnchor="middle" fontSize="8" fill="#9a9aab">🔊</text>
      {patterns.map(({ p, color }) => <path key={p} d={path(p)} fill={`${color}22`} stroke={color} strokeWidth="1.5" />)}
      <circle r="4" fill="#ececf1" />
    </svg>
  );
}

function Sound() {
  const { t, lang, num } = useT();
  const [sel, setSel] = useState<string[]>(['shotgun', 'cardioid']);
  const picked = sel.map((id) => MICS.find((m) => m.id === id)!);
  return (
    <div className="grid lg:grid-cols-[360px_1fr] gap-4">
      <Card className="p-5 space-y-4 h-fit">
        <h3 className="font-semibold">{t('gear.pattern')}</h3>
        <PolarPlot patterns={picked.map((m, i) => ({ p: m.pattern, color: COLORS[i] }))} />
        <table className="w-full text-xs">
          <thead><tr className="text-muted"><th className="text-start" />{['0°', '90°', '180°'].map((d) => <th key={d}>{d}</th>)}</tr></thead>
          <tbody>
            {picked.map((m, i) => (
              <tr key={m.id}><td className="py-1" style={{ color: COLORS[i] }}>{m.name[lang]}</td>{[0, 90, 180].map((d) => <td key={d} className="text-center tabular-nums">{num(Math.round(rejectionDb(m.pattern, d)))} dB</td>)}</tr>
            ))}
          </tbody>
        </table>
      </Card>
      <div className="grid sm:grid-cols-2 gap-3 h-fit">
        {MICS.map((m) => {
          const i = sel.indexOf(m.id);
          return (
            <button key={m.id} aria-pressed={i >= 0} onClick={() => setSel((s) => (s.includes(m.id) ? s.filter((x) => x !== m.id) : s.length >= 3 ? [...s.slice(1), m.id] : [...s, m.id]))} className="text-start">
              <Card className={clsx('p-4 h-full flex gap-3 transition hover:bg-white/[0.05]')} style={i >= 0 ? { boxShadow: `0 0 0 1px ${COLORS[i]}` } : undefined}>
                <div className="w-20 shrink-0"><PolarPlot patterns={[{ p: m.pattern, color: i >= 0 ? COLORS[i] : '#9a9aab' }]} /></div>
                <div>
                  <div className="font-semibold">{m.name[lang]}</div>
                  <div className="text-[11px] text-muted" dir="ltr">{m.examples}</div>
                  <p className="text-xs mt-1">{t('gear.use')}: {m.use[lang]}</p>
                </div>
              </Card>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Face({ cast, ratio, preset }: { cast: [number, number, number]; ratio: number; preset: string }) {
  const shadow = Math.min(0.85, 1 - 1 / ratio);
  const rgb = `rgb(${cast.join(',')})`;
  return (
    <svg viewBox="0 0 200 220" className="w-full max-w-[260px] mx-auto" role="img" aria-label="lighting preview">
      <defs>
        <clipPath id="faceClip"><ellipse cx="100" cy="105" rx="62" ry="80" /></clipPath>
      </defs>
      <rect width="200" height="220" fill="#111" />
      <ellipse cx="100" cy="105" rx="62" ry="80" fill="#e2b48f" />
      <ellipse cx="100" cy="105" rx="62" ry="80" fill={rgb} style={{ mixBlendMode: 'multiply' }} />
      <g clipPath="url(#faceClip)">
        {preset === 'split' && <rect x="100" y="0" width="100" height="220" fill="#000" opacity={shadow} />}
        {preset === 'rembrandt' && <path d="M100 0 L200 0 L200 220 L100 220 L100 150 L122 128 L104 110 Z" fill="#000" opacity={shadow} />}
        {preset === 'loop' && <><rect x="138" y="0" width="70" height="220" fill="#000" opacity={shadow * 0.7} /><path d="M104 120 Q116 132 110 140 L100 136 Z" fill="#000" opacity={shadow} /></>}
        {preset === 'butterfly' && <><path d="M88 128 Q100 138 112 128 L106 138 L94 138 Z" fill="#000" opacity={shadow} /><rect x="0" y="175" width="200" height="45" fill="#000" opacity={shadow * 0.6} /></>}
      </g>
      <ellipse cx="78" cy="92" rx="9" ry="5" fill="#fff" /><circle cx="78" cy="92" r="3.5" fill="#3b2a20" />
      <ellipse cx="122" cy="92" rx="9" ry="5" fill="#fff" /><circle cx="122" cy="92" r="3.5" fill="#3b2a20" />
      <path d="M100 98 L94 124 L104 126" fill="none" stroke="#8a5a40" strokeWidth="2" />
      <path d="M84 146 Q100 156 116 146" fill="none" stroke="#8a3a3a" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 80 Q50 20 100 22 Q150 20 162 80 Q150 40 100 42 Q50 40 38 80Z" fill="#2b1d14" />
    </svg>
  );
}

function Lights() {
  const { t, lang, num } = useT();
  const [lightK, setLightK] = useState(3200);
  const [camK, setCamK] = useState(5600);
  const [ratio, setRatio] = useState(4);
  const [preset, setPreset] = useState<string>('rembrandt');
  const addGear = useAddGear();
  const cast = colourCast(lightK, camK);
  const swatch = (k: number) => `rgb(${kelvinToRGB(k).join(',')})`;
  const p = LIGHT_PRESETS.find((x) => x.id === preset)!;
  return (
    <div className="space-y-4">
      <div className="grid lg:grid-cols-[1fr_1.2fr] gap-4">
        <Card className="p-5 space-y-3">
          <Face cast={cast} ratio={ratio} preset={preset} />
          <p className="text-xs text-muted text-center">{t('gear.lightHint')}</p>
        </Card>
        <Card className="p-5 space-y-5">
          <div>
            <div className="text-xs font-medium text-muted mb-2">{lang === 'fa' ? 'الگوی نور' : 'Lighting pattern'}</div>
            <Segmented size="sm" value={preset} onChange={setPreset} options={LIGHT_PRESETS.map((x) => ({ value: x.id, label: x.name[lang] }))} />
            <p className="text-xs text-fg/80 mt-2">🎬 {p.mood[lang]}</p>
          </div>
          <div>
            <Slider label={`${t('gear.kelvin')} — ${lang === 'fa' ? 'چراغ' : 'light'}`} min={2000} max={10000} step={100} value={lightK} onChange={setLightK} format={(v) => `${num(v)}K`} />
            <div className="h-2 rounded-full mt-1" style={{ background: `linear-gradient(90deg, ${swatch(2000)}, ${swatch(4000)}, ${swatch(6500)}, ${swatch(10000)})` }} />
          </div>
          <Slider label={lang === 'fa' ? 'تراز سفیدی دوربین' : 'Camera white balance'} min={2500} max={10000} step={100} value={camK} onChange={setCamK} format={(v) => `${num(v)}K`} />
          <Slider label={t('gear.ratio')} min={1} max={16} value={ratio} onChange={setRatio} format={(v) => `${num(v)}:1 · ${num(Math.round(ratioToStops(v) * 10) / 10)} ${lang === 'fa' ? 'استاپ' : 'stop'}`} />
          <div className="text-xs text-muted">{t('gear.mood')}: {ratio >= 4 ? t('gear.mood.low') : t('gear.mood.high')}</div>
        </Card>
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {LIGHTS.map((l) => (
          <Card key={l.id} className="p-4 space-y-2">
            <div className="font-semibold">{l.name}</div>
            <div className="text-xs text-muted">{l.type[lang]} · {l.cct} · CRI {num(l.cri)}</div>
            <div className="text-[11px] text-muted">{t('gear.output')}</div><Meter value={l.output} max={5} />
            <div className="flex items-center justify-between pt-1">
              <Badge color="#4fd1a5">{'$'.repeat(l.tier)}</Badge>
              {addGear && <Button size="sm" variant="ghost" onClick={() => addGear(l.name, l.dayRateUSD, lang === 'fa' ? 'نور و گریپ' : 'Lighting & grip')}><Plus size={12} /> {t('gear.useInProject')}</Button>}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function GearLabPage() {
  const { t } = useT();
  const [tab, setTab] = useState<'cameras' | 'lenses' | 'sound' | 'lights' | 'moves'>('cameras');
  return (
    <div>
      <PageHeader
        title={t('gear.title')}
        sub={t('gear.sub')}
        actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'cameras', label: t('gear.cameras') }, { id: 'lenses', label: t('gear.lenses') }, { id: 'sound', label: t('gear.sound') }, { id: 'lights', label: t('gear.lights') }, { id: 'moves', label: t('gear.moves') }]} />}
      />
      {tab === 'cameras' && <Cameras />}
      {tab === 'lenses' && <Lenses />}
      {tab === 'sound' && <Sound />}
      {tab === 'lights' && <Lights />}
      {tab === 'moves' && <MovesLibrary />}
    </div>
  );
}
