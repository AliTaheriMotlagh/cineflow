import { useEffect, useId, useLayoutEffect, useRef, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Minus, Plus, X } from 'lucide-react';
import { useT } from '@/i18n';
import { formatTyping, groupDigits, normalizeDigits, parseNumber, toPersianDigits } from '@/domain/numbers';
import { formatCompact, CURRENCIES, type CurrencyCode } from '@/domain/currency';
import { isoToJalali, jalaliMonthLength, jalaliToIso, jalaliWeekday, JALALI_MONTHS, WEEKDAYS_FA } from '@/domain/jalali';
import { fromISO, toISO } from '@/domain/schedule';

/* ---------- Field shell ---------- */
export function FieldShell({ label, hint, error, children, className, htmlFor }: { label?: string; hint?: ReactNode; error?: string; children: ReactNode; className?: string; htmlFor?: string }) {
  return (
    <div className={clsx('space-y-1.5', className)}>
      {label && <label htmlFor={htmlFor} className="block text-xs font-medium text-muted">{label}</label>}
      {children}
      {error ? <p role="alert" className="text-[11px] text-ember">{error}</p> : hint ? <p className="text-[11px] text-muted/80">{hint}</p> : null}
    </div>
  );
}

type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value'> & { value: string; onChange: (v: string) => void };

export function TextField({ label, hint, error, icon, className, value, onChange, ...rest }: InputProps & { label?: string; hint?: ReactNode; error?: string; icon?: ReactNode }) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} htmlFor={id}>
      <div className="relative">
        {icon && <span className="absolute start-3 top-1/2 -translate-y-1/2 text-muted pointer-events-none">{icon}</span>}
        <input id={id} dir="auto" aria-invalid={!!error} {...rest} value={value} onChange={(e) => onChange(e.target.value)} className={clsx('field', icon && 'ps-9', error && 'border-ember/60')} />
      </div>
    </FieldShell>
  );
}

export function TextArea({ label, hint, value, onChange, className, ...rest }: Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'onChange' | 'value'> & { label?: string; hint?: ReactNode; value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <FieldShell label={label} hint={hint} className={className} htmlFor={id}>
      <textarea id={id} dir="auto" {...rest} value={value} onChange={(e) => onChange(e.target.value)} className="field resize-y" />
    </FieldShell>
  );
}

export function SelectField<T extends string>({ label, value, onChange, options, className, size = 'md', ariaLabel }: { label?: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[]; className?: string; size?: 'sm' | 'md'; ariaLabel?: string }) {
  const id = useId();
  return (
    <FieldShell label={label} className={className} htmlFor={id}>
      <div className="relative">
        <select id={id} aria-label={ariaLabel ?? label} value={value} onChange={(e) => onChange(e.target.value as T)} className={clsx('field appearance-none pe-8 cursor-pointer', size === 'sm' && 'field-sm')}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <ChevronDown size={14} className="absolute end-2.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none" />
      </div>
    </FieldShell>
  );
}

/* ---------- Numbers & money ---------- */
export interface NumberFieldProps {
  value: number | undefined;
  onChange: (v: number | undefined) => void;
  label?: string;
  ariaLabel?: string;
  hint?: ReactNode;
  min?: number;
  max?: number;
  step?: number;
  suffix?: ReactNode;
  stepper?: boolean;
  allowEmpty?: boolean;
  placeholder?: string;
  size?: 'sm' | 'md';
  className?: string;
  group?: boolean;
}

/**
 * Accepts Latin, Persian (۰-۹) and Arabic digits, groups thousands while typing,
 * clamps to min/max on blur and never emits NaN.
 */
export function NumberField({ value, onChange, label, ariaLabel, hint, min, max, step = 1, suffix, stepper, allowEmpty, placeholder, size = 'md', className, group = true }: NumberFieldProps) {
  const { lang } = useT();
  const id = useId();
  const show = (v: number | undefined) => (v === undefined || Number.isNaN(v) ? '' : group ? groupDigits(v, lang) : lang === 'fa' ? toPersianDigits(v) : String(v));
  const [text, setText] = useState(show(value));
  const [focused, setFocused] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!focused) setText(show(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, lang, focused]);
  const clamp = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
  const commit = (n: number | undefined) => onChange(n === undefined ? undefined : clamp(n));
  return (
    <FieldShell label={label} hint={hint} error={error} className={className} htmlFor={id}>
      <div className="relative flex items-stretch">
        {stepper && (
          <button type="button" aria-label="decrease" onClick={() => commit((value ?? 0) - step)} className="shrink-0 grid place-items-center px-2 rounded-s-xl border border-e-0 border-line bg-white/[0.04] hover:bg-white/[0.08]"><Minus size={13} /></button>
        )}
        <input
          id={id}
          aria-label={ariaLabel ?? label}
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          placeholder={placeholder}
          value={text}
          onFocus={() => setFocused(true)}
          onChange={(e) => {
            const raw = e.target.value;
            const norm = normalizeDigits(raw);
            if (norm && !/^-?\d*\.?\d*$/.test(norm)) {
              setError(lang === 'fa' ? 'فقط عدد وارد کنید' : 'Numbers only');
              return;
            }
            setError('');
            setText(group ? formatTyping(raw, lang) : raw);
            const n = parseNumber(raw);
            if (!Number.isNaN(n)) onChange(n);
            else if (!norm && allowEmpty) onChange(undefined);
          }}
          onBlur={() => {
            setFocused(false);
            const n = parseNumber(text);
            if (Number.isNaN(n)) commit(allowEmpty ? undefined : min ?? 0);
            else if (n !== clamp(n)) commit(n);
            setText(show(Number.isNaN(n) ? (allowEmpty ? undefined : min ?? 0) : clamp(n)));
          }}
          className={clsx('field tabular-nums text-end', size === 'sm' && 'field-sm', stepper && 'rounded-none', suffix && 'pe-14', error && 'border-ember/60')}
        />
        {suffix && <span className="absolute end-3 top-1/2 -translate-y-1/2 text-[11px] text-muted pointer-events-none" style={stepper ? { insetInlineEnd: 40 } : undefined}>{suffix}</span>}
        {stepper && (
          <button type="button" aria-label="increase" onClick={() => commit((value ?? 0) + step)} className="shrink-0 grid place-items-center px-2 rounded-e-xl border border-s-0 border-line bg-white/[0.04] hover:bg-white/[0.08]"><Plus size={13} /></button>
        )}
      </div>
    </FieldShell>
  );
}

