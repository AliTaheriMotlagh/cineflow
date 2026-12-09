import { useMemo, useState } from 'react';
import { ChevronRight, Copy, Plus, Sparkles, Trash2, UserPlus } from 'lucide-react';
import clsx from 'clsx';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import type { Project } from '@/store/types';
import { castingCall, rankTalent, STAGES, type CastingRole, type Gender, type Talent } from '@/domain/casting';
import { parseScreenplay } from '@/domain/screenplay';
import { REGIONS } from '@/domain/regions';
import { uid } from '@/domain/id';
import { RESOURCES } from '@/data/resources';
import { Badge, Button, Card, Field, Modal, PageHeader, Tabs } from '@/components/ui';
import { RequireProject } from '@/components/RequireProject';

const list = (s: string) => s.split(',').map((x) => x.trim()).filter(Boolean);

function Board({ project }: { project: Project }) {
  const { lang } = useT();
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
              <Badge color={st.id === 'cast' ? '#4fd1a5' : st.id === 'passed' ? '#ef6461' : '#f5b942'}>{items.length}</Badge>
            </div>
            <div className="space-y-2">
              {items.map((a) => (
                <Card key={a.id} className="p-3">
                  <div className="font-medium text-sm" dir="auto">{name(a.talentId)}</div>
                  <div className="text-xs text-muted" dir="auto">→ {role(a.roleId)}</div>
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
  const { t } = useT();
  const { addItem, removeItem } = useProjects();
  const openAI = useUI((s) => s.openAI);
  const [callFor, setCallFor] = useState<CastingRole | null>(null);
  const [copied, setCopied] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', gender: 'any' as Gender, ageMin: 20, ageMax: 40, skills: '', languages: '' });
  const chars = useMemo(() => parseScreenplay(project.script).characters, [project.script]);
  const missing = chars.filter((c) => !project.roles.some((r) => r.name === c.name));

  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-4">
      <Card className="p-4 space-y-3 h-fit">
        <h3 className="font-semibold">{t('casting.addRole')}</h3>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!form.name.trim()) return;
            addItem('roles', { id: uid('r'), ...form, name: form.name.trim(), skills: list(form.skills), languages: list(form.languages) });
            setForm({ ...form, name: '', description: '' });
          }}
        >
          <Field label="Name"><input className="field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} dir="auto" /></Field>
          <Field label="Description"><textarea className="field" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} dir="auto" /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Gender">
              <select className="field" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value as Gender })}>
                <option value="any">Any</option><option value="female">F</option><option value="male">M</option>
              </select>
            </Field>
            <Field label="Age min"><input type="number" className="field" value={form.ageMin} onChange={(e) => setForm({ ...form, ageMin: Number(e.target.value) })} /></Field>
            <Field label="Age max"><input type="number" className="field" value={form.ageMax} onChange={(e) => setForm({ ...form, ageMax: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Skills (comma separated)"><input className="field" value={form.skills} onChange={(e) => setForm({ ...form, skills: e.target.value })} /></Field>
          <Field label="Languages"><input className="field" value={form.languages} onChange={(e) => setForm({ ...form, languages: e.target.value })} /></Field>
          <Button type="submit" variant="primary" className="w-full"><Plus size={16} /> {t('casting.addRole')}</Button>
        </form>
        {missing.length > 0 && (
          <Button className="w-full" onClick={() => missing.forEach((c) => addItem('roles', { id: uid('r'), name: c.name, description: `${c.scenes.length} scenes, ${c.dialogueLines} lines`, gender: 'any', ageMin: 18, ageMax: 60, skills: [], languages: [] }))}>
            {t('casting.importChars')} ({missing.length})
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
                  <div className="text-xs text-muted">{r.gender} · {r.ageMin}–{r.ageMax} {r.skills.length > 0 && `· ${r.skills.join(', ')}`}</div>
                  {r.description && <p className="text-sm mt-1" dir="auto">{r.description}</p>}
                </div>
                <Button size="sm" onClick={() => setCallFor(r)}><Copy size={14} /> {t('casting.call')}</Button>
                <Button size="sm" onClick={() => openAI('casting', r.name)}><Sparkles size={14} /></Button>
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
                          <span className="grid place-items-center size-6 rounded-full text-[10px] font-bold text-ink" style={{ background: score >= 80 ? '#4fd1a5' : score >= 50 ? '#f5b942' : '#ef6461' }}>{score}</span>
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
        <Modal open onClose={() => { setCallFor(null); setCopied(false); }} title={t('casting.call')}>
          <pre className="whitespace-pre-wrap text-sm bg-white/[0.04] rounded-xl p-4 font-sans" dir="auto">{castingCall(callFor, { title: project.title, format: project.format, city: REGIONS[project.regionId].name })}</pre>
          <Button className="mt-3" variant="primary" onClick={() => { navigator.clipboard?.writeText(castingCall(callFor, { title: project.title, format: project.format, city: REGIONS[project.regionId].name })); setCopied(true); }}>
            <Copy size={14} /> {copied ? t('common.copied') : t('common.copy')}
          </Button>
        </Modal>
      )}
    </div>
  );
}

function TalentPool({ project }: { project: Project }) {
  const { t } = useT();
  const { addItem, removeItem } = useProjects();
  const empty = { name: '', gender: 'female' as Gender, ageMin: 20, ageMax: 30, skills: '', languages: '', city: '', contact: '', reel: '' };
  const [f, setF] = useState(empty);
  return (
    <div className="grid lg:grid-cols-[340px_1fr] gap-4">
      <Card className="p-4 h-fit">
        <h3 className="font-semibold mb-3">{t('casting.addTalent')}</h3>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!f.name.trim()) return;
            const talent: Talent = { id: uid('t'), ...f, name: f.name.trim(), skills: list(f.skills), languages: list(f.languages) };
            addItem('talents', talent);
            setF(empty);
          }}
        >
          <Field label="Name"><input aria-label="talent name" className="field" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} dir="auto" /></Field>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Gender"><select className="field" value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value as Gender })}><option value="female">F</option><option value="male">M</option><option value="any">—</option></select></Field>
            <Field label="Age min"><input type="number" className="field" value={f.ageMin} onChange={(e) => setF({ ...f, ageMin: Number(e.target.value) })} /></Field>
            <Field label="Age max"><input type="number" className="field" value={f.ageMax} onChange={(e) => setF({ ...f, ageMax: Number(e.target.value) })} /></Field>
          </div>
          <Field label="Skills"><input className="field" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} placeholder="Driving, singing, horse riding" /></Field>
          <Field label="Languages"><input className="field" value={f.languages} onChange={(e) => setF({ ...f, languages: e.target.value })} placeholder="Persian, English" /></Field>
          <div className="grid grid-cols-2 gap-2">
            <Field label="City"><input className="field" value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} dir="auto" /></Field>
            <Field label="Contact"><input className="field" value={f.contact} onChange={(e) => setF({ ...f, contact: e.target.value })} /></Field>
          </div>
          <Field label="Reel / Instagram URL"><input className="field" value={f.reel} onChange={(e) => setF({ ...f, reel: e.target.value })} /></Field>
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
                <div className="text-xs text-muted">{x.gender} · {x.ageMin}–{x.ageMax} · {x.city}</div>
              </div>
              <button aria-label={t('common.delete')} onClick={() => removeItem('talents', x.id)} className="text-muted hover:text-ember"><Trash2 size={14} /></button>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">{[...x.skills, ...x.languages].map((s) => <Badge key={s}>{s}</Badge>)}</div>
            {x.contact && <div className="text-xs text-muted mt-2">{x.contact}</div>}
            {x.reel && /^https?:\/\//.test(x.reel) && <a className="text-xs text-gold underline" href={x.reel} target="_blank" rel="noreferrer noopener">Reel ↗</a>}
          </Card>
        ))}
      </div>
    </div>
  );
}

