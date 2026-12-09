import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Clapperboard, Download, FileText, Sparkles } from 'lucide-react';
import { useT } from '@/i18n';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import type { Project } from '@/store/types';
import { formatEighths, parseScreenplay, SAMPLE_SCRIPT } from '@/domain/screenplay';
import { Badge, Button, Card, Empty, PageHeader, Stat, Tabs, download } from '@/components/ui';
import { RequireProject } from '@/components/RequireProject';
import { stripColor } from './Schedule';

function Breakdown({ project }: { project: Project }) {
  const { t, num } = useT();
  const bd = useMemo(() => parseScreenplay(project.script), [project.script]);
  if (!bd.scenes.length) return <Card><Empty icon={<FileText />} title={t('script.hint')} /></Card>;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Stat label={t('script.scenes')} value={<span data-testid="scene-count">{num(bd.scenes.length)}</span>} />
        <Stat label={t('script.pages')} value={num(bd.pages)} color="#5fa8d3" />
        <Stat label={t('script.characters')} value={num(bd.characters.length)} color="#9b8afb" />
        <Stat label={t('script.locations')} value={num(bd.locations.length)} color="#4fd1a5" />
      </div>
      <div className="grid lg:grid-cols-[1fr_320px] gap-4">
        <Card className="overflow-x-auto">
          <table className="w-full text-sm min-w-[600px]">
            <thead className="text-xs text-muted">
              <tr className="[&>th]:px-3 [&>th]:py-2 [&>th]:text-start [&>th]:font-medium">
                <th>#</th><th>{t('script.ie')}</th><th>{t('script.locations')}</th><th>{t('script.time')}</th><th>{t('script.pages')}</th><th>{t('script.characters')}</th>
              </tr>
            </thead>
            <tbody>
              {bd.scenes.map((s) => (
                <tr key={s.number} className="border-t border-line/60 [&>td]:px-3 [&>td]:py-2">
                  <td><span className="inline-block w-1.5 h-4 rounded-sm me-2 align-middle" style={{ background: stripColor(s) }} />{num(s.number)}</td>
                  <td>{s.intExt}</td>
                  <td dir="auto">{s.location}</td>
                  <td>{s.time}</td>
                  <td className="tabular-nums">{formatEighths(s.eighths)}</td>
                  <td className="text-xs text-muted" dir="auto">{s.characters.join('، ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
        <div className="space-y-4">
          <Card className="p-4">
            <h3 className="font-semibold mb-2">{t('script.characters')}</h3>
            <ul className="space-y-1.5 text-sm">
              {bd.characters.map((c) => (
                <li key={c.name} className="flex justify-between gap-2"><span dir="auto">{c.name}</span><span className="text-xs text-muted">{num(c.scenes.length)} {t('script.scenes')} · {num(c.dialogueLines)} {t('script.lines')}</span></li>
              ))}
            </ul>
          </Card>
          <Card className="p-4">
            <h3 className="font-semibold mb-2">{t('script.locations')}</h3>
            <ul className="space-y-1.5 text-sm">
              {bd.locations.map((l) => <li key={l.name} className="flex justify-between gap-2"><span dir="auto">{l.name}</span><Badge>{num(l.scenes.length)}</Badge></li>)}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

function ScriptView({ project }: { project: Project }) {
  const { t, num } = useT();
  const patch = useProjects((s) => s.patch);
  const openAI = useUI((s) => s.openAI);
  const [tab, setTab] = useState<'editor' | 'breakdown'>('editor');
  const words = project.script.trim() ? project.script.trim().split(/\s+/).length : 0;
  return (
    <div>
      <PageHeader title={t('script.title')} sub={project.title} actions={<Tabs value={tab} onChange={setTab} tabs={[{ id: 'editor', label: t('script.editor') }, { id: 'breakdown', label: t('script.breakdown') }]} />} />
      {tab === 'editor' && (
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2 items-center">
            <Button onClick={() => patch({ script: SAMPLE_SCRIPT })}>{t('script.sample')}</Button>
            <Button onClick={() => download(`${project.title}.fountain`, project.script)} disabled={!words}><Download size={16} /> .fountain</Button>
            <Button onClick={() => openAI('script')} disabled={!words}><Sparkles size={16} /> AI</Button>
            <span className="text-xs text-muted ms-auto">{num(words)} {t('script.words')}</span>
          </div>
          <p className="text-xs text-muted">{t('script.hint')}</p>
          <textarea
            aria-label={t('script.editor')}
            className="field font-mono text-[13px] leading-6 min-h-[60vh] bg-[#0b0b10]"
            dir="auto"
            spellCheck={false}
            value={project.script}
            onChange={(e) => patch({ script: e.target.value })}
            placeholder={'INT. KITCHEN - NIGHT\n\nSARA pours tea.\n\nSARA\nYou\'re late.\n\nداخلی - آشپزخانه - شب'}
          />
        </div>
      )}
      {tab === 'breakdown' && <Breakdown project={project} />}
      <Card className="mt-4 p-4 flex flex-wrap items-center gap-3">
        <Clapperboard size={18} className="text-gold" />
        <p className="text-sm text-muted flex-1">{t('script.shotsMoved')}</p>
        <Link to="/decoupage"><Button size="sm" variant="primary">{t('nav.decoupage')} <ArrowRight size={14} className="rtl:rotate-180" /></Button></Link>
      </Card>
    </div>
  );
}

export function ScriptPage() {
  const { t } = useT();
  return <RequireProject title={t('script.title')}>{(p) => <ScriptView project={p} />}</RequireProject>;
}
