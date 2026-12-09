import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Circle, Dumbbell, ExternalLink, Search, Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { useT } from '@/i18n';
import { ROLES, ROLE_BY_ID } from '@/data/roles';
import { TOOL_BY_ID } from '@/data/tools';
import { PIPELINE, ALL_STEPS } from '@/data/pipeline';
import { roleText, toolDesc, pricingLabel } from '@/data/localize';
import { useSettings } from '@/store/settings';
import { useUI } from '@/store/ui';
import { Badge, Bar, Button, Card, PageHeader } from '@/components/ui';
import { Icon } from '@/components/icons';

const phaseColor = (id: string) => PIPELINE.find((p) => p.id === id)!.color;

function RoleDetail({ id }: { id: string }) {
  const { t, p, lang } = useT();
  const role = ROLE_BY_ID.get(id);
  const { learnedRoles, toggleLearned } = useSettings();
  const openAI = useUI((s) => s.openAI);
  if (!role) return <p>Not found. <Link to="/academy" className="text-gold">←</Link></p>;
  const learned = learnedRoles.includes(role.id);
  const txt = roleText(role, lang);
  const steps = ALL_STEPS.filter((s) => s.roles.includes(role.id));
  return (
    <div className="space-y-6">
      <Link to="/academy" className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"><ArrowLeft size={14} className="rtl:rotate-180" /> {t('academy.title')}</Link>
      <Card className="p-6 md:p-8 overflow-hidden" glow="#f5b942">
        <div className="absolute -top-24 -end-24 size-72 rounded-full bg-gold/20 blur-3xl" />
        <div className="relative flex flex-wrap items-start gap-5">
          <div className="grid place-items-center size-16 rounded-2xl bg-gradient-to-br from-gold to-rose text-ink"><Icon name={role.icon} size={30} /></div>
          <div className="flex-1 min-w-[240px]">
            <Badge color="#f5b942">{p(role.dept)}</Badge>
            <h1 className="font-display text-4xl font-semibold mt-2">{p(role.title)}</h1>
            <p className="mt-3 text-fg/85 max-w-2xl leading-relaxed">{txt.summary}</p>
            <div className="mt-3 flex flex-wrap gap-1.5 items-center">
              <span className="text-xs text-muted">{t('academy.phases')}:</span>
              {role.phases.map((ph) => <Badge key={ph} color={phaseColor(ph)}>{p(PIPELINE.find((x) => x.id === ph)!.title)}</Badge>)}
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <Button variant={learned ? 'subtle' : 'primary'} onClick={() => toggleLearned(role.id)}>
              {learned ? <CheckCircle2 size={16} className="text-mint" /> : <Circle size={16} />} {learned ? t('academy.learned') : t('academy.complete')}
            </Button>
            <Button onClick={() => openAI('academy', role.title.en)}><Sparkles size={16} /> AI</Button>
          </div>
        </div>
      </Card>
      <div className="grid md:grid-cols-2 gap-4">
        <Card className="p-5">
          <h2 className="font-semibold mb-3">{t('academy.responsibilities')}</h2>
          <ul className="space-y-2 text-sm">{txt.responsibilities.map((r) => <li key={r} className="flex gap-2"><span className="text-gold">▸</span>{r}</li>)}</ul>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold mb-3">{t('academy.skills')}</h2>
          <div className="flex flex-wrap gap-2">{txt.skills.map((s) => <Badge key={s} color="#9b8afb" className="text-xs px-3 py-1">{s}</Badge>)}</div>
          <h2 className="font-semibold mt-5 mb-2">{t('academy.career')}</h2>
          <p className="text-sm text-fg/85">{txt.career}</p>
        </Card>
        <Card className="p-5 md:col-span-2 border-gold/30">
          <h2 className="font-semibold mb-2 flex items-center gap-2 text-gold"><Dumbbell size={18} /> {t('academy.exercise')}</h2>
          <p className="text-fg/90">{txt.exercise}</p>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold mb-3">{t('pipeline.tools')}</h2>
          <div className="space-y-2">
            {role.tools.map((id) => {
              const tool = TOOL_BY_ID.get(id)!;
              return (
                <a key={id} href={tool.url} target="_blank" rel="noreferrer noopener" className="flex items-center gap-2 text-sm hover:text-gold">
                  {tool.name} <span className="text-xs text-muted">— {pricingLabel(tool.pricing, lang)} · {toolDesc(tool, lang)}</span> <ExternalLink size={12} className="ms-auto text-muted" />
                </a>
              );
            })}
          </div>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold mb-3">{t('nav.pipeline')}</h2>
          <div className="flex flex-wrap gap-2">
            {steps.map((s) => (
              <Link key={s.id} to={`/pipeline/${s.id}`}><Badge color={phaseColor(s.phaseId)} className="text-xs px-3 py-1 hover:brightness-125">{p(s.title)}</Badge></Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function AcademyPage() {
  const { t, p, lang, num } = useT();
  const { roleId } = useParams();
  const learned = useSettings((s) => s.learnedRoles);
  const [q, setQ] = useState('');
  const [phase, setPhase] = useState<string>('all');
  if (roleId) return <RoleDetail id={roleId} />;
  const filtered = ROLES.filter((r) => (phase === 'all' || r.phases.includes(phase as never)) && `${r.title.en} ${r.title.fa} ${r.dept.en} ${r.summary}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div>
      <PageHeader eyebrow={`${num(learned.length)} / ${num(ROLES.length)}`} title={t('academy.title')} sub={t('academy.sub')} />
      <Bar value={learned.length / ROLES.length} className="mb-6 h-2" color="#4fd1a5" />
      <div className="flex flex-wrap gap-2 mb-5">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search size={14} className="absolute start-3 top-1/2 -translate-y-1/2 text-muted" />
          <input aria-label={t('common.search')} className="field ps-9" placeholder={t('common.search')} value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
        {['all', ...PIPELINE.map((x) => x.id)].map((id) => (
          <button key={id} onClick={() => setPhase(id)} className={clsx('rounded-full px-3 py-1.5 text-xs border transition', phase === id ? 'border-gold bg-gold/15 text-gold' : 'border-line text-muted hover:text-fg')}>
            {id === 'all' ? t('common.all') : p(PIPELINE.find((x) => x.id === id)!.title)}
          </button>
        ))}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        {filtered.map((r) => (
          <Link key={r.id} to={`/academy/${r.id}`}>
            <Card className="p-5 h-full hover:-translate-y-1 hover:bg-white/[0.06] transition group">
              <div className="flex items-start justify-between">
                <span className="grid place-items-center size-11 rounded-xl bg-gold/10 text-gold group-hover:bg-gold group-hover:text-ink transition"><Icon name={r.icon} size={20} /></span>
                {learned.includes(r.id) && <CheckCircle2 size={18} className="text-mint" aria-label={t('academy.learned')} />}
              </div>
              <div className="mt-4 font-display text-lg font-semibold">{p(r.title)}</div>
              <div className="text-xs text-muted">{p(r.dept)}</div>
              <p className="mt-2 text-sm text-fg/75 line-clamp-3">{roleText(r, lang).summary}</p>
              <div className="mt-3 flex gap-1">{r.phases.map((ph) => <span key={ph} className="h-1 flex-1 rounded-full" style={{ background: phaseColor(ph) }} />)}</div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
