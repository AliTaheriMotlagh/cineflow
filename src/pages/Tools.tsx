import { useState } from 'react';
import { ExternalLink, Search, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { useT } from '@/i18n';
import { TOOLS, TOOL_CATEGORIES } from '@/data/tools';
import type { ToolCategory } from '@/data/types';
import { useUI } from '@/store/ui';
import { pricingLabel, toolDesc, toolPlatforms } from '@/data/localize';
import { Badge, Button, Card, PageHeader, Toggle } from '@/components/ui';
import { Icon } from '@/components/icons';

const PRICE_COLOR = { free: '#4fd1a5', 'open-source': '#4fd1a5', freemium: '#5fa8d3', paid: '#9a9aab' } as const;

export function ToolsPage() {
  const { t, p, lang, num } = useT();
  const openAI = useUI((s) => s.openAI);
  const [cat, setCat] = useState<ToolCategory | 'all'>('all');
  const [q, setQ] = useState('');
  const [iran, setIran] = useState(false);
  const [free, setFree] = useState(false);
  const list = TOOLS.filter(
    (x) =>
      (cat === 'all' || x.category === cat) &&
      (!iran || x.iranFriendly) &&
      (!free || x.pricing === 'free' || x.pricing === 'open-source') &&
      `${x.name} ${x.desc} ${toolDesc(x, lang)}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <div>
      <PageHeader title={t('tools.title')} sub={t('tools.sub')} actions={<Button onClick={() => openAI('tools')}><Sparkles size={16} /> AI</Button>} />
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label={t('common.search')} className="field ps-9" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        <Toggle checked={iran} onChange={setIran} label={`🇮🇷 ${t('tools.iranOnly')}`} />
        <Toggle checked={free} onChange={setFree} label={t('tools.freeOnly')} />
        <span className="text-xs text-muted ms-auto" data-testid="tool-count" data-count={list.length}>{num(list.length)} {t('common.results')}</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 mb-4">
        <button onClick={() => setCat('all')} className={clsx('shrink-0 rounded-full px-3 py-1.5 text-xs border', cat === 'all' ? 'border-gold bg-gold/15 text-gold' : 'border-line text-muted')}>{t('common.all')}</button>
        {TOOL_CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => setCat(c.id)} className={clsx('shrink-0 flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs border transition', cat === c.id ? 'border-gold bg-gold/15 text-gold' : 'border-line text-muted hover:text-fg')}>
            <Icon name={c.icon} size={12} /> {p(c.label)}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {list.map((x) => {
          const c = TOOL_CATEGORIES.find((y) => y.id === x.category)!;
          return (
            <a key={x.id} href={x.url} target="_blank" rel="noreferrer noopener">
              <Card className="p-4 h-full hover:bg-white/[0.06] hover:-translate-y-0.5 transition group">
                <div className="flex items-start gap-3">
                  <span className="grid place-items-center size-10 rounded-xl bg-white/[0.06] text-gold shrink-0"><Icon name={c.icon} size={18} /></span>
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold flex items-center gap-2">{x.name} <ExternalLink size={12} className="text-muted opacity-0 group-hover:opacity-100" /></div>
                    <div className="text-[11px] text-muted">{toolPlatforms(x, lang)}</div>
                  </div>
                </div>
                <p className="text-sm text-fg/75 mt-3">{toolDesc(x, lang)}</p>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  <Badge color={PRICE_COLOR[x.pricing]}>{pricingLabel(x.pricing, lang)}</Badge>
                  {x.iranFriendly && <Badge color="#4fd1a5">🇮🇷 {t('tools.iranFriendly')}</Badge>}
                  {x.ai && <Badge color="#e0457b">{lang === 'fa' ? 'هوش مصنوعی' : 'AI'}</Badge>}
                </div>
              </Card>
            </a>
          );
        })}
      </div>
    </div>
  );
}
