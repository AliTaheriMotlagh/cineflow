import { useMemo, useState } from 'react';
import { ChevronRight, Copy, Plus, Sparkles, Trash2, UserPlus } from 'lucide-react';
import clsx from 'clsx';
import { useT, type Key } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import { toast } from '@/store/toast';
import type { Project } from '@/store/types';
import { castingCall, rankTalent, STAGES, type CastingRole, type Gender, type Talent } from '@/domain/casting';
import { parseScreenplay } from '@/domain/screenplay';
import { REGIONS } from '@/domain/regions';
import { uid } from '@/domain/id';
import { RESOURCES } from '@/data/resources';
import { resourceText } from '@/data/localize';
import { Badge, Button, Card, Modal, PageHeader, Tabs } from '@/components/ui';
import { ChipsInput, NumberField, Segmented, TextArea, TextField } from '@/components/form';
import { RequireProject } from '@/components/RequireProject';

const GENDERS: Gender[] = ['any', 'female', 'male'];
const gKey = (g: Gender): Key => (g === 'any' ? 'f.any' : g === 'female' ? 'f.female' : 'f.male');

function Board({ project }: { project: Project }) {
  const { lang, num } = useT();
  const { advanceAudition, removeItem, updateItem } = useProjects();
  const name = (id: string) => project.talents.find((t) => t.id === id)?.name ?? '?';
  const role = (id: string) => project.roles.find((r) => r.id === id)?.name ?? '?';
  return (
    <div className="grid grid-flow-col auto-cols-[minmax(220px,1fr)] gap-3 overflow-x-auto pb-2">
      {STAGES.map((st) => {
        const items = project.auditions.filter((a) => a.stage === st.id);
        return (
          <div key={st.id} className="rounded-2xl bg-white/[0.02] border border-line p-3 min-h-[300px]" data-testid={`stage-${st.id}`}>
            <div className="flex items-center justify-between mb-3 text-sm font-semibold">
              {lang === 'fa' ? st.fa : st.en}
              <Badge color={st.id === 'cast' ? '#4fd1a5' : st.id === 'passed' ? '#ef6461' : '#f5b942'}>{num(items.length)}</Badge>
            </div>
            <div className="space-y-2">
              {items.map((a) => (
                <Card key={a.id} className="p-3">
                  <div className="font-medium text-sm" dir="auto">{name(a.talentId)}</div>
                  <div className="text-xs text-muted" dir="auto">← {role(a.roleId)}</div>
                  <div className="flex items-center gap-1 mt-2">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} aria-label={`rate ${n}`} onClick={() => updateItem('auditions', a.id, { rating: n })} className={clsx('text-xs', (a.rating ?? 0) >= n ? 'text-gold' : 'text-white/20')}>★</button>
                    ))}
                    <span className="flex-1" />
                    {st.id !== 'cast' && st.id !== 'passed' && (
                      <>
                        <button aria-label="pass" className="text-[11px] text-muted hover:text-ember px-1" onClick={() => advanceAudition(a.id, 'passed')}>✕</button>
                        <button aria-label={`advance ${name(a.talentId)}`} className="grid place-items-center size-6 rounded-md bg-gold/15 text-gold hover:bg-gold/25" onClick={() => advanceAudition(a.id)}><ChevronRight size={14} className="rtl:rotate-180" /></button>
                      </>
                    )}
                    {(st.id === 'cast' || st.id === 'passed') && <button aria-label="remove" className="text-muted hover:text-ember" onClick={() => removeItem('auditions', a.id)}><Trash2 size={12} /></button>}
                  </div>
                </Card>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Roles({ project }: { project: Project }) {
  const { t, lang, num } = useT();
  const { addItem, removeItem } = useProjects();
  const openAI = useUI((s) => s.openAI);
  const [callFor, setCallFor] = useState<CastingRole | null>(null);
  const empty = { name: '', description: '', gender: 'any' as Gender, ageMin: 20, ageMax: 40, skills: [] as string[], languages: [] as string[] };
  const [form, setForm] = useState(empty);
  const [err, setErr] = useState('');
  const chars = useMemo(() => parseScreenplay(project.script).characters, [project.script]);
  const missing = chars.filter((c) => !project.roles.some((r) => r.name === c.name));
  const region = REGIONS[project.regionId];
  const callText = (r: CastingRole) => castingCall(r, { title: project.title, format: project.format, city: lang === 'fa' ? region.nameFa : region.name });

  return (
    <div className="grid lg:grid-cols-[360px_1fr] gap-4">
      <Card className="p-4 space-y-3 h-fit">
        <h3 className="font-semibold">{t('casting.addRole')}</h3>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return setErr(lang === 'fa' ? 'نام نقش لازم است' : 'Role name is required');
            if (form.ageMin > form.ageMax) return setErr(lang === 'fa' ? 'حداقل سن بیشتر از حداکثر است' : 'Min age is above max age');
            addItem('roles', { id: uid('r'), ...form, name: form.name.trim() });
            setForm(empty);
            setErr('');
            toast(t('common.saved'));
          }}
        >
          <TextField label={t('f.name')} value={form.name} onChange={(v) => setForm({ ...form, name: v })} error={err} />
          <TextArea label={t('f.description')} rows={2} value={form.description} onChange={(v) => setForm({ ...form, description: v })} />
          <div>
            <div className="text-xs font-medium text-muted mb-1.5">{t('f.gender')}</div>
            <Segmented size="sm" ariaLabel={t('f.gender')} value={form.gender} onChange={(v) => setForm({ ...form, gender: v })} options={GENDERS.map((g) => ({ value: g, label: t(gKey(g)) }))} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={t('f.ageMin')} min={0} max={100} value={form.ageMin} onChange={(v) => setForm({ ...form, ageMin: v ?? 0 })} />
            <NumberField label={t('f.ageMax')} min={0} max={100} value={form.ageMax} onChange={(v) => setForm({ ...form, ageMax: v ?? 0 })} />
          </div>
          <ChipsInput label={t('f.skills')} placeholder={t('f.tagsHint')} value={form.skills} onChange={(v) => setForm({ ...form, skills: v })} />
          <ChipsInput label={t('f.languages')} placeholder={t('f.tagsHint')} value={form.languages} onChange={(v) => setForm({ ...form, languages: v })} />
          <Button type="submit" variant="primary" className="w-full"><Plus size={16} /> {t('casting.addRole')}</Button>
        </form>
        {missing.length > 0 && (
          <Button className="w-full" onClick={() => missing.forEach((c) => addItem('roles', { id: uid('r'), name: c.name, description: `${num(c.scenes.length)} ${t('script.scenes')} · ${num(c.dialogueLines)} ${t('script.lines')}`, gender: 'any', ageMin: 18, ageMax: 60, skills: [], languages: [] }))}>
            {t('casting.importChars')} ({num(missing.length)})
          </Button>
        )}
      </Card>
      <div className="space-y-3">
        {project.roles.map((r) => {
          const ranked = rankTalent(r, project.talents).slice(0, 3);
          return (
            <Card key={r.id} className="p-4">
              <div className="flex flex-wrap items-start gap-2">
                <div className="flex-1 min-w-0">
                  <div className="font-display text-lg font-semibold" dir="auto">{r.name}</div>
                  <div className="text-xs text-muted">{t(gKey(r.gender))} · {num(r.ageMin)}–{num(r.ageMax)} {r.skills.length > 0 && `· ${r.skills.join('، ')}`}</div>
                  {r.description && <p className="text-sm mt-1" dir="auto">{r.description}</p>}
                </div>
                <Button size="sm" onClick={() => setCallFor(r)}><Copy size={14} /> {t('casting.call')}</Button>
                <Button size="sm" onClick={() => openAI('casting', r.name)} aria-label="AI"><Sparkles size={14} /></Button>
                <Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => removeItem('roles', r.id)}><Trash2 size={14} /></Button>
              </div>
              {ranked.length > 0 && (
                <div className="mt-3 border-t border-line pt-3">
                  <div className="text-xs text-muted mb-2">{t('casting.matches')}</div>
                  <div className="flex flex-wrap gap-2">
                    {ranked.map(({ talent, score }) => {
                      const exists = project.auditions.some((a) => a.roleId === r.id && a.talentId === talent.id);
                      return (
                        <button key={talent.id} disabled={exists} onClick={() => addItem('auditions', { id: uid('a'), roleId: r.id, talentId: talent.id, stage: 'applied' })} className="flex items-center gap-2 rounded-full border border-line ps-1 pe-3 py-1 text-xs hover:border-gold/50 disabled:opacity-50" title={t('casting.audition')}>
                          <span className="grid place-items-center size-6 rounded-full text-[10px] font-bold text-ink" style={{ background: score >= 80 ? '#4fd1a5' : score >= 50 ? '#f5b942' : '#ef6461' }}>{num(score)}</span>
                          <span dir="auto">{talent.name}</span>
                          {!exists && <UserPlus size={12} />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </Card>
          );
        })}
      </div>
      {callFor && (
        <Modal open onClose={() => setCallFor(null)} title={t('casting.call')}>
          <pre className="whitespace-pre-wrap text-sm bg-white/[0.04] rounded-xl p-4 font-sans" dir="auto">{callText(callFor)}</pre>
          <Button className="mt-3" variant="primary" onClick={() => { navigator.clipboard?.writeText(callText(callFor)); toast(t('common.copied')); }}>
            <Copy size={14} /> {t('common.copy')}
          </Button>
        </Modal>
      )}
    </div>
  );
}

function TalentPool({ project }: { project: Project }) {
  const { t, num } = useT();
  const { addItem, removeItem } = useProjects();
  const empty = { name: '', gender: 'female' as Gender, ageMin: 20, ageMax: 30, skills: [] as string[], languages: [] as string[], city: '', contact: '', reel: '' };
  const [f, setF] = useState(empty);
  const [err, setErr] = useState('');
  return (
    <div className="grid lg:grid-cols-[360px_1fr] gap-4">
      <Card className="p-4 h-fit">
        <h3 className="font-semibold mb-3">{t('casting.addTalent')}</h3>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!f.name.trim()) return setErr(t('f.name'));
            if (f.reel && !/^https?:\/\//.test(f.reel)) return setErr('https://…');
            const talent: Talent = { id: uid('t'), ...f, name: f.name.trim() };
            addItem('talents', talent);
            setF(empty);
            setErr('');
            toast(t('common.saved'));
          }}
        >
          <TextField label={t('f.name')} aria-label="talent name" value={f.name} onChange={(v) => setF({ ...f, name: v })} error={err} />
          <Segmented size="sm" ariaLabel={t('f.gender')} value={f.gender} onChange={(v) => setF({ ...f, gender: v })} options={GENDERS.map((g) => ({ value: g, label: t(gKey(g)) }))} />
          <div className="grid grid-cols-2 gap-2">
            <NumberField label={t('f.ageMin')} min={0} max={100} value={f.ageMin} onChange={(v) => setF({ ...f, ageMin: v ?? 0 })} />
            <NumberField label={t('f.ageMax')} min={0} max={100} value={f.ageMax} onChange={(v) => setF({ ...f, ageMax: v ?? 0 })} />
          </div>
          <ChipsInput label={t('f.skills')} placeholder={t('f.tagsHint')} value={f.skills} onChange={(v) => setF({ ...f, skills: v })} />
          <ChipsInput label={t('f.languages')} placeholder={t('f.tagsHint')} value={f.languages} onChange={(v) => setF({ ...f, languages: v })} />
          <div className="grid grid-cols-2 gap-2">
            <TextField label={t('f.city')} value={f.city} onChange={(v) => setF({ ...f, city: v })} />
            <TextField label={t('f.contact')} value={f.contact} onChange={(v) => setF({ ...f, contact: v })} />
          </div>
          <TextField label={t('f.reel')} type="url" dir="ltr" value={f.reel} onChange={(v) => setF({ ...f, reel: v })} placeholder="https://" />
          <Button type="submit" variant="primary" className="w-full"><Plus size={16} /> {t('casting.addTalent')}</Button>
        </form>
      </Card>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3 h-fit">
        {project.talents.map((x) => (
          <Card key={x.id} className="p-4">
            <div className="flex items-start gap-3">
              <div className="grid place-items-center size-11 rounded-full bg-gradient-to-br from-violet to-rose font-bold text-ink">{x.name.slice(0, 1)}</div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold" dir="auto">{x.name}</div>
                <div className="text-xs text-muted">{t(gKey(x.gender))} · {num(x.ageMin)}–{num(x.ageMax)} · {x.city}</div>
              </div>
              <button aria-label={t('common.delete')} onClick={() => removeItem('talents', x.id)} className="text-muted hover:text-ember"><Trash2 size={14} /></button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">{[...x.skills, ...x.languages].map((s) => <Badge key={s}>{s}</Badge>)}</div>
            {x.contact && <div className="text-xs text-muted mt-2" dir="ltr">{x.contact}</div>}
            {x.reel && /^https?:\/\//.test(x.reel) && <a className="text-xs text-gold underline" href={x.reel} target="_blank" rel="noreferrer noopener">{t('f.reel')} ↗</a>}
          </Card>
        ))}
      </div>
    </div>
  );
}

function Crew({ project }: { project: Project }) {
  const { t } = useT();
  const { addItem, updateItem, removeItem } = useProjects();
  const cols = [['role', 'f.role'], ['name', 'f.name'], ['phone', 'f.phone'], ['email', 'f.email']] as const;
  return (
    <Card className="overflow-x-auto">
      <div className="flex justify-between items-center p-4">
        <h3 className="font-semibold">{t('casting.crew')}</h3>
        <Button variant="primary" size="sm" onClick={() => addItem('crew', { id: uid('c'), name: '', role: '', phone: '', email: '' })}><Plus size={14} /> {t('casting.addCrew')}</Button>
      </div>
      <table className="w-full text-sm min-w-[640px]">
        <thead className="text-xs text-muted"><tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">{cols.map(([, k]) => <th key={k}>{t(k)}</th>)}<th /></tr></thead>
        <tbody>
          {project.crew.map((c) => (
            <tr key={c.id} className="border-t border-line/60 [&>td]:px-3 [&>td]:py-1.5">
              {cols.map(([k, label]) => (
                <td key={k}>
                  <input aria-label={`crew ${k}`} title={t(label)} type={k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'} className="field field-sm" value={c[k]} onChange={(e) => updateItem('crew', c.id, { [k]: e.target.value })} dir={k === 'email' || k === 'phone' ? 'ltr' : 'auto'} />
                </td>
              ))}
              <td><Button size="sm" variant="danger" aria-label={t('common.delete')} onClick={() => removeItem('crew', c.id)}><Trash2 size={14} /></Button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

function FindTalent({ project }: { project: Project }) {
  const { t, lang } = useT();
  const iran = project.regionId === 'iran';
  // Resources from the project's own region first
  const rank = (region: string) => ((region === 'iran') === iran ? 0 : 1);
  const items = RESOURCES.filter((r) => r.kind === 'casting' || r.kind === 'community' || r.kind === 'school').sort((a, b) => rank(a.region) - rank(b.region));
  const tips: Key[] = ['casting.tip1', 'casting.tip2', 'casting.tip3', 'casting.tip4', 'casting.tip5'];
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="space-y-2">
        {items.map((r) => {
          const txt = resourceText(r, lang);
          return (
            <Card key={r.title} className="p-4">
              <div className="flex items-center gap-2">
                <span className="font-medium">{txt.title}</span>
                {r.region === 'iran' && <Badge color="#4fd1a5">🇮🇷</Badge>}
                {r.url && <a href={r.url} className="ms-auto text-xs text-gold" target="_blank" rel="noreferrer noopener">↗</a>}
              </div>
              <p className="text-sm text-muted mt-1">{txt.desc}</p>
            </Card>
          );
        })}
      </div>
      <Card className="p-5 h-fit">
        <h3 className="font-semibold mb-3">{t('casting.tips')}</h3>
        <ul className="space-y-2 text-sm">{tips.map((k) => <li key={k}>🎭 {t(k)}</li>)}</ul>
      </Card>
    </div>
  );
}

export function CastingPage() {
  const { t } = useT();
  const [tab, setTab] = useState<'board' | 'roles' | 'talent' | 'crew' | 'find'>('roles');
  return (
    <RequireProject title={t('casting.title')}>
      {(p) => (
        <div>
          <PageHeader
            title={t('casting.title')}
            sub={p.title}
            actions={
              <Tabs
                value={tab}
                onChange={setTab}
                tabs={[
                  { id: 'roles', label: t('casting.roles') },
                  { id: 'talent', label: t('casting.talent') },
                  { id: 'board', label: t('casting.board') },
                  { id: 'crew', label: t('casting.crew') },
                  { id: 'find', label: t('casting.find') },
                ]}
              />
            }
          />
          {tab === 'board' && <Board project={p} />}
          {tab === 'roles' && <Roles project={p} />}
          {tab === 'talent' && <TalentPool project={p} />}
          {tab === 'crew' && <Crew project={p} />}
          {tab === 'find' && <FindTalent project={p} />}
        </div>
      )}
    </RequireProject>
  );
}
