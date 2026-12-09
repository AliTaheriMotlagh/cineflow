import { useState } from 'react';
import { Aperture, Clock, HardDrive, RectangleHorizontal, Sun, Timer } from 'lucide-react';
import { useT } from '@/i18n';
import { CITIES, CODECS, depthOfField, framesToTimecode, letterbox, minutesToClock, shutterSpeed, storageGB, sunTimes, timecodeToFrames } from '@/domain/calculators';
import { toPersianDigits } from '@/domain/numbers';
import { toISO } from '@/domain/schedule';
import { Card, PageHeader } from '@/components/ui';
import { DateField, NumberField, SelectField, Slider, TextField } from '@/components/form';
import { SENSORS } from '@/data/gear';



function Box({ icon, title, children }: { icon: React.ReactNode; title: string; children: React.ReactNode }) {
  return (
    <Card className="p-5 space-y-4">
      <h2 className="font-semibold flex items-center gap-2"><span className="grid place-items-center size-8 rounded-lg bg-gold/10 text-gold">{icon}</span>{title}</h2>
      {children}
    </Card>
  );
}
function Out({ label, value, testid }: { label: string; value: string; testid?: string }) {
  return (
    <div className="rounded-xl bg-white/[0.04] border border-line p-3">
      <div className="text-[11px] text-muted">{label}</div>
      <div className="text-lg font-semibold tabular-nums" data-testid={testid}>{value}</div>
    </div>
  );
}

