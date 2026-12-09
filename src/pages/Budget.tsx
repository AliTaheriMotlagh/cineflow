import { useState } from 'react';
import { Download, Plus, Sparkles, Trash2, Wand2 } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useSettings } from '@/store/settings';
import { useUI } from '@/store/ui';
import type { Project } from '@/store/types';
import { budgetToCSV, convertBudget, estimateBudget, lineTotal, SECTIONS, summarize, type CrewSize, type FilmFormat, type Unit } from '@/domain/budget';
import { CURRENCIES, formatCompact, formatMoney, formatMoneyShort, type CurrencyCode } from '@/domain/currency';
import { REGION_LIST, REGIONS, type RegionId } from '@/domain/regions';
import { Button, Card, Field, Modal, PageHeader, Stat, download } from '@/components/ui';
import { BudgetBars, Donut } from '@/components/charts';
import { RequireProject } from '@/components/RequireProject';

const UNITS: Unit[] = ['day', 'week', 'flat', 'item', 'person-day'];

function EstimateModal({ project, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const { t, lang } = useT();
  const rates = useSettings((s) => s.rates);
  const setBudget = useProjects((s) => s.setBudget);
  const [f, setF] = useState({ format: project.format, shootDays: project.shootDays, crewSize: 'small' as CrewSize, regionId: project.regionId, currency: project.budget.currency });
  const preview = summarize(estimateBudget({ ...f, rates }));
  return (
    <Modal open={open} onClose={onClose} title={t('budget.estimate')}>
      <p className="text-sm text-muted mb-4">{t('budget.estimateSub')}</p>
      <div className="grid grid-cols-2 gap-4">
        <Field label={t('project.format')}>
          <select className="field" value={f.format} onChange={(e) => setF({ ...f, format: e.target.value as FilmFormat })}>
            {(['short', 'feature', 'documentary', 'music_video', 'commercial', 'series_episode'] as const).map((x) => <option key={x} value={x}>{t(`format.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('project.shootDays')}>
          <input type="number" min={1} className="field" value={f.shootDays} onChange={(e) => setF({ ...f, shootDays: Math.max(1, Number(e.target.value)) })} />
        </Field>
        <Field label={t('project.crew')}>
          <select className="field" value={f.crewSize} onChange={(e) => setF({ ...f, crewSize: e.target.value as CrewSize })}>
            {(['micro', 'small', 'medium', 'large'] as const).map((x) => <option key={x} value={x}>{t(`crew.${x}`)}</option>)}
          </select>
        </Field>
        <Field label={t('project.region')}>
          <select className="field" value={f.regionId} onChange={(e) => { const r = e.target.value as RegionId; setF({ ...f, regionId: r, currency: REGIONS[r].currency }); }}>
            {REGION_LIST.map((r) => <option key={r.id} value={r.id}>{r.flag} {lang === 'fa' ? r.nameFa : r.name}</option>)}
          </select>
        </Field>
        <Field label={t('settings.currency')} className="col-span-2">
          <select className="field" value={f.currency} onChange={(e) => setF({ ...f, currency: e.target.value as CurrencyCode })}>
            {Object.values(CURRENCIES).map((c) => <option key={c.code} value={c.code}>{c.code} — {lang === 'fa' ? c.nameFa : c.name}</option>)}
          </select>
        </Field>
      </div>
      <div className="mt-5 rounded-xl bg-gold/10 border border-gold/30 p-4 flex items-center justify-between">
        <span className="text-sm text-muted">{t('budget.grand')}</span>
        <span className="text-2xl font-semibold tabular-nums" data-testid="estimate-preview">{formatMoney(preview.grandTotal, f.currency, lang)}</span>
      </div>
      <p className="text-[11px] text-muted mt-2">{t('common.estimate')}</p>
      <div className="flex justify-end gap-2 mt-4">
        <Button variant="ghost" onClick={onClose}>{t('common.cancel')}</Button>
        <Button variant="primary" onClick={() => { setBudget(estimateBudget({ ...f, rates })); onClose(); }}><Wand2 size={16} /> {t('budget.generate')}</Button>
      </div>
    </Modal>
  );
}

function BudgetView({ project }: { project: Project }) {
  const { t, lang, num } = useT();
  const rates = useSettings((s) => s.rates);
  const { addLine, updateLine, removeLine, setBudget } = useProjects();
  const openAI = useUI((s) => s.openAI);
  const [estimate, setEstimate] = useState(false);
  const b = project.budget;
  const s = summarize(b);
  const money = (n: number) => formatMoney(n, b.currency, lang);
  const short = (n: number) => <span title={money(n)}>{formatMoneyShort(n, b.currency, lang)}</span>;
  const sectionLabel = (id: string) => {
    const sec = SECTIONS.find((x) => x.id === id)!;
    return lang === 'fa' ? sec.fa : sec.en;
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('budget.title')}
        sub={`${project.title} · ${b.currency}`}
        actions={
          <>
            <Button variant="primary" onClick={() => setEstimate(true)}><Wand2 size={16} /> {t('budget.estimate')}</Button>
            <select aria-label={t('budget.convert')} className="field w-auto" value={b.currency} onChange={(e) => setBudget(convertBudget(b, e.target.value as CurrencyCode, rates))}>
              {Object.keys(CURRENCIES).map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <Button onClick={() => download(`${project.title}-budget.csv`, budgetToCSV(b), 'text/csv')}><Download size={16} /> CSV</Button>
            <Button onClick={() => openAI('budget')}><Sparkles size={16} /> AI</Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Stat label={t('budget.grand')} value={<span data-testid="grand-total" title={money(s.grandTotal)}>{formatMoneyShort(s.grandTotal, b.currency, lang)}</span>} sub={`${t('budget.subtotal')} ${money(s.subtotal)}`} />
        <Stat label={t('budget.contingency')} value={short(s.contingency)} color="#ef6461" sub={
          <span className="flex items-center gap-1">
            <input aria-label={`${t('budget.contingency')} %`} type="number" min={0} max={50} className="field field-sm w-16" value={b.contingencyPct} onChange={(e) => setBudget({ ...b, contingencyPct: Number(e.target.value) })} />%
            · {t('budget.insurance')} <input aria-label={`${t('budget.insurance')} %`} type="number" min={0} max={20} className="field field-sm w-14" value={b.insurancePct} onChange={(e) => setBudget({ ...b, insurancePct: Number(e.target.value) })} />%
          </span>
        } />
        <Stat label={t('budget.spent')} value={short(s.actualTotal)} color="#5fa8d3" sub={s.subtotal ? `${num(Math.round((s.actualTotal / s.subtotal) * 100))}%` : undefined} />
        <Stat label={t('budget.remaining')} value={<span className={s.variance < 0 ? 'text-ember' : ''}>{short(s.variance)}</span>} color="#4fd1a5" />
      </div>

      <div className="grid lg:grid-cols-[auto_1fr] gap-4">
        <Card className="p-5 flex flex-col sm:flex-row lg:flex-col items-center gap-5">
          <h2 className="font-semibold self-start">{t('budget.bySection')}</h2>
          <Donut
            data={SECTIONS.map((x) => ({ label: lang === 'fa' ? x.fa : x.en, value: s.bySection[x.id], color: x.color }))}
            center={<div><div className="text-[11px] text-muted">{t('common.total')}</div><div className="font-semibold tabular-nums">{formatCompact(s.subtotal, lang)}</div></div>}
          />
          <ul className="space-y-1.5 text-sm w-full">
            {SECTIONS.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <span className="size-2.5 rounded-full" style={{ background: x.color }} />
                <span className="flex-1 text-muted">{lang === 'fa' ? x.fa : x.en}</span>
                <span className="tabular-nums">{s.subtotal ? Math.round((s.bySection[x.id] / s.subtotal) * 100) : 0}%</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className="p-5">
          <h2 className="font-semibold mb-4">{t('budget.topCats')} <span className="text-xs text-muted font-normal">— <span className="text-gold">■</span> plan · <span className="text-sky">□</span> {t('budget.actual')}</span></h2>
          <BudgetBars rows={s.byCategory.slice(0, 8).map((c) => ({ label: c.category, total: c.total, actual: c.actual }))} format={(n) => formatCompact(n, lang)} />
        </Card>
      </div>

      {b.lines.length === 0 && <Card className="p-8 text-center text-muted">{t('budget.empty')}</Card>}

      {SECTIONS.map((sec) => {
        const lines = b.lines.filter((l) => l.section === sec.id);
        return (
          <Card key={sec.id} className="overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 border-b border-line">
              <h3 className="font-semibold flex items-center gap-2"><span className="size-2.5 rounded-full" style={{ background: sec.color }} />{sectionLabel(sec.id)}</h3>
              <div className="flex items-center gap-3">
                <span className="tabular-nums text-sm">{money(s.bySection[sec.id])}</span>
                <Button size="sm" variant="subtle" onClick={() => addLine({ section: sec.id })} aria-label={`${t('budget.addLine')} ${sec.en}`}><Plus size={14} /></Button>
              </div>
            </div>
            {lines.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[820px]">
                  <thead className="text-xs text-muted">
                    <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                      <th>{t('budget.category')}</th><th>{t('budget.description')}</th><th>{t('budget.qty')}</th><th>{t('budget.unit')}</th><th>{t('budget.rate')}</th><th>{t('common.total')}</th><th>{t('budget.actual')}</th><th />
                    </tr>
                  </thead>
                  <tbody>
                    {lines.map((l) => (
                      <tr key={l.id} className="border-t border-line/60 hover:bg-white/[0.02] [&>td]:px-3 [&>td]:py-1.5">
                        <td><input aria-label={t('budget.category')} className="field field-sm" value={l.category} onChange={(e) => updateLine(l.id, { category: e.target.value })} dir="auto" /></td>
                        <td><input aria-label={t('budget.description')} className="field field-sm" value={l.description} onChange={(e) => updateLine(l.id, { description: e.target.value })} dir="auto" /></td>
                        <td><input aria-label={t('budget.qty')} type="number" min={0} className="field field-sm w-20" value={l.qty} onChange={(e) => updateLine(l.id, { qty: Number(e.target.value) })} /></td>
                        <td>
                          <select aria-label={t('budget.unit')} className="field field-sm w-28" value={l.unit} onChange={(e) => updateLine(l.id, { unit: e.target.value as Unit })}>
                            {UNITS.map((u) => <option key={u}>{u}</option>)}
                          </select>
                        </td>
                        <td><input aria-label={t('budget.rate')} type="number" min={0} className="field field-sm w-32" value={l.rate} onChange={(e) => updateLine(l.id, { rate: Number(e.target.value) })} /></td>
                        <td className="tabular-nums whitespace-nowrap font-medium">{money(lineTotal(l))}</td>
                        <td><input aria-label={t('budget.actual')} type="number" min={0} className="field field-sm w-32" value={l.actual ?? ''} placeholder="0" onChange={(e) => updateLine(l.id, { actual: e.target.value === '' ? undefined : Number(e.target.value) })} /></td>
                        <td><Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => removeLine(l.id)}><Trash2 size={14} /></Button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        );
      })}
      <p className="text-xs text-muted">{t('common.estimate')}</p>
      {estimate && <EstimateModal project={project} open onClose={() => setEstimate(false)} />}
    </div>
  );
}

export function BudgetPage() {
  const { t } = useT();
  return <RequireProject title={t('budget.title')}>{(p) => <BudgetView project={p} />}</RequireProject>;
}
