import { Suspense, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import clsx from 'clsx';
import { Bot, Film, Languages, Menu, Plus, Search, Sparkles } from 'lucide-react';
import { useT } from '@/i18n';
import { useSettings } from '@/store/settings';
import { useProjects } from '@/store/projects';
import { useUI } from '@/store/ui';
import { fetchTgjuRates } from '@/domain/rates';
import { AIChat } from './AIChat';
import { ProjectWizard } from './ProjectWizard';
import { CommandPalette } from './CommandPalette';
import { ErrorBoundary } from './ErrorBoundary';
import { Toaster } from './Toaster';
import { NAV_ITEMS } from './nav';
import { Button, Drawer } from './ui';

function Brand({ compact }: { compact?: boolean }) {
  const { t } = useT();
  return (
    <NavLink to="/" className="flex items-center gap-3 px-1 group">
      <div className="relative grid place-items-center size-10 rounded-xl bg-gradient-to-br from-gold via-[#f08c3a] to-rose shadow-[0_0_30px_-5px_rgba(245,185,66,0.7)] group-hover:rotate-6 transition">
        <Film size={20} className="text-ink" />
      </div>
      {!compact && (
        <div>
          <div className="font-display text-lg font-semibold leading-none">{t('appName')}</div>
          <div className="hidden sm:block text-[11px] text-muted mt-1">{t('tagline')}</div>
        </div>
      )}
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
  const groups = [...new Set(NAV_ITEMS.map((n) => n.group))];
  return (
    <nav className="space-y-4" aria-label="Main">
      {groups.map((g) => (
        <div key={g}>
          <div className="px-3 mb-1 text-[10px] uppercase tracking-[0.18em] text-muted/70">{t(g)}</div>
          <div className="space-y-0.5">
            {NAV_ITEMS.filter((n) => n.group === g).map((n) => (
              <NavLink
                key={n.to}
                to={n.to}
                end={n.to === '/'}
                onClick={onNavigate}
                className={({ isActive }) => clsx('group flex items-center gap-3 rounded-xl px-3 py-1.5 text-sm transition relative', isActive ? 'bg-white/[0.07] text-fg' : 'text-muted hover:text-fg hover:bg-white/[0.04]')}
              >
                {({ isActive }) => (
                  <>
                    {isActive && <span className="absolute start-0 top-1.5 bottom-1.5 w-[3px] rounded-full bg-gold shadow-[0_0_12px_#f5b942]" />}
                    <span className={clsx('transition', isActive ? 'text-gold' : 'group-hover:text-fg')}>{n.icon}</span>
                    {t(n.key)}
                  </>
                )}
              </NavLink>
            ))}
          </div>
        </div>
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

function PageFallback() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true">
      <div className="h-10 w-64 rounded-xl bg-white/[0.06]" />
      <div className="h-4 w-96 max-w-full rounded bg-white/[0.04]" />
      <div className="grid sm:grid-cols-3 gap-3">{[0, 1, 2].map((i) => <div key={i} className="h-32 rounded-2xl bg-white/[0.04]" />)}</div>
    </div>
  );
}

/** Refreshes exchange rates from tgju.org at most every 6 hours (unless the user set them manually). */
function useAutoRates() {
  useEffect(() => {
    const s = useSettings.getState();
    if (!s.autoRates || import.meta.env.MODE === 'test' || s.ratesInfo.source === 'manual') return;
    if (s.ratesInfo.source === 'tgju' && Date.now() - (s.ratesInfo.fetchedAt ?? 0) < 6 * 3600_000) return;
    fetchTgjuRates(s.rates)
      .then((live) => useSettings.getState().setRates(live.rates, { source: 'tgju', jdate: live.jdate, fetchedAt: live.fetchedAt }))
      .catch(() => undefined);
  }, []);
}

export function Layout() {
  const { t, lang, dir } = useT();
  const loc = useLocation();
  const { aiOpen, aiSection, aiSeed, openAI, closeAI, navOpen, setNav } = useUI();
  const [cmd, setCmd] = useState(false);
  const section = NAV_ITEMS.find((n) => n.to !== '/' && loc.pathname.startsWith(n.to))?.section ?? 'general';
  useAutoRates();

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = dir;
  }, [lang, dir]);
  useEffect(() => {
    // Block body on purpose: modern Chrome returns a Promise from scrollTo, which must not become the effect cleanup.
    window.scrollTo?.(0, 0);
  }, [loc.pathname]);
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCmd((c) => !c);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, []);

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[264px_1fr]">
      <aside className="hidden lg:flex flex-col gap-4 sticky top-0 h-screen border-e border-line px-4 py-5 bg-ink/50 backdrop-blur-xl no-print">
        <Brand />
        <ProjectSwitcher />
        <button onClick={() => setCmd(true)} className="flex items-center gap-2 rounded-xl border border-line bg-white/[0.03] px-3 py-1.5 text-sm text-muted hover:text-fg hover:border-white/20 transition" aria-label={t('cmd.open')}>
          <Search size={14} /> <span className="flex-1 text-start">{t('cmd.open')}</span>
          <kbd className="text-[10px] border border-line rounded px-1.5" dir="ltr">⌘K</kbd>
        </button>
        <div className="flex-1 overflow-y-auto -mx-1 px-1 pb-2"><NavList /></div>
        <div className="flex items-center justify-between">
          <LangToggle />
          <span className="h-2.5 w-20 sprockets opacity-60" />
        </div>
      </aside>

      <header className="lg:hidden sticky top-0 z-30 flex items-center gap-1 px-3 py-2.5 border-b border-line bg-ink/85 backdrop-blur-xl no-print">
        <Button variant="ghost" size="sm" onClick={() => setNav(true)} aria-label="Menu"><Menu size={18} /></Button>
        <Brand compact />
        <div className="flex-1" />
        <Button variant="ghost" size="sm" onClick={() => setCmd(true)} aria-label={t('cmd.open')}><Search size={17} /></Button>
        <LangToggle />
      </header>

      <Drawer open={navOpen} onClose={() => setNav(false)} side="start" width="max-w-[300px]" title={t('appName')}>
        <div className="p-4 space-y-4">
          <ProjectSwitcher />
          <NavList onNavigate={() => setNav(false)} />
        </div>
      </Drawer>

      <main className="min-w-0 px-4 md:px-8 py-6 md:py-10 max-w-[1440px] w-full mx-auto pb-28">
        <ErrorBoundary resetKey={loc.pathname}>
          <Suspense fallback={<PageFallback />}>
            <motion.div key={loc.pathname.split('/')[1] || 'home'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25 }}>
              <Outlet />
            </motion.div>
          </Suspense>
        </ErrorBoundary>
      </main>

      {!loc.pathname.startsWith('/ai') && (
        <button
          onClick={() => openAI(section)}
          aria-label={t('ai.assistant')}
          className="no-print fixed bottom-4 end-4 z-30 flex items-center gap-2 rounded-full ps-3.5 pe-4 py-3 font-semibold text-ink bg-gradient-to-r from-gold via-[#f08c3a] to-rose shadow-[0_10px_40px_-8px_rgba(240,140,58,0.8)] hover:scale-105 transition"
        >
          <Bot size={18} /> <span className="hidden sm:inline">{t('ai.assistant')}</span>
        </button>
      )}

      <Drawer open={aiOpen} onClose={closeAI} title={<span className="flex items-center gap-2"><Sparkles size={16} className="text-gold" /> {t('ai.assistant')}</span>}>
        <AIChat key={`${aiSection}-${aiSeed}`} section={aiSection} seed={aiSeed} compact />
      </Drawer>
      <ProjectWizard />
      <CommandPalette open={cmd} onClose={() => setCmd(false)} />
      <Toaster />
    </div>
  );
}
