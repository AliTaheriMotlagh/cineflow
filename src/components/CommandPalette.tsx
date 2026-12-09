import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'motion/react';
import { CornerDownLeft, ExternalLink, Search } from 'lucide-react';
import clsx from 'clsx';
import { useT } from '@/i18n';
import { ALL_STEPS } from '@/data/pipeline';
import { ROLES } from '@/data/roles';
import { TOOLS } from '@/data/tools';
import { toolDesc } from '@/data/localize';
import { NAV_ITEMS } from './nav';

interface Item { group: string; label: string; sub?: string; to?: string; href?: string }

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, p, lang } = useT();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  const all = useMemo<Item[]>(
    () => [
      ...NAV_ITEMS.map((n) => ({ group: t('cmd.pages'), label: t(n.key), to: n.to })),
      ...ALL_STEPS.map((s) => ({ group: t('cmd.steps'), label: p(s.title), sub: p(s.summary), to: `/pipeline/${s.id}` })),
      ...ROLES.map((r) => ({ group: t('cmd.roles'), label: p(r.title), sub: p(r.dept), to: `/academy/${r.id}` })),
      ...TOOLS.map((x) => ({ group: t('cmd.tools'), label: x.name, sub: toolDesc(x, lang), href: x.url })),
    ],
    [lang], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const results = useMemo(() => {
    const s = q.trim().toLowerCase();
    const list = s ? all.filter((i) => `${i.label} ${i.sub ?? ''}`.toLowerCase().includes(s)) : all.filter((i) => i.group === t('cmd.pages'));
    return list.slice(0, 40);
  }, [q, all]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => input.current?.focus(), 30);
    }
  }, [open]);
  useEffect(() => {
    setActive(0);
  }, [q]);

  const go = (i: Item | undefined) => {
    if (!i) return;
    onClose();
    if (i.to) nav(i.to);
    else if (i.href) window.open(i.href, '_blank', 'noopener');
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[70] flex items-start justify-center p-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
          <motion.div role="dialog" aria-label={t('cmd.open')} className="relative w-full max-w-xl rounded-2xl border border-line bg-ink-2/95 shadow-2xl overflow-hidden" initial={{ y: -10, scale: 0.98 }} animate={{ y: 0, scale: 1 }}>
            <div className="flex items-center gap-3 px-4 border-b border-line">
              <Search size={18} className="text-gold" />
              <input
                ref={input}
                dir="auto"
                aria-label={t('cmd.placeholder')}
                className="flex-1 bg-transparent py-4 text-base"
                placeholder={t('cmd.placeholder')}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(results.length - 1, a + 1)); }
                  if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
                  if (e.key === 'Enter') go(results[active]);
                  if (e.key === 'Escape') onClose();
                }}
              />
              <kbd className="text-[10px] text-muted border border-line rounded px-1.5 py-0.5">ESC</kbd>
            </div>
            <ul role="listbox" className="max-h-[50vh] overflow-y-auto p-2">
              {results.length === 0 && <li className="p-6 text-center text-sm text-muted">{t('cmd.empty')}</li>}
              {results.map((r, i) => (
                <li key={`${r.group}-${r.label}-${i}`} role="option" aria-selected={i === active}>
                  {(i === 0 || results[i - 1].group !== r.group) && <div className="px-3 pt-2 pb-1 text-[10px] uppercase tracking-widest text-muted">{r.group}</div>}
                  <button onMouseEnter={() => setActive(i)} onClick={() => go(r)} className={clsx('w-full flex items-center gap-3 rounded-xl px-3 py-2 text-start', i === active ? 'bg-gold/15' : 'hover:bg-white/[0.04]')}>
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm truncate">{r.label}</span>
                      {r.sub && <span className="block text-xs text-muted truncate">{r.sub}</span>}
                    </span>
                    {r.href ? <ExternalLink size={14} className="text-muted" /> : i === active && <CornerDownLeft size={14} className="text-gold" />}
                  </button>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
