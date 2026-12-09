import type { ReactNode } from 'react';
import { Aperture, Calculator, MapPinned, BriefcaseBusiness, CalendarDays, Clapperboard, FileText, Film, GraduationCap, Images, LayoutDashboard, Library, PenTool, Settings, Sparkles, Users, Wallet, Workflow, Wrench } from 'lucide-react';
import type { Key } from '@/i18n';
import type { AISection } from '@/domain/ai/prompts';

export interface NavItem { to: string; key: Key; icon: ReactNode; section: AISection; group: Key }

export const NAV_ITEMS: NavItem[] = [
  { to: '/', key: 'nav.home', icon: <LayoutDashboard size={17} />, section: 'general', group: 'nav.group.plan' },
  { to: '/pipeline', key: 'nav.pipeline', icon: <Workflow size={17} />, section: 'pipeline', group: 'nav.group.plan' },
  { to: '/budget', key: 'nav.budget', icon: <Wallet size={17} />, section: 'budget', group: 'nav.group.plan' },
  { to: '/schedule', key: 'nav.schedule', icon: <CalendarDays size={17} />, section: 'schedule', group: 'nav.group.plan' },
  { to: '/locations', key: 'nav.locations', icon: <MapPinned size={17} />, section: 'schedule', group: 'nav.group.plan' },
  { to: '/desks', key: 'nav.desks', icon: <BriefcaseBusiness size={17} />, section: 'general', group: 'nav.group.plan' },
  { to: '/script', key: 'nav.script', icon: <FileText size={17} />, section: 'script', group: 'nav.group.create' },
  { to: '/decoupage', key: 'nav.decoupage', icon: <Clapperboard size={17} />, section: 'script', group: 'nav.group.create' },
  { to: '/storyboard', key: 'nav.storyboard', icon: <PenTool size={17} />, section: 'script', group: 'nav.group.create' },
  { to: '/moodboard', key: 'nav.moodboard', icon: <Images size={17} />, section: 'script', group: 'nav.group.create' },
  { to: '/gear', key: 'nav.gear', icon: <Aperture size={17} />, section: 'tools', group: 'nav.group.create' },
  { to: '/casting', key: 'nav.casting', icon: <Users size={17} />, section: 'casting', group: 'nav.group.create' },
  { to: '/edit', key: 'nav.edit', icon: <Film size={17} />, section: 'general', group: 'nav.group.post' },
  { to: '/calculators', key: 'nav.calculators', icon: <Calculator size={17} />, section: 'tools', group: 'nav.group.post' },
  { to: '/academy', key: 'nav.academy', icon: <GraduationCap size={17} />, section: 'academy', group: 'nav.group.learn' },
  { to: '/tools', key: 'nav.tools', icon: <Wrench size={17} />, section: 'tools', group: 'nav.group.learn' },
  { to: '/resources', key: 'nav.resources', icon: <Library size={17} />, section: 'academy', group: 'nav.group.learn' },
  { to: '/ai', key: 'nav.ai', icon: <Sparkles size={17} />, section: 'general', group: 'nav.group.learn' },
  { to: '/settings', key: 'nav.settings', icon: <Settings size={17} />, section: 'general', group: 'nav.group.learn' },
];