export function MoneyField({ currency, showWords = true, ...props }: Omit<NumberFieldProps, 'suffix' | 'group'> & { currency: CurrencyCode; showWords?: boolean }) {
  const { lang } = useT();
  const info = CURRENCIES[currency];
  const unit = lang === 'fa' ? info.nameFa : currency === 'IRT' ? 'Toman' : info.code;
  const words = showWords && props.value && Math.abs(props.value) >= 10_000 ? `≈ ${formatCompact(props.value, lang)} ${unit}` : undefined;
  return <NumberField {...props} min={props.min ?? 0} suffix={unit} hint={props.hint ?? words} />;
}

/* ---------- Segmented, chips, slider ---------- */
export function Segmented<T extends string>({ value, onChange, options, ariaLabel, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; ariaLabel?: string; size?: 'sm' | 'md' }) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex rounded-xl border border-line bg-white/[0.03] p-1 gap-1 flex-wrap">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
          className={clsx('rounded-lg transition', size === 'sm' ? 'px-2.5 py-1 text-xs' : 'px-3 py-1.5 text-sm', value === o.value ? 'bg-gold text-ink font-semibold shadow' : 'text-muted hover:text-fg hover:bg-white/[0.05]')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ChipsInput({ value, onChange, label, placeholder }: { value: string[]; onChange: (v: string[]) => void; label?: string; placeholder?: string }) {
  const [text, setText] = useState('');
  const id = useId();
  const add = () => {
    const parts = text.split(/[,،]/).map((x) => x.trim()).filter(Boolean).filter((x) => !value.includes(x));
    if (parts.length) onChange([...value, ...parts]);
    setText('');
  };
  return (
    <FieldShell label={label} htmlFor={id}>
      <div className="field flex flex-wrap gap-1.5 items-center min-h-[40px] py-1.5">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 rounded-full bg-gold/15 text-gold text-xs ps-2.5 pe-1 py-0.5">
            {v}
            <button type="button" aria-label={`remove ${v}`} onClick={() => onChange(value.filter((x) => x !== v))} className="rounded-full hover:bg-gold/20 p-0.5"><X size={11} /></button>
          </span>
        ))}
        <input
          id={id}
          dir="auto"
          className="flex-1 min-w-[80px] bg-transparent text-sm"
          value={text}
          placeholder={value.length ? '' : placeholder}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',' || e.key === '،') {
              e.preventDefault();
              add();
            } else if (e.key === 'Backspace' && !text && value.length) onChange(value.slice(0, -1));
          }}
          onBlur={add}
        />
      </div>
    </FieldShell>
  );
}

