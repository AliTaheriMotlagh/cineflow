import { useEffect, type ReactNode } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import clsx from 'clsx';
import {
  Bot, CalendarDays, FileText, Film, GraduationCap, Languages, LayoutDashboard, Library, Menu, Plus, Settings, Sparkles, Users, Wallet, Workflow, Wrench,
} from 'lucide-react';
import { useT, type Key } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import type { AISection } from '@/domain/ai/prompts';
import { AIChat } from './AIChat';
import { ProjectWizard } from './ProjectWizard';
import { Button, Drawer } from './ui';

const NAV: { to: string; key: Key; icon: ReactNode; section: AISection }[] = [
  { to: '/', key: 'nav.home', icon: <LayoutDashboard size={18} />, section: 'general' },
  { to: '/pipeline', key: 'nav.pipeline', icon: <Workflow size={18} />, section: 'pipeline' },
  { to: '/budget', key: 'nav.budget', icon: <Wallet size={18} />, section: 'budget' },
  { to: '/schedule', key: 'nav.schedule', icon: <CalendarDays size={18} />, section: 'schedule' },
  { to: '/script', key: 'nav.script', icon: <FileText size={18} />, section: 'script' },
  { to: '/casting', key: 'nav.casting', icon: <Users size={18} />, section: 'casting' },
  { to: '/academy', key: 'nav.academy', icon: <GraduationCap size={18} />, section: 'academy' },
  { to: '/tools', key: 'nav.tools', icon: <Wrench size={18} />, section: 'tools' },
  { to: '/resources', key: 'nav.resources', icon: <Library size={18} />, section: 'academy' },
  { to: '/ai', key: 'nav.ai', icon: <Sparkles size={18} />, section: 'general' },
  { to: '/settings', key: 'nav.settings', icon: <Settings size={18} />, section: 'general' },
];

function Brand() {
  const { t } = useT();
  return (
    <NavLink to="/" className="flex items-center gap-3 px-2">
      <div className="relative grid place-items-center size-10 rounded-xl bg-gradient-to-br from-gold via-[#f08c3a] to-rose shadow-[0_0_30px_-5px_rgba(245,185,66,0.7)]">
        <Film size={20} className="text-ink" />
      </div>
      <div>
        <div className="font-display text-lg font-semibold leading-none">{t('appName')}</div>
        <div className="hidden sm:block text-[11px] text-muted mt-1">{t('tagline')}</div>
      </div>
    </NavLink>
  );
}

function ProjectSwitcher() {
  const { t } = useT();
  const { projects, activeId, setActive } = useProjects();
  const setWizard = useUI((s) => s.setWizard);
  return (
    <div className="flex gap-2">
      {projects.length > 0 ? (
        <select aria-label={t('project.switch')} className="field field-sm flex-1 min-w-0" value={activeId ?? ''} onChange={(e) => setActive(e.target.value)}>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
      ) : (
        <span className="flex-1 text-xs text-muted self-center">{t('project.none')}</span>
      )}
      <Button size="sm" variant="subtle" onClick={() => setWizard(true)} aria-label={t('project.new')} title={t('project.new')}><Plus size={14} /></Button>
    </div>
  );
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const { t } = useT();
  return (
    <nav className="space-y-0.5" aria-label="Main">
      {NAV.map((n) => (
        <NavLink
          key={n.to}
          to={n.to}
          end={n.to === '/'}
          onClick={onNavigate}
          className={({ isActive }) =>
            clsx('group flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition relative', isActive ? 'bg-white/[0.07] text-fg' : 'text-muted hover:text-fg hover:bg-white/[0.04]')
          }
        >
          {({ isActive }) => (
            <>
              {isActive && <span className="absolute start-0 top-2 bottom-2 w-[3px] rounded-full bg-gold shadow-[0_0_12px_#f5b942]" />}
              <span className={clsx('transition', isActive ? 'text-gold' : 'group-hover:text-fg')}>{n.icon}</span>
              {t(n.key)}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );
}

function LangToggle() {
  const { lang } = useT();
  const setLang = useSettings((s) => s.setLang);
  return (
    <Button size="sm" variant="ghost" onClick={() => setLang(lang === 'en' ? 'fa' : 'en')} aria-label="Toggle language">
      <Languages size={15} /> {lang === 'en' ? 'فارسی' : 'English'}
    </Button>
  );
}

export function Layout() {
  const { t, lang, dir } = useT();
  const loc = useLocation();
  const { aiOpen, aiSection, aiSeed, openAI, closeAI, navOpen, setNav } = useUI();
  const section = NAV.find((n) => n.to !== '/' && loc.pathname.startsWith(n.to))?.section ?? 'general';

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  useEffect(() => {
    // Block body on purpose: modern Chrome returns a Promise from scrollTo, which must not become the effect cleanup.
    window.scrollTo?.(0, 0);
  }, [loc.pathname]);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[260px_1fr]">
      <aside className="hidden lg:flex flex-col gap-6 sticky top-0 h-screen border-e border-line px-4 py-6 bg-ink/40 backdrop-blur-xl no-print">
        <Brand />
        <ProjectSwitcher />
        <div className="flex-1 overflow-y-auto -mx-1 px-1"><NavList /></div>
        <div className="flex items-center justify-between">
          <LangToggle />
          <span className="h-2.5 w-24 sprockets opacity-60" />
        </div>
      </aside>

      <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-3 border-b border-line bg-ink/80 backdrop-blur-xl no-print">
        <Button variant="ghost" size="sm" onClick={() => setNav(true)} aria-label="Menu"><Menu size={18} /></Button>
        <Brand />
        <LangToggle />
      </header>

      <Drawer open={navOpen} onClose={() => setNav(false)} side="start" width="max-w-[290px]" title={t('appName')}>
        <div className="p-4 space-y-4">
          <ProjectSwitcher />
          <NavList onNavigate={() => setNav(false)} />
        </div>
      </Drawer>

      <main className="min-w-0 px-4 md:px-8 py-6 md:py-10 max-w-[1400px] w-full mx-auto">
        <Outlet />
      </main>

      {!loc.pathname.startsWith('/ai') && (
        <button
          onClick={() => openAI(section)}
          className="no-print fixed bottom-5 end-5 z-30 flex items-center gap-2 rounded-full ps-4 pe-5 py-3 font-semibold text-ink bg-gradient-to-r from-gold via-[#f08c3a] to-rose shadow-[0_10px_40px_-8px_rgba(240,140,58,0.8)] hover:scale-105 transition"
        >
          <Bot size={18} /> {t('ai.assistant')}
        </button>
      )}

      <Drawer open={aiOpen} onClose={closeAI} title={<span className="flex items-center gap-2"><Sparkles size={16} className="text-gold" /> {t('ai.assistant')}</span>}>
        <AIChat key={`${aiSection}-${aiSeed}`} section={aiSection} seed={aiSeed} compact />
      </Drawer>
      <ProjectWizard />
    </div>
  );
}
