import { useEffect, useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { X } from 'lucide-react';

type Variant = 'primary' | 'ghost' | 'outline' | 'danger' | 'subtle';
export function Button({ variant = 'outline', size = 'md', className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg' }) {
  return (
    <button
      {...rest}
      className={clsx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-gold/70 whitespace-nowrap',
        size === 'sm' && 'px-2.5 py-1.5 text-xs',
        size === 'md' && 'px-4 py-2 text-sm',
        size === 'lg' && 'px-6 py-3 text-base',
        variant === 'primary' && 'bg-gradient-to-r from-gold to-[#f08c3a] text-ink shadow-[0_8px_30px_-8px_rgba(245,185,66,0.6)] hover:brightness-110',
        variant === 'outline' && 'border border-line bg-white/[0.03] hover:bg-white/[0.08] hover:border-white/20',
        variant === 'ghost' && 'hover:bg-white/[0.06] text-muted hover:text-fg',
        variant === 'subtle' && 'bg-white/[0.06] hover:bg-white/[0.1]',
        variant === 'danger' && 'text-ember hover:bg-ember/10',
        className,
      )}
    />
  );
}

export function Card({ className, children, glow, ...rest }: { className?: string; children: ReactNode; glow?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={clsx('glass rounded-2xl relative', className)} style={glow ? { boxShadow: `0 0 0 1px ${glow}22, 0 20px 60px -30px ${glow}66` } : undefined}>
      {children}
    </div>
  );
}

export function Badge({ children, color = '#9a9aab', className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span className={clsx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium', className)} style={{ background: `${color}1f`, color }}>
      {children}
    </span>
  );
}

export function Field({ label, children, hint, className }: { label: string; children: ReactNode; hint?: string; className?: string }) {
  return (
    <label className={clsx('block space-y-1.5', className)}>
      <span className="block text-xs font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="block text-[11px] text-muted/70">{hint}</span>}
    </label>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, className }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void; className?: string }) {
  const id = useId();
  return (
    <div role="tablist" className={clsx('inline-flex gap-1 rounded-xl bg-white/[0.04] border border-line p-1 overflow-x-auto max-w-full', className)}>
      {tabs.map((t) => (
        <button
          key={t.id}
          role="tab"
          aria-selected={value === t.id}
          onClick={() => onChange(t.id)}
          className={clsx('relative rounded-lg px-3 py-1.5 text-sm transition whitespace-nowrap', value === t.id ? 'text-ink font-semibold' : 'text-muted hover:text-fg')}
        >
          {value === t.id && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-lg bg-gold" transition={{ type: 'spring', bounce: 0.15, duration: 0.3 }} />}
          <span className="relative">{t.label}</span>
        </button>
      ))}
    </div>
  );
}

export function ProgressRing({ value, size = 64, stroke = 6, color = '#f5b942', label }: { value: number; size?: number; stroke?: number; color?: string; label?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }} role="progressbar" aria-valuenow={Math.round(v * 100)} aria-valuemin={0} aria-valuemax={100}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} fill="none" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={c} initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - v) }} transition={{ duration: 0.9, ease: 'easeOut' }}
          style={{ filter: `drop-shadow(0 0 6px ${color}88)` }}
        />
      </svg>
      <span className="absolute text-xs font-semibold tabular-nums">{label ?? `${Math.round(v * 100)}%`}</span>
    </div>
  );
}

export function Bar({ value, color = '#f5b942', className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={clsx('h-1.5 rounded-full bg-white/[0.07] overflow-hidden', className)}>
      <motion.div className="h-full rounded-full" style={{ background: color }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, value * 100)}%` }} transition={{ duration: 0.7 }} />
    </div>
  );
}

export function Stat({ label, value, sub, icon, color = '#f5b942' }: { label: string; value: ReactNode; sub?: ReactNode; icon?: ReactNode; color?: string }) {
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 text-xs text-muted">
        {icon && <span className="grid place-items-center size-7 rounded-lg" style={{ background: `${color}1a`, color }}>{icon}</span>}
        {label}
      </div>
      <div className="mt-2 text-2xl font-semibold tabular-nums tracking-tight">{value}</div>
      {sub && <div className="text-xs text-muted mt-0.5">{sub}</div>}
    </Card>
  );
}

export function PageHeader({ title, sub, actions, eyebrow }: { title: string; sub?: string; actions?: ReactNode; eyebrow?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 mb-6 animate-fade-up min-w-0">
      <div className="max-w-2xl min-w-0">
        {eyebrow && <div className="mb-2 text-xs uppercase tracking-[0.2em] text-gold/80">{eyebrow}</div>}
        <h1 className="font-display text-3xl md:text-4xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-2 text-muted text-sm md:text-base">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2 no-print min-w-0 max-w-full">{actions}</div>}
    </header>
  );
}

export function Empty({ icon, title, children }: { icon: ReactNode; title: string; children?: ReactNode }) {
  return (
    <div className="grid place-items-center text-center py-14 px-6">
      <div className="grid place-items-center size-14 rounded-2xl bg-gold/10 text-gold mb-4">{icon}</div>
      <p className="font-medium">{title}</p>
      {children && <div className="mt-3 text-sm text-muted max-w-md">{children}</div>}
    </div>
  );
}

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-50 grid place-items-center p-4" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            role="dialog" aria-modal="true" aria-label={title}
            className={clsx('relative w-full rounded-2xl border border-line bg-ink-2 shadow-2xl max-h-[90vh] overflow-y-auto', wide ? 'max-w-3xl' : 'max-w-lg')}
            initial={{ y: 20, scale: 0.97 }} animate={{ y: 0, scale: 1 }} exit={{ y: 10, opacity: 0 }}
          >
            <div className="flex items-center justify-between px-5 pt-5">
              <h2 className="font-display text-xl font-semibold">{title}</h2>
              <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose}><X size={16} /></Button>
            </div>
            <div className="p-5">{children}</div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Drawer({ open, onClose, title, children, side = 'end', width = 'max-w-xl' }: { open: boolean; onClose: () => void; title: ReactNode; children: ReactNode; side?: 'end' | 'start'; width?: string }) {
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl';
  const fromRight = (side === 'end') !== rtl;
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-40 no-print overflow-hidden">
          <motion.div className="absolute inset-0 bg-black/60 backdrop-blur-[2px]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
            className={clsx('absolute top-0 bottom-0 w-full bg-ink-2/95 border-line backdrop-blur-xl flex flex-col', width, fromRight ? 'right-0 border-l' : 'left-0 border-r')}
            initial={{ x: fromRight ? '100%' : '-100%' }} animate={{ x: 0 }} exit={{ x: fromRight ? '100%' : '-100%' }} transition={{ type: 'spring', bounce: 0, duration: 0.4 }}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-line">
              <div className="min-w-0 font-semibold">{title}</div>
              <Button variant="ghost" size="sm" aria-label="Close" onClick={onClose}><X size={16} /></Button>
            </div>
            <div className="flex-1 overflow-y-auto">{children}</div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="inline-flex items-center gap-2 cursor-pointer select-none text-sm">
      <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={clsx('relative h-5 w-9 rounded-full transition', checked ? 'bg-gold' : 'bg-white/15')}>
        <span className={clsx('absolute top-0.5 size-4 rounded-full bg-white transition-all', checked ? 'start-[18px]' : 'start-0.5')} />
      </button>
      {label}
    </label>
  );
}

export function download(filename: string, content: string, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
