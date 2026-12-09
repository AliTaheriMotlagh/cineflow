export interface StepLike {
  id: string;
  checklist: unknown[];
}
export interface PhaseLike {
  id: string;
  steps: StepLike[];
}

/** Checks are stored as "stepId:index" keys so the shape survives content updates. */
export type Checks = Record<string, boolean>;
export const checkKey = (stepId: string, i: number) => `${stepId}:${i}`;

export function stepProgress(step: StepLike, checks: Checks): number {
  if (!step.checklist.length) return 0;
  const done = step.checklist.filter((_, i) => checks[checkKey(step.id, i)]).length;
  return done / step.checklist.length;
}

export function phaseProgress(phase: PhaseLike, checks: Checks): number {
  const total = phase.steps.reduce((a, s) => a + s.checklist.length, 0);
  if (!total) return 0;
  const done = phase.steps.reduce((a, s) => a + s.checklist.filter((_, i) => checks[checkKey(s.id, i)]).length, 0);
  return done / total;
}

export function overallProgress(phases: PhaseLike[], checks: Checks): number {
  const total = phases.reduce((a, p) => a + p.steps.reduce((b, s) => b + s.checklist.length, 0), 0);
  if (!total) return 0;
  const done = phases.reduce((a, p) => a + p.steps.reduce((b, s) => b + s.checklist.filter((_, i) => checks[checkKey(s.id, i)]).length, 0), 0);
  return done / total;
}

/** First step (in pipeline order) that is not fully complete — the "what do I do next?" answer. */
export function nextStep<P extends PhaseLike>(phases: P[], checks: Checks): { phase: P; step: P['steps'][number] } | null {
  for (const phase of phases) for (const step of phase.steps) if (stepProgress(step, checks) < 1) return { phase, step };
  return null;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  answer: number;
  explain?: string;
}

export function scoreQuiz(questions: QuizQuestion[], answers: (number | undefined)[], passPct = 70) {
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  const pct = questions.length ? Math.round((correct / questions.length) * 100) : 0;
  return { correct, total: questions.length, pct, passed: pct >= passPct };
}
