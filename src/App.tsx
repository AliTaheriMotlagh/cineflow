import { lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';

// Route-level code splitting: each studio loads only when opened.
const page = <K extends string>(load: () => Promise<Record<K, React.ComponentType>>, name: K) => lazy(() => load().then((m) => ({ default: m[name] })));
const Pipeline = page(() => import('./pages/Pipeline'), 'Pipeline');
const BudgetPage = page(() => import('./pages/Budget'), 'BudgetPage');
const SchedulePage = page(() => import('./pages/Schedule'), 'SchedulePage');
const ScriptPage = page(() => import('./pages/Script'), 'ScriptPage');
const CastingPage = page(() => import('./pages/Casting'), 'CastingPage');
const AcademyPage = page(() => import('./pages/Academy'), 'AcademyPage');
const ToolsPage = page(() => import('./pages/Tools'), 'ToolsPage');
const ResourcesPage = page(() => import('./pages/Resources'), 'ResourcesPage');
const AIStudioPage = page(() => import('./pages/AIStudio'), 'AIStudioPage');
const SettingsPage = page(() => import('./pages/Settings'), 'SettingsPage');
const StoryboardPage = page(() => import('./pages/Storyboard'), 'StoryboardPage');
const MoodboardPage = page(() => import('./pages/Moodboard'), 'MoodboardPage');
const DecoupagePage = page(() => import('./pages/Decoupage'), 'DecoupagePage');
const EditPage = page(() => import('./pages/Edit'), 'EditPage');
const CalculatorsPage = page(() => import('./pages/Calculators'), 'CalculatorsPage');
const GearLabPage = page(() => import('./pages/GearLab'), 'GearLabPage');
const LocationsPage = page(() => import('./pages/Locations'), 'LocationsPage');
const DesksPage = page(() => import('./pages/Desks'), 'DesksPage');

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="pipeline/:stepId" element={<Pipeline />} />
        <Route path="budget" element={<BudgetPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="locations" element={<LocationsPage />} />
        <Route path="desks" element={<DesksPage />} />
        <Route path="desks/:desk" element={<DesksPage />} />
        <Route path="script" element={<ScriptPage />} />
        <Route path="decoupage" element={<DecoupagePage />} />
        <Route path="storyboard" element={<StoryboardPage />} />
        <Route path="moodboard" element={<MoodboardPage />} />
        <Route path="casting" element={<CastingPage />} />
        <Route path="gear" element={<GearLabPage />} />
        <Route path="edit" element={<EditPage />} />
        <Route path="calculators" element={<CalculatorsPage />} />
        <Route path="academy" element={<AcademyPage />} />
        <Route path="academy/:roleId" element={<AcademyPage />} />
        <Route path="tools" element={<ToolsPage />} />
        <Route path="resources" element={<ResourcesPage />} />
        <Route path="ai" element={<AIStudioPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<Dashboard />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '') || '/'}>
      <AppRoutes />
    </BrowserRouter>
  );
}
