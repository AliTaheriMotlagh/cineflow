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
import { MoneyField, NumberField } from '@/components/form';

const UNIT_FA: Record<Unit, string> = { day: 'روز', week: 'هفته', flat: 'مقطوع', item: 'عدد', 'person-day': 'نفر-روز' };

const UNITS: Unit[] = ['day', 'week', 'flat', 'item', 'person-day'];

function EstimateModal({ project, open, onClose }: { project: Project; open: boolean; onClose: () => void }) {
  const { t, lang } = useT();
  const rates = useSettings((s) => s.rates);
  const setBudget = useProjects((s) => s.setBudget);
  const [f, setF] = useState({ format: project.format, shootDays: project.shootDays, crewSize: 'small' as CrewSize, regionId: project.regionId, currency: project.budget.currency });
  const preview = summarize(estimateBudget({ ...f, rates, lang }));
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
          <NumberField ariaLabel={t('project.shootDays')} value={f.shootDays} min={1} max={300} stepper onChange={(v) => setF({ ...f, shootDays: Math.max(1, v ?? 1) })} />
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
        <Button variant="primary" onClick={() => { setBudget(estimateBudget({ ...f, rates, lang })); onClose(); }}><Wand2 size={16} /> {t('budget.generate')}</Button>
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
            <NumberField size="sm" className="w-16" ariaLabel={`${t('budget.contingency')} %`} min={0} max={50} value={b.contingencyPct} onChange={(v) => setBudget({ ...b, contingencyPct: v ?? 0 })} />٪
            · {t('budget.insurance')} <NumberField size="sm" className="w-14" ariaLabel={`${t('budget.insurance')} %`} min={0} max={20} value={b.insurancePct} onChange={(v) => setBudget({ ...b, insurancePct: v ?? 0 })} />٪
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
                <Button size="sm" variant="subtle" onClick={() => addLine({ section: sec.id, ...(lang === 'fa' ? { category: 'متفرقه', description: 'ردیف جدید' } : {}) })} aria-label={`${t('budget.addLine')} ${sec.en}`}><Plus size={14} /></Button>
              </div>
            </div>
            {lines.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm min-w-[980px]">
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
                        <td><NumberField size="sm" className="w-20" ariaLabel={t('budget.qty')} min={0} value={l.qty} onChange={(v) => updateLine(l.id, { qty: v ?? 0 })} /></td>
                        <td>
                          <select aria-label={t('budget.unit')} className="field field-sm w-28" value={l.unit} onChange={(e) => updateLine(l.id, { unit: e.target.value as Unit })}>
                            {UNITS.map((u) => <option key={u} value={u}>{lang === 'fa' ? UNIT_FA[u] : u}</option>)}
                          </select>
                        </td>
                        <td><MoneyField size="sm" className="w-44" showWords={false} currency={b.currency} ariaLabel={t('budget.rate')} value={l.rate} onChange={(v) => updateLine(l.id, { rate: v ?? 0 })} /></td>
                        <td className="tabular-nums whitespace-nowrap font-medium">{money(lineTotal(l))}</td>
                        <td><MoneyField size="sm" className="w-44" showWords={false} currency={b.currency} ariaLabel={t('budget.actual')} allowEmpty placeholder="0" value={l.actual} onChange={(v) => updateLine(l.id, { actual: v })} /></td>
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