function Crew({ project }: { project: Project }) {
  const { t } = useT();
  const { addItem, updateItem, removeItem } = useProjects();
  return (
    <Card className="overflow-x-auto">
      <div className="flex justify-between items-center p-4">
        <h3 className="font-semibold">{t('casting.crew')}</h3>
        <Button variant="primary" size="sm" onClick={() => addItem('crew', { id: uid('c'), name: '', role: '', phone: '', email: '' })}><Plus size={14} /> {t('casting.addCrew')}</Button>
      </div>
      <table className="w-full text-sm min-w-[640px]">
        <thead className="text-xs text-muted"><tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium"><th>Role</th><th>Name</th><th>Phone</th><th>Email</th><th /></tr></thead>
        <tbody>
          {project.crew.map((c) => (
            <tr key={c.id} className="border-t border-line/60 [&>td]:px-3 [&>td]:py-1.5">
              {(['role', 'name', 'phone', 'email'] as const).map((k) => (
                <td key={k}><input aria-label={`crew ${k}`} className="field field-sm" value={c[k]} onChange={(e) => updateItem('crew', c.id, { [k]: e.target.value })} dir="auto" placeholder={k === 'role' ? 'Gaffer' : ''} /></td>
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
  const iran = project.regionId === 'iran';
  // Resources from the project's own region first
  const rank = (region: string) => ((region === 'iran') === iran ? 0 : 1);
  const items = RESOURCES.filter((r) => r.kind === 'casting' || r.kind === 'community' || r.kind === 'school').sort((a, b) => rank(a.region) - rank(b.region));
  const tips = [
    'Ask for a 1–2 minute self-tape with a slate (name, height, city) and one contrasting scene.',
    'Always hold callbacks with two actors together to test chemistry.',
    'Put every agreement in writing: fee, dates, credit, image usage, overtime.',
    'Check acting schools\' graduation showcases — great unknown talent.',
    'Treat non-professional actors with extra rehearsal time; cast real people for authenticity (a hallmark of Iranian cinema).',
  ];
  return (
    <div className="grid lg:grid-cols-2 gap-4">
      <div className="space-y-2">
        {items.map((r) => (
          <Card key={r.title} className="p-4">
            <div className="flex items-center gap-2">
              <span className="font-medium">{r.title}</span>
              {r.region === 'iran' && <Badge color="#4fd1a5">🇮🇷</Badge>}
              {r.url && <a href={r.url} className="ms-auto text-xs text-gold" target="_blank" rel="noreferrer noopener">↗</a>}
            </div>
            <p className="text-sm text-muted mt-1">{r.desc}</p>
          </Card>
        ))}
      </div>
      <Card className="p-5 h-fit">
        <h3 className="font-semibold mb-3">Casting tips</h3>
        <ul className="space-y-2 text-sm">{tips.map((x) => <li key={x}>🎭 {x}</li>)}</ul>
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