export function Slider({ label, value, onChange, min, max, step = 1, format }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number; format?: (v: number) => string }) {
  const id = useId();
  return (
    <div className="space-y-1.5">
      <div className="flex justify-between text-xs"><label htmlFor={id} className="text-muted font-medium">{label}</label><span className="tabular-nums text-gold">{format ? format(value) : value}</span></div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-[#f5b942] cursor-pointer" />
    </div>
  );
}

/* ---------- Dates: Jalali (fa) or Gregorian (en) ---------- */
const EN_WEEK = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const EN_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatDateField(iso: string, lang: 'en' | 'fa') {
  if (!iso) return '';
  if (lang === 'fa') {
    const j = isoToJalali(iso);
    return toPersianDigits(`${j.jd} ${JALALI_MONTHS[j.jm - 1]} ${j.jy}`);
  }
  return fromISO(iso).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' });
}

interface MonthView { y: number; m: number } // Jalali or Gregorian month depending on calendar

export function DateField({ value, onChange, label, ariaLabel, size = 'md', className }: { value: string; onChange: (iso: string) => void; label?: string; ariaLabel?: string; size?: 'sm' | 'md'; className?: string }) {
  const { lang } = useT();
  const fa = lang === 'fa';
  const id = useId();
  const btn = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const today = toISO(new Date());
  const initView = (iso: string): MonthView => {
    const base = iso || today;
    if (fa) {
      const j = isoToJalali(base);
      return { y: j.jy, m: j.jm };
    }
    const d = fromISO(base);
    return { y: d.getFullYear(), m: d.getMonth() + 1 };
  };
  const [view, setView] = useState<MonthView>(() => initView(value));
  useEffect(() => setView(initView(value)), [value, fa]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const w = 288;
    const left = Math.min(window.innerWidth - w - 8, Math.max(8, fa ? r.right - w : r.left));
    const top = r.bottom + 330 > window.innerHeight ? Math.max(8, r.top - 330) : r.bottom + 6;
    setPos({ top, left });
  }, [open, fa]);
  useEffect(() => {
    if (!open) return;
    const h = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open]);

  const shift = (d: number) => setView((v) => {
    let m = v.m + d;
    let y = v.y;
    if (m < 1) { m = 12; y--; }
    if (m > 12) { m = 1; y++; }
    return { y, m };
  });

  const days: { iso: string; day: number; off: boolean }[] = [];
  let lead = 0;
  if (fa) {
    lead = jalaliWeekday(view.y, view.m, 1);
    for (let d = 1; d <= jalaliMonthLength(view.y, view.m); d++) days.push({ iso: jalaliToIso(view.y, view.m, d), day: d, off: jalaliWeekday(view.y, view.m, d) === 6 });
  } else {
    lead = new Date(view.y, view.m - 1, 1).getDay();
    const len = new Date(view.y, view.m, 0).getDate();
    for (let d = 1; d <= len; d++) days.push({ iso: toISO(new Date(view.y, view.m - 1, d)), day: d, off: [0, 6].includes(new Date(view.y, view.m - 1, d).getDay()) });
  }
  const title = fa ? `${JALALI_MONTHS[view.m - 1]} ${toPersianDigits(view.y)}` : `${EN_MONTHS[view.m - 1]} ${view.y}`;

  return (
    <FieldShell label={label} className={className} htmlFor={id}>
      <button
        id={id}
        ref={btn}
        type="button"
        aria-label={ariaLabel ?? label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className={clsx('field flex items-center justify-between gap-2 text-start', size === 'sm' && 'field-sm')}
      >
        <span className={clsx(!value && 'text-muted/60')}>{value ? formatDateField(value, lang) : fa ? 'انتخاب تاریخ' : 'Pick a date'}</span>
        <CalendarDays size={15} className="text-muted shrink-0" />
      </button>
      {open &&
        createPortal(
          <>
            <div className="fixed inset-0 z-[60]" onClick={() => setOpen(false)} />
            <div role="dialog" aria-label={fa ? 'تقویم' : 'Calendar'} dir={fa ? 'rtl' : 'ltr'} className="fixed z-[61] w-72 rounded-2xl border border-line bg-ink-3/95 backdrop-blur-xl p-3 shadow-2xl animate-fade-up" style={pos}>
              <div className="flex items-center justify-between mb-2">
                <button type="button" aria-label={fa ? 'ماه قبل' : 'Previous month'} onClick={() => shift(-1)} className="grid place-items-center size-8 rounded-lg hover:bg-white/10">{fa ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}</button>
                <div className="font-semibold text-sm" aria-live="polite">{title}</div>
                <button type="button" aria-label={fa ? 'ماه بعد' : 'Next month'} onClick={() => shift(1)} className="grid place-items-center size-8 rounded-lg hover:bg-white/10">{fa ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}</button>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center text-[11px] text-muted mb-1">{(fa ? WEEKDAYS_FA : EN_WEEK).map((w) => <div key={w}>{w}</div>)}</div>
              <div className="grid grid-cols-7 gap-1">
                {Array.from({ length: lead }, (_, i) => <div key={`l${i}`} />)}
                {days.map((d) => (
                  <button
                    key={d.iso}
                    type="button"
                    aria-label={formatDateField(d.iso, lang)}
                    aria-pressed={d.iso === value}
                    onClick={() => { onChange(d.iso); setOpen(false); }}
                    className={clsx('h-8 rounded-lg text-sm tabular-nums transition', d.iso === value ? 'bg-gold text-ink font-bold' : d.iso === today ? 'ring-1 ring-gold/60 text-gold' : d.off ? 'text-ember/80 hover:bg-white/10' : 'hover:bg-white/10')}
                  >
                    {fa ? toPersianDigits(d.day) : d.day}
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-2 pt-2 border-t border-line">
                <button type="button" className="text-xs text-gold hover:underline" onClick={() => { onChange(today); setOpen(false); }}>{fa ? 'امروز' : 'Today'}</button>
                <span className="text-[11px] text-muted">{fa ? 'جمعه‌ها قرمز' : 'Weekends in red'}</span>
              </div>
            </div>
          </>,
          document.body,
        )}
    </FieldShell>
  );
}
