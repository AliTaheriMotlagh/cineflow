import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Pipeline } from './pages/Pipeline';
import { BudgetPage } from './pages/Budget';
import { SchedulePage } from './pages/Schedule';
import { ScriptPage } from './pages/Script';
import { CastingPage } from './pages/Casting';
import { AcademyPage } from './pages/Academy';
import { ToolsPage } from './pages/Tools';
import { ResourcesPage } from './pages/Resources';
import { AIStudioPage } from './pages/AIStudio';
import { SettingsPage } from './pages/Settings';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="pipeline" element={<Pipeline />} />
        <Route path="pipeline/:stepId" element={<Pipeline />} />
        <Route path="budget" element={<BudgetPage />} />
        <Route path="schedule" element={<SchedulePage />} />
        <Route path="script" element={<ScriptPage />} />
        <Route path="casting" element={<CastingPage />} />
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
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