export function CalculatorsPage() {
  const { t, lang } = useT();
  const fa = lang === 'fa';
  const n = (v: number, d = 2) => (Number.isFinite(v) ? new Intl.NumberFormat(fa ? 'fa-IR' : 'en-US', { maximumFractionDigits: d }).format(v) : '∞');
  const m = (v: number) => (Number.isFinite(v) ? `${n(v)} ${fa ? 'متر' : 'm'}` : '∞');

  const [dof, setDof] = useState({ focal: 50, ap: 2.8, dist: 3, sensor: 'ff' });
  const sensor = SENSORS.find((s) => s.id === dof.sensor)!;
  const d = depthOfField({ focalMm: dof.focal, aperture: dof.ap, distanceM: dof.dist, cocMm: sensor.coc });

  const [st, setSt] = useState({ codec: '0', minutes: 90, days: 5, cams: 1 });
  const perDay = storageGB({ bitrateMbps: CODECS[Number(st.codec)].mbps, minutes: st.minutes, cameras: st.cams });

  const [fps, setFps] = useState(24);
  const [tcIn, setTcIn] = useState('01:00:00:00');
  const [frames, setFrames] = useState(240);
  const [angle, setAngle] = useState(180);

  const [lb, setLb] = useState({ w: 1920, h: 1080, r: '2.39' });
  const box = letterbox(lb.w, lb.h, Number(lb.r));

  const [sun, setSun] = useState({ city: 'Tehran', date: toISO(new Date()) });
  const city = CITIES.find((c) => c.name === sun.city)!;
  const st2 = sunTimes(sun.date, city.lat, city.lon, city.tz);
  const clock = (v: number) => (fa ? toPersianDigits(minutesToClock(v)) : minutesToClock(v));
  const tcFrames = timecodeToFrames(tcIn, fps);

  return (
    <div>
      <PageHeader title={t('calc.title')} sub={t('calc.sub')} />
      <div className="grid lg:grid-cols-2 gap-4">
        <Box icon={<Aperture size={16} />} title={t('calc.dof')}>
          <div className="grid grid-cols-2 gap-3">
            <SelectField label={t('calc.sensor')} value={dof.sensor} onChange={(v) => setDof({ ...dof, sensor: v })} options={SENSORS.map((s) => ({ value: s.id, label: fa ? s.fa : s.name }))} />
            <NumberField label={t('calc.focal')} min={8} max={800} value={dof.focal} onChange={(v) => setDof({ ...dof, focal: v ?? 50 })} />
            <Slider label={t('calc.aperture')} min={1.2} max={22} step={0.1} value={dof.ap} onChange={(v) => setDof({ ...dof, ap: v })} format={(v) => `f/${n(v, 1)}`} />
            <Slider label={t('calc.distance')} min={0.3} max={30} step={0.1} value={dof.dist} onChange={(v) => setDof({ ...dof, dist: v })} format={(v) => m(v)} />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <Out label={t('calc.near')} value={m(d.nearM)} testid="dof-near" />
            <Out label={t('calc.far')} value={m(d.farM)} />
            <Out label={t('calc.total')} value={m(d.totalM)} />
            <Out label={t('calc.hyper')} value={m(d.hyperfocalM)} />
          </div>
          <div className="relative h-10 rounded-lg bg-white/[0.04] overflow-hidden" aria-hidden>
            <div className="absolute inset-y-0 bg-gradient-to-r from-transparent via-mint/50 to-transparent" style={{ insetInlineStart: `${Math.min(100, (d.nearM / 30) * 100)}%`, width: `${Math.max(1, Math.min(100, ((Number.isFinite(d.farM) ? d.farM : 30) - d.nearM) / 30 * 100))}%` }} />
            <div className="absolute inset-y-0 w-0.5 bg-gold" style={{ insetInlineStart: `${(dof.dist / 30) * 100}%` }} />
          </div>
        </Box>

        <Box icon={<HardDrive size={16} />} title={t('calc.storage')}>
          <SelectField label={t('calc.codec')} value={st.codec} onChange={(v) => setSt({ ...st, codec: v })} options={CODECS.map((c, i) => ({ value: String(i), label: `${c.name} — ${c.mbps} Mb/s` }))} />
          <div className="grid grid-cols-3 gap-3">
            <NumberField label={t('calc.minutes')} min={1} value={st.minutes} onChange={(v) => setSt({ ...st, minutes: v ?? 1 })} />
            <NumberField label={t('calc.days')} min={1} value={st.days} onChange={(v) => setSt({ ...st, days: v ?? 1 })} />
            <NumberField label={t('calc.cameras')} min={1} max={20} stepper value={st.cams} onChange={(v) => setSt({ ...st, cams: v ?? 1 })} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Out label={t('calc.perDay')} value={`${n(perDay, 0)} GB`} testid="storage-day" />
            <Out label={t('calc.wholeShoot')} value={`${n((perDay * st.days) / 1000, 2)} TB`} />
            <Out label={t('calc.backup')} value={`${n((perDay * st.days * 3) / 1000, 2)} TB`} />
          </div>
        </Box>

        <Box icon={<Timer size={16} />} title={`${t('calc.tc')} · ${t('calc.shutter')}`}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <SelectField label={t('calc.fps')} value={String(fps)} onChange={(v) => setFps(Number(v))} options={[24, 25, 30, 48, 50, 60].map((v) => ({ value: String(v), label: `${v} fps` }))} />
            <TextField label={t('calc.tc')} dir="ltr" value={tcIn} onChange={setTcIn} error={Number.isNaN(tcFrames) ? 'HH:MM:SS:FF' : undefined} />
            <NumberField label={t('calc.frames')} min={0} value={frames} onChange={(v) => setFrames(v ?? 0)} />
            <Slider label={t('calc.angle')} min={45} max={360} step={22.5} value={angle} onChange={setAngle} format={(v) => `${n(v, 1)}°`} />
          </div>
          <div className="grid grid-cols-3 gap-2">
            <Out label={`${t('calc.tc')} → ${t('calc.frames')}`} value={Number.isNaN(tcFrames) ? '—' : n(tcFrames, 0)} />
            <Out label={`${t('calc.frames')} → ${t('calc.tc')}`} value={framesToTimecode(frames, fps)} testid="tc-out" />
            <Out label={t('calc.shutter')} value={`1/${n(1 / shutterSpeed(fps, angle), 0)}`} />
          </div>
        </Box>

        <Box icon={<RectangleHorizontal size={16} />} title={t('calc.aspect')}>
          <div className="grid grid-cols-3 gap-3">
            <NumberField label={t('calc.width')} min={1} value={lb.w} onChange={(v) => setLb({ ...lb, w: v ?? 1 })} />
            <NumberField label={t('calc.height')} min={1} value={lb.h} onChange={(v) => setLb({ ...lb, h: v ?? 1 })} />
            <SelectField label={t('calc.target')} value={lb.r} onChange={(v) => setLb({ ...lb, r: v })} options={['1.33', '1.66', '1.85', '2', '2.2', '2.39', '2.76', '0.5625'].map((r) => ({ value: r, label: `${r}:1` }))} />
          </div>
          <div className="relative mx-auto bg-black rounded-md overflow-hidden" style={{ aspectRatio: `${lb.w}/${lb.h}`, maxHeight: 180 }}>
            <div className="absolute bg-gradient-to-br from-gold/50 to-rose/40" style={box.kind === 'letterbox' ? { insetInline: 0, top: `${(box.bar / lb.h) * 100}%`, bottom: `${(box.bar / lb.h) * 100}%` } : { insetBlock: 0, left: `${(box.bar / lb.w) * 100}%`, right: `${(box.bar / lb.w) * 100}%` }} />
          </div>
          <p className="text-sm text-center tabular-nums">{n(box.activeW, 0)} × {n(box.activeH, 0)} · {t('calc.bars')} {n(box.bar, 0)} px</p>
        </Box>

        <Box icon={<Sun size={16} />} title={t('calc.sun')}>
          <div className="grid grid-cols-2 gap-3">
            <SelectField label={t('calc.city')} value={sun.city} onChange={(v) => setSun({ ...sun, city: v })} options={CITIES.map((c) => ({ value: c.name, label: fa ? c.fa : c.name }))} />
            <DateField label={t('f.date')} value={sun.date} onChange={(v) => setSun({ ...sun, date: v })} />
          </div>
          {st2 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <Out label={t('calc.sunrise')} value={clock(st2.sunrise)} testid="sunrise" />
                <Out label={t('calc.noon')} value={clock(st2.noon)} />
                <Out label={t('calc.sunset')} value={clock(st2.sunset)} />
                <Out label={t('calc.golden')} value={`${clock(st2.goldenEveningStart)}–${clock(st2.sunset)}`} />
              </div>
              <div className="relative h-8 rounded-full overflow-hidden bg-gradient-to-r from-[#0b1230] via-[#5fa8d3] to-[#0b1230]" aria-hidden>
                <div className="absolute inset-y-0 bg-gradient-to-r from-[#f5b942] via-[#bfe3ff] to-[#f5b942] opacity-80" style={{ left: `${(st2.sunrise / 1440) * 100}%`, width: `${(st2.dayLengthMin / 1440) * 100}%` }} />
                <Clock size={14} className="absolute top-2 text-white" style={{ left: `${(st2.noon / 1440) * 100}%` }} />
              </div>
            </>
          )}
        </Box>
      </div>
    </div>
  );
}
