import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { ArrowRight, Check, CheckCircle2, Clock, ExternalLink, Flag, GraduationCap, Sparkles } from 'lucide-react';
import { useT } from '@/i18n';
import { PIPELINE, findStep } from '@/data/pipeline';
import { ROLE_BY_ID } from '@/data/roles';
import { TOOL_BY_ID } from '@/data/tools';
import { quizFor, stepText, toolDesc, pricingLabel } from '@/data/localize';
import type { Phase, Step } from '@/data/types';
import { useActiveProject, useProjects } from '@/store/projects';
import { useSettings } from '@/store/settings';
import { useUI } from '@/store/ui';
import { checkKey, phaseProgress, scoreQuiz, stepProgress } from '@/domain/progress';
import { Badge, Bar, Button, Drawer, Modal, PageHeader, ProgressRing, Tabs } from '@/components/ui';
import { Icon } from '@/components/icons';

function Quiz({ phase, onClose }: { phase: Phase; onClose: () => void }) {
  const { t, p, lang } = useT();
  const qs = quizFor(phase.id, lang);
  const [answers, setAnswers] = useState<(number | undefined)[]>([]);
  const [done, setDone] = useState(false);
  const setQuizScore = useSettings((s) => s.setQuizScore);
  const result = scoreQuiz(qs, answers);
  return (
    <Modal open onClose={onClose} title={`${t('pipeline.quiz')} — ${p(phase.title)}`}>
      <div className="space-y-5">
        {qs.map((q, i) => (
          <fieldset key={i}>
            <legend className="font-medium text-sm mb-2">{i + 1}. {q.q}</legend>
            <div className="grid gap-1.5">
              {q.options.map((o, j) => {
                const chosen = answers[i] === j;
                const state = done ? (j === q.answer ? 'right' : chosen ? 'wrong' : '') : '';
                return (
                  <label key={j} className={clsx('flex items-center gap-2 rounded-lg border px-3 py-2 text-sm cursor-pointer transition', chosen ? 'border-gold/60 bg-gold/10' : 'border-line hover:bg-white/[0.04]', state === 'right' && 'border-mint bg-mint/10', state === 'wrong' && 'border-ember bg-ember/10')}>
                    <input type="radio" name={`q${i}`} className="accent-[#f5b942]" disabled={done} checked={chosen} onChange={() => setAnswers((a) => Object.assign([...a], { [i]: j }))} />
                    {o}
                  </label>
                );
              })}
            </div>
            {done && q.explain && <p className="mt-1.5 text-xs text-muted">{q.explain}</p>}
          </fieldset>
        ))}
        {done ? (
          <div className="flex items-center justify-between rounded-xl bg-white/[0.04] p-4">
            <span className="font-semibold" role="status">{result.correct} / {result.total} · {result.pct}% {result.passed ? '🎬' : ''}</span>
            <Button onClick={() => { setAnswers([]); setDone(false); }}>↻</Button>
          </div>
        ) : (
          <Button variant="primary" className="w-full" disabled={answers.filter((a) => a !== undefined).length < qs.length} onClick={() => { setDone(true); setQuizScore(phase.id, result.pct); }}>
            <Check size={16} /> {t('common.submit')}
          </Button>
        )}
      </div>
    </Modal>
  );
}

