import { useState } from 'react';
import { BookOpen, ExternalLink, Search } from 'lucide-react';
import clsx from 'clsx';
import { useT } from '@/i18n';
import { RESOURCES } from '@/data/resources';
import { glossary, resourceText } from '@/data/localize';
import type { Resource } from '@/data/types';
import { Badge, Card, PageHeader, Tabs } from '@/components/ui';

type Tab = 'learn' | 'festival' | 'funding' | 'schools' | 'glossary';
const KINDS: Record<Exclude<Tab, 'glossary'>, Resource['kind'][]> = {
  learn: ['book', 'course', 'channel', 'website'],
  festival: ['festival'],
  funding: ['funding'],
  schools: ['school', 'community', 'casting'],
};
const KIND_COLOR: Record<Resource['kind'], string> = { book: '#f5b942', course: '#5fa8d3', channel: '#ef6461', website: '#9b8afb', festival: '#e0457b', school: '#4fd1a5', community: '#4fd1a5', funding: '#f5b942', casting: '#9b8afb' };

const KIND_FA: Record<Resource['kind'], string> = { book: 'کتاب', course: 'دوره', channel: 'کانال', website: 'وب‌سایت', festival: 'جشنواره', school: 'مدرسه', community: 'جامعه', funding: 'حمایت مالی', casting: 'بازیگریابی' };

export function ResourcesPage() {
  const { t, lang } = useT();
  const [tab, setTab] = useState<Tab>('learn');
  const [region, setRegion] = useState<'all' | 'iran' | 'global'>('all');
  const [q, setQ] = useState('');
  const match = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  return (
    <div>
      <PageHeader
        title={t('resources.title')}
        actions={
          <Tabs value={tab} onChange={setTab} tabs={[{ id: 'learn', label: t('res.learn') }, { id: 'festival', label: t('res.festivals') }, { id: 'funding', label: t('res.funding') }, { id: 'schools', label: t('res.schools') }, { id: 'glossary', label: t('resources.glossary') }]} />
        }
      />
      <div className="flex flex-wrap gap-2 mb-5 items-center">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label={t('common.search')} className="field ps-9" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {tab !== 'glossary' &&
          (['all', 'iran', 'global'] as const).map((r) => (
            <button key={r} onClick={() => setRegion(r)} className={clsx('rounded-full px-3 py-1.5 text-xs border', region === r ? 'border-gold bg-gold/15 text-gold' : 'border-line text-muted')}>
              {r === 'all' ? t('common.all') : r === 'iran' ? `🇮🇷 ${t('res.iran')}` : `🌍 ${t('res.global')}`}
            </button>
          ))}
      </div>
      {tab === 'glossary' ? (
        <div className="grid md:grid-cols-2 gap-2">
          {glossary(lang).filter(([a, b]) => match(a + b)).map(([term, def]) => (
            <Card key={term} className="p-4">
              <div className="font-semibold text-gold">{term}</div>
              <div className="text-sm text-fg/80 mt-1">{def}</div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {RESOURCES.filter((r) => KINDS[tab].includes(r.kind) && (region === 'all' || r.region === region) && match(`${r.title} ${r.desc} ${r.by ?? ''} ${resourceText(r, lang).title} ${resourceText(r, lang).desc}`)).map((r) => {
            const txt = resourceText(r, lang);
            const body = (
              <Card className="p-4 h-full hover:bg-white/[0.05] transition">
                <div className="flex items-center gap-2 mb-2">
                  <Badge color={KIND_COLOR[r.kind]}>{r.kind === 'book' && <BookOpen size={10} />} {lang === 'fa' ? KIND_FA[r.kind] : r.kind}</Badge>
                  {r.region === 'iran' && <Badge color="#4fd1a5">🇮🇷</Badge>}
                  {r.free && <Badge color="#4fd1a5">{t('common.free')}</Badge>}
                  {r.url && <ExternalLink size={12} className="ms-auto text-muted" />}
                </div>
                <div className="font-semibold">{txt.title}</div>
                {r.by && <div className="text-xs text-muted">{r.by}</div>}
                <p className="text-sm text-fg/75 mt-2">{txt.desc}</p>
              </Card>
            );
            return r.url ? <a key={r.title} href={r.url} target="_blank" rel="noreferrer noopener">{body}</a> : <div key={r.title}>{body}</div>;
          })}
        </div>
      )}
    </div>
  );
}
