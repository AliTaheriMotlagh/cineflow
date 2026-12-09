import { motion } from 'motion/react';

export interface Slice {
  label: string;
  value: number;
  color: string;
}

/** Accessible SVG donut; legend is rendered by the caller. */
export function Donut({ data, size = 180, center }: { data: Slice[]; size?: number; center?: React.ReactNode }) {
  const total = data.reduce((a, d) => a + d.value, 0);
  const r = size / 2 - 14;
  const c = 2 * Math.PI * r;
  let offset = 0;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" role="img" aria-label={data.map((d) => `${d.label} ${total ? Math.round((d.value / total) * 100) : 0}%`).join(', ')}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth={18} />
        {total > 0 &&
          data.map((d) => {
            const len = (d.value / total) * c;
            const el = (
              <motion.circle
                key={d.label} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={d.color} strokeWidth={18}
                strokeDasharray={`${Math.max(0, len - 2)} ${c}`} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: -offset }} transition={{ duration: 0.8, ease: 'easeOut' }}
              />
            );
            offset += len;
            return el;
          })}
      </svg>
      {center && <div className="absolute inset-0 grid place-items-center text-center">{center}</div>}
    </div>
  );
}

/** Horizontal bars comparing planned vs actual. */
export function BudgetBars({ rows, format }: { rows: { label: string; total: number; actual: number }[]; format: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => Math.max(r.total, r.actual)));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="flex justify-between text-xs mb-1">
            <span className="text-fg/90 truncate">{r.label}</span>
            <span className="text-muted tabular-nums">{format(r.total)}</span>
          </div>
          <div className="relative h-2 rounded-full bg-white/[0.06] overflow-hidden">
            <motion.div className="absolute inset-y-0 start-0 rounded-full bg-gradient-to-r from-gold/80 to-[#f08c3a]" initial={{ width: 0 }} animate={{ width: `${(r.total / max) * 100}%` }} transition={{ duration: 0.7 }} />
            {r.actual > 0 && (
              <motion.div className="absolute inset-y-0 start-0 rounded-full border-2 border-sky" initial={{ width: 0 }} animate={{ width: `${(r.actual / max) * 100}%` }} transition={{ duration: 0.7, delay: 0.1 }} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