export function StepDetail({ phase, step }: { phase: Phase; step: Step }) {
  const { t, p, lang } = useT();
  const txt = stepText(step, lang);
  const project = useActiveProject();
  const { toggleCheck, setNote } = useProjects();
  const openAI = useUI((s) => s.openAI);
  const setWizard = useUI((s) => s.setWizard);
  const [tab, setTab] = useState<'learn' | 'checklist' | 'team'>('learn');
  const prog = project ? stepProgress(step, project.checks) : 0;

  return (
    <div className="p-5 space-y-5">
      <div>
        <div className="flex items-center gap-2 text-xs" style={{ color: phase.color }}>{p(phase.title)} <Badge color={phase.color}><Clock size={10} /> {txt.duration}</Badge></div>
        <h2 className="font-display text-3xl font-semibold mt-2">{p(step.title)}</h2>
        <p className="mt-2 text-muted">{p(step.summary)}</p>
        {project && <Bar value={prog} color={phase.color} className="mt-4" />}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" onClick={() => openAI('pipeline', `${step.title.en} — ${step.summary.en}`)}><Sparkles size={14} /> {t('pipeline.askAI')}</Button>
        {step.link && <Link to={step.link.to}><Button size="sm">{p(step.link.label)} <ArrowRight size={14} className="rtl:rotate-180" /></Button></Link>}
      </div>
      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'learn', label: t('pipeline.learn') },
          { id: 'checklist', label: `${t('pipeline.checklist')} ${project ? `${Math.round(prog * 100)}%` : ''}` },
          { id: 'team', label: `${t('pipeline.roles')} & ${t('nav.tools')}` },
        ]}
      />
      {tab === 'learn' && (
        <div className="space-y-5 animate-fade-up">
          <section>
            <h3 className="text-xs uppercase tracking-widest text-muted mb-1.5">{t('pipeline.why')}</h3>
            <p className="text-sm leading-relaxed">{txt.why}</p>
          </section>
          <section>
            <h3 className="text-xs uppercase tracking-widest text-muted mb-2">{t('pipeline.how')}</h3>
            <ol className="space-y-2">
              {txt.how.map((h, i) => (
                <li key={i} className="flex gap-3 text-sm">
                  <span className="grid place-items-center shrink-0 size-6 rounded-full text-[11px] font-semibold text-ink" style={{ background: phase.color }}>{i + 1}</span>
                  <span className="pt-0.5 leading-relaxed">{h}</span>
                </li>
              ))}
            </ol>
          </section>
          <section className="rounded-xl bg-white/[0.03] border border-line p-4">
            <h3 className="text-xs uppercase tracking-widest text-gold mb-2">{t('pipeline.tips')}</h3>
            <ul className="space-y-1.5 text-sm">{txt.tips.map((tip, i) => <li key={i}>💡 {tip}</li>)}</ul>
          </section>
          {txt.iran && (
            <section className="rounded-xl border border-mint/30 bg-mint/5 p-4">
              <h3 className="text-xs uppercase tracking-widest text-mint mb-1.5">🇮🇷 {t('pipeline.iran')}</h3>
              <p className="text-sm leading-relaxed">{txt.iran}</p>
            </section>
          )}
          <section className="flex flex-wrap gap-2 items-center">
            <span className="text-xs text-muted">{t('pipeline.deliverables')}:</span>
            {txt.deliverables.map((d) => <Badge key={d} color="#5fa8d3"><Flag size={10} /> {d}</Badge>)}
          </section>
        </div>
      )}
      {tab === 'checklist' && (
        <div className="space-y-2 animate-fade-up">
          {!project && (
            <div className="rounded-xl border border-gold/30 bg-gold/5 p-4 text-sm">
              {t('project.none')} — <button className="text-gold underline" onClick={() => setWizard(true)}>{t('project.create')}</button>
            </div>
          )}
          {step.checklist.map((c, i) => {
            const checked = !!project?.checks[checkKey(step.id, i)];
            return (
              <label key={i} className={clsx('flex items-center gap-3 rounded-xl border px-4 py-3 cursor-pointer transition', checked ? 'border-mint/40 bg-mint/5' : 'border-line hover:bg-white/[0.04]', !project && 'opacity-50 pointer-events-none')}>
                <input type="checkbox" className="sr-only" checked={checked} disabled={!project} onChange={() => toggleCheck(step.id, i)} />
                <span className={clsx('grid place-items-center size-5 rounded-md border transition', checked ? 'bg-mint border-mint text-ink' : 'border-white/25')}>{checked && <Check size={13} />}</span>
                <span className={clsx('text-sm', checked && 'line-through text-muted')}>{p(c)}</span>
              </label>
            );
          })}
          {project && (
            <label className="block pt-3">
              <span className="text-xs text-muted">{t('pipeline.notes')}</span>
              <textarea className="field mt-1.5" rows={4} dir="auto" value={project.notes[step.id] ?? ''} onChange={(e) => setNote(step.id, e.target.value)} />
            </label>
          )}
        </div>
      )}
      {tab === 'team' && (
        <div className="space-y-5 animate-fade-up">
          <section>
            <h3 className="text-xs uppercase tracking-widest text-muted mb-2">{t('pipeline.roles')}</h3>
            <div className="grid sm:grid-cols-2 gap-2">
              {step.roles.map((id) => {
                const r = ROLE_BY_ID.get(id)!;
                return (
                  <Link key={id} to={`/academy/${id}`} className="flex items-center gap-3 rounded-xl border border-line p-3 hover:bg-white/[0.04]">
                    <span className="grid place-items-center size-9 rounded-lg bg-gold/10 text-gold"><Icon name={r.icon} size={16} /></span>
                    <span className="text-sm">{p(r.title)}</span>
                    <GraduationCap size={14} className="ms-auto text-muted" />
                  </Link>
                );
              })}
            </div>
          </section>
          <section>
            <h3 className="text-xs uppercase tracking-widest text-muted mb-2">{t('pipeline.tools')}</h3>
            <div className="space-y-2">
              {step.tools.map((id) => {
                const tool = TOOL_BY_ID.get(id)!;
                return (
                  <a key={id} href={tool.url} target="_blank" rel="noreferrer noopener" className="flex items-start gap-3 rounded-xl border border-line p-3 hover:bg-white/[0.04]">
                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                        {tool.name}
                        <Badge color={tool.pricing === 'paid' ? '#9a9aab' : '#4fd1a5'}>{pricingLabel(tool.pricing, lang)}</Badge>
                        {tool.iranFriendly && <Badge color="#4fd1a5">🇮🇷 {t('tools.iranFriendly')}</Badge>}
                      </div>
                      <div className="text-xs text-muted mt-0.5">{toolDesc(tool, lang)}</div>
                    </div>
                    <ExternalLink size={14} className="text-muted mt-1" />
                  </a>
                );
              })}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

export function Pipeline() {
  const { t, p, lang } = useT();
  const { stepId } = useParams();
  const nav = useNavigate();
  const loc = useLocation();
  const project = useActiveProject();
  const quizScores = useSettings((s) => s.quizScores);
  const [quiz, setQuiz] = useState<Phase | null>(null);
  const found = stepId ? findStep(stepId) : null;

  useEffect(() => {
    if (loc.hash) document.getElementById(loc.hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  }, [loc.hash]);

  return (
    <div>
      <PageHeader eyebrow={`${p(PIPELINE[0].title)} → ${p(PIPELINE[4].title)}`} title={t('pipeline.title')} sub={t('pipeline.sub')} />
      <div className="space-y-10">
        {PIPELINE.map((ph, pi) => {
          const prog = project ? phaseProgress(ph, project.checks) : 0;
          return (
            <section key={ph.id} id={ph.id} className="scroll-mt-24">
              <div className="flex flex-wrap items-center gap-4 mb-4">
                <ProgressRing value={prog} size={52} stroke={5} color={ph.color} label={<span style={{ color: ph.color }}>0{pi + 1}</span>} />
                <div className="flex-1 min-w-0">
                  <h2 className="font-display text-2xl font-semibold">{p(ph.title)}</h2>
                  <p className="text-sm text-muted">{p(ph.tagline)}{project && ` · ${Math.round(prog * 100)}%`}</p>
                </div>
                <Button size="sm" onClick={() => setQuiz(ph)}>
                  <GraduationCap size={14} /> {t('pipeline.quiz')} {quizScores[ph.id] !== undefined && <Badge color="#4fd1a5">{quizScores[ph.id]}%</Badge>}
                </Button>
              </div>
              <div className="relative grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
                {ph.steps.map((s, i) => {
                  const sp = project ? stepProgress(s, project.checks) : 0;
                  return (
                    <motion.button
                      key={s.id}
                      initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.04 }}
                      onClick={() => nav(`/pipeline/${s.id}`)}
                      className="text-start glass rounded-2xl p-4 hover:-translate-y-0.5 hover:bg-white/[0.06] transition group relative overflow-hidden"
                      aria-label={p(s.title)}
                    >
                      <div className="absolute inset-y-0 start-0 w-1 rounded-full" style={{ background: sp === 1 ? '#4fd1a5' : ph.color, opacity: sp ? 1 : 0.35 }} />
                      <div className="flex items-start gap-3">
                        <span className="grid place-items-center shrink-0 size-8 rounded-lg text-xs font-semibold tabular-nums" style={{ background: `${ph.color}1a`, color: ph.color }}>
                          {sp === 1 ? <CheckCircle2 size={16} className="text-mint" /> : `${pi + 1}.${i + 1}`}
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="font-semibold">{p(s.title)}</div>
                          <div className="text-xs text-muted mt-1 line-clamp-2">{p(s.summary)}</div>
                          <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
                            <Clock size={11} /> {stepText(s, lang).duration}
                            {s.iran && <span title="Iran notes">🇮🇷</span>}
                            {project && <Bar value={sp} color={ph.color} className="flex-1 ms-2" />}
                          </div>
                        </div>
                      </div>
                    </motion.button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
      <Drawer open={!!found} onClose={() => nav('/pipeline')} title={found ? p(found.phase.title) : ''} width="max-w-2xl">
        {found && <StepDetail phase={found.phase} step={found.step} />}
      </Drawer>
      {quiz && <Quiz phase={quiz} onClose={() => setQuiz(null)} />}
    </div>
  );
}
