import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, CalendarDays, Check, Clapperboard, FileText, GraduationCap, Sparkles, Trash2, Users, Wallet, Workflow, Wrench } from 'lucide-react';
import { useT } from '@/i18n';
import { useActiveProject, useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import { PIPELINE } from '@/data/pipeline';
import { nextStep, overallProgress, phaseProgress } from '@/domain/progress';
import { summarize } from '@/domain/budget';
import { formatMoney, formatMoneyShort } from '@/domain/currency';
import { parseScreenplay } from '@/domain/screenplay';
import { daysBetween, formatDate, phaseTimeline, toISO } from '@/domain/schedule';
import { REGIONS } from '@/domain/regions';
import { uid } from '@/domain/id';
import { Badge, Button, Card, ProgressRing, Stat } from '@/components/ui';
import { DateField } from '@/components/form';
import { NAV_ITEMS } from '@/components/nav';

function Hero() {
  const { t, p } = useT();
  const setWizard = useUI((s) => s.setWizard);
  const features = [
    { to: '/pipeline', icon: <Workflow />, title: t('nav.pipeline'), color: '#f5b942' },
    { to: '/budget', icon: <Wallet />, title: t('nav.budget'), color: '#ef6461' },
    { to: '/schedule', icon: <CalendarDays />, title: t('nav.schedule'), color: '#e0457b' },
    { to: '/script', icon: <FileText />, title: t('nav.script'), color: '#5fa8d3' },
    { to: '/casting', icon: <Users />, title: t('nav.casting'), color: '#9b8afb' },
    { to: '/academy', icon: <GraduationCap />, title: t('nav.academy'), color: '#4fd1a5' },
    { to: '/tools', icon: <Wrench />, title: t('nav.tools'), color: '#f5b942' },
    { to: '/ai', icon: <Sparkles />, title: t('nav.ai'), color: '#e0457b' },
  ];
  return (
    <div className="space-y-14">
      <section className="relative pt-6 md:pt-14">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
          <Badge color="#f5b942" className="mb-6"><Clapperboard size={12} /> {t('tagline')}</Badge>
          <h1 className="font-display text-5xl md:text-7xl font-semibold tracking-tight leading-[1.02]">
            {t('home.hero1')}
            <br />
            <span className="text-gradient animate-shimmer">{t('home.hero2')}</span>
          </h1>
          <p className="mt-6 max-w-2xl text-base md:text-lg text-muted leading-relaxed">{t('home.heroSub')}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button variant="primary" size="lg" onClick={() => setWizard(true)}>{t('home.start')} <ArrowRight size={18} className="rtl:rotate-180" /></Button>
            <Link to="/pipeline"><Button size="lg">{t('home.explore')}</Button></Link>
          </div>
        </motion.div>
      </section>

      <section aria-label={t('pipeline.title')} className="relative">
        <div className="h-2.5 sprockets mb-2 opacity-70" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {PIPELINE.map((ph, i) => (
            <motion.div key={ph.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
              <Link to={`/pipeline#${ph.id}`}>
                <Card className="p-4 h-full hover:-translate-y-1 transition group overflow-hidden" glow={ph.color}>
                  <div className="absolute -top-8 -end-8 size-24 rounded-full blur-2xl opacity-30 group-hover:opacity-60 transition" style={{ background: ph.color }} />
                  <div className="text-xs tabular-nums" style={{ color: ph.color }}>0{i + 1}</div>
                  <div className="mt-1 font-display text-lg font-semibold">{p(ph.title)}</div>
                  <div className="mt-1 text-xs text-muted">{p(ph.tagline)}</div>
                  <div className="mt-3 text-[11px] text-muted">{ph.steps.length} {t('common.steps')}</div>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
        <div className="h-2.5 sprockets mt-2 opacity-70" />
      </section>

      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {features.map((f) => (
          <Link key={f.to} to={f.to}>
            <Card className="p-5 hover:bg-white/[0.06] transition flex items-center gap-3">
              <span className="grid place-items-center size-10 rounded-xl" style={{ background: `${f.color}1a`, color: f.color }}>{f.icon}</span>
              <span className="font-medium">{f.title}</span>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}

function Timeline() {
  const { t, p, lang } = useT();
  const project = useActiveProject()!;
  const spans = phaseTimeline(project.startDate, project.format, project.shootDays);
  const start = spans[0].start;
  const total = daysBetween(start, spans[4].end) + 1;
  const today = daysBetween(start, toISO(new Date()));
  return (
    <Card className="p-5">
      <h2 className="font-semibold mb-4">{t('home.timeline')}</h2>
      <div className="relative space-y-2.5">
        {spans.map((s, i) => {
          const ph = PIPELINE[i];
          const left = (daysBetween(start, s.start) / total) * 100;
          const width = ((daysBetween(s.start, s.end) + 1) / total) * 100;
          return (
            <div key={s.phaseId} className="grid grid-cols-[110px_1fr] md:grid-cols-[150px_1fr] items-center gap-3">
              <div className="text-xs text-muted truncate">{p(ph.title)}</div>
              <div className="relative h-7 rounded-lg bg-white/[0.03]">
                <motion.div
                  className="absolute inset-y-0 rounded-lg flex items-center px-2 text-[10px] font-medium text-ink overflow-hidden whitespace-nowrap"
                  style={{ insetInlineStart: `${left}%`, background: `linear-gradient(90deg, ${ph.color}, ${ph.color}bb)` }}
                  initial={{ width: 0 }} animate={{ width: `${width}%` }} transition={{ delay: i * 0.08, duration: 0.6 }}
                  title={`${formatDate(s.start, lang)} → ${formatDate(s.end, lang)}`}
                >
                  {s.weeks}w · {formatDate(s.start, lang, { month: 'short', day: 'numeric' })}
                </motion.div>
              </div>
            </div>
          );
        })}
        {today >= 0 && today <= total && (
          <div className="absolute top-0 bottom-0 w-px bg-ember shadow-[0_0_8px_#ef6461] pointer-events-none" style={{ insetInlineStart: `calc(122px + (100% - 122px) * ${today / total})` }} aria-label="today" />
        )}
      </div>
    </Card>
  );
}

function Tasks() {
  const { t } = useT();
  const project = useActiveProject()!;
  const { addItem, updateItem, removeItem } = useProjects();
  const [title, setTitle] = useState('');
  const sorted = [...project.tasks].sort((a, b) => Number(a.done) - Number(b.done) || (a.due ?? '9').localeCompare(b.due ?? '9'));
  return (
    <Card className="p-5">
      <h2 className="font-semibold mb-3">{t('home.tasks')}</h2>
      <form
        className="flex gap-2 mb-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (!title.trim()) return;
          addItem('tasks', { id: uid('t'), title: title.trim(), phaseId: 'general', done: false });
          setTitle('');
        }}
      >
        <input className="field" aria-label={t('home.addTask')} placeholder={t('home.addTask')} value={title} onChange={(e) => setTitle(e.target.value)} dir="auto" />
        <Button type="submit" variant="subtle">{t('common.add')}</Button>
      </form>
      <ul className="space-y-1 max-h-72 overflow-y-auto">
        {sorted.map((task) => (
          <li key={task.id} className="group flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/[0.04]">
            <button aria-label={task.title} onClick={() => updateItem('tasks', task.id, { done: !task.done })} className={`grid place-items-center size-5 rounded-md border transition ${task.done ? 'bg-mint border-mint text-ink' : 'border-white/25'}`}>
              {task.done && <Check size={12} />}
            </button>
            <span className={`flex-1 text-sm ${task.done ? 'line-through text-muted' : ''}`} dir="auto">{task.title}</span>
            <DateField ariaLabel={t('f.date')} size="sm" className="w-40" value={task.due ?? ''} onChange={(v) => updateItem('tasks', task.id, { due: v })} />
            <button aria-label={t('common.delete')} onClick={() => removeItem('tasks', task.id)} className="opacity-0 group-hover:opacity-100 text-muted hover:text-ember"><Trash2 size={14} /></button>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Dashboard() {
  const { t, p, lang, num } = useT();
  const project = useActiveProject();
  if (!project) return <Hero />;

  const s = summarize(project.budget);
  const bd = parseScreenplay(project.script);
  const progress = overallProgress(PIPELINE, project.checks);
  const next = nextStep(PIPELINE, project.checks);
  const region = REGIONS[project.regionId];
  const castCount = project.auditions.filter((a) => a.stage === 'cast').length;

  return (
    <div className="space-y-6">
      <header className="animate-fade-up">
        <div className="flex flex-wrap gap-2 mb-3">
          <Badge color="#f5b942">{t(`format.${project.format}`)}</Badge>
          <Badge color="#5fa8d3">{region.flag} {lang === 'fa' ? region.nameFa : region.name}</Badge>
          {project.genre && <Badge>{project.genre}</Badge>}
        </div>
        <h1 className="font-display text-4xl md:text-5xl font-semibold tracking-tight" dir="auto">{project.title}</h1>
        {project.logline && <p className="mt-2 text-muted max-w-3xl" dir="auto">{project.logline}</p>}
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <Card className="p-4 flex items-center gap-4 col-span-2 lg:col-span-1">
          <ProgressRing value={progress} size={72} />
          <div className="text-sm text-muted">{t('home.progress')}</div>
        </Card>
        <Stat label={t('home.budget')} value={<span title={formatMoney(s.grandTotal, project.budget.currency, lang)}>{formatMoneyShort(s.grandTotal, project.budget.currency, lang)}</span>} sub={`${t('budget.spent')}: ${formatMoneyShort(s.actualTotal, project.budget.currency, lang)}`} icon={<Wallet size={14} />} />
        <Stat label={t('home.shootDays')} value={num(project.schedule.length || project.shootDays)} icon={<CalendarDays size={14} />} color="#e0457b" />
        <Stat label={t('home.scenes')} value={num(bd.scenes.length)} sub={bd.pages ? `${num(bd.pages)} ${t('script.pages')}` : undefined} icon={<FileText size={14} />} color="#5fa8d3" />
        <Stat label={t('home.cast')} value={`${num(castCount)} / ${num(project.roles.length)}`} icon={<Users size={14} />} color="#9b8afb" />
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <Card className="p-6 lg:col-span-2 overflow-hidden" glow={next ? next.phase.color : '#4fd1a5'}>
          <div className="absolute -end-16 -top-16 size-56 rounded-full blur-3xl opacity-20" style={{ background: next?.phase.color ?? '#4fd1a5' }} />
          <div className="text-xs uppercase tracking-[0.2em] text-gold/80">{t('home.nextStep')}</div>
          {next ? (
            <>
              <div className="mt-2 text-sm" style={{ color: next.phase.color }}>{p(next.phase.title)}</div>
              <h2 className="font-display text-3xl font-semibold mt-1">{p(next.step.title)}</h2>
              <p className="mt-2 text-muted max-w-xl">{p(next.step.summary)}</p>
              <div className="mt-5 flex flex-wrap gap-2">
                <Link to={`/pipeline/${next.step.id}`}><Button variant="primary">{t('common.open')} <ArrowRight size={16} className="rtl:rotate-180" /></Button></Link>
                {next.step.link && <Link to={next.step.link.to}><Button>{p(next.step.link.label)}</Button></Link>}
              </div>
            </>
          ) : (
            <h2 className="font-display text-3xl font-semibold mt-2">{t('home.allDone')}</h2>
          )}
        </Card>
        <Card className="p-5">
          <div className="space-y-3">
            {PIPELINE.map((ph) => (
              <Link key={ph.id} to={`/pipeline#${ph.id}`} className="flex items-center gap-3 group">
                <ProgressRing value={phaseProgress(ph, project.checks)} size={40} stroke={4} color={ph.color} />
                <span className="text-sm group-hover:text-fg text-fg/80">{p(ph.title)}</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2"><Timeline /></div>
        <Tasks />
      </div>

      <section>
        <h2 className="font-semibold mb-3">{t('home.studio')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {NAV_ITEMS.filter((n) => ['/decoupage', '/storyboard', '/moodboard', '/locations', '/gear', '/edit', '/desks', '/calculators', '/casting', '/schedule', '/budget', '/script'].includes(n.to)).map((n) => (
            <Link key={n.to} to={n.to}>
              <Card className="p-4 h-full flex flex-col items-center text-center gap-2 hover:bg-white/[0.06] hover:-translate-y-0.5 transition">
                <span className="grid place-items-center size-10 rounded-xl bg-gold/10 text-gold">{n.icon}</span>
                <span className="text-sm">{t(n.key)}</span>
              </Card>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
