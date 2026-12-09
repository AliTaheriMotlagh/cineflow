import type { ReactNode } from 'react';
import { Clapperboard } from 'lucide-react';
import { useT } from '@/i18n';
import { useActiveProject } from '@/store/projects';
import { useUI } from '@/store/ui';
import type { Project } from '@/store/types';
import { Button, Card, Empty, PageHeader } from './ui';

/** Renders children with the active project, or a friendly prompt to create one. */
export function RequireProject({ title, sub, children }: { title: string; sub?: string; children: (p: Project) => ReactNode }) {
  const { t } = useT();
  const project = useActiveProject();
  const setWizard = useUI((s) => s.setWizard);
  if (project) return <>{children(project)}</>;
  return (
    <div>
      <PageHeader title={title} sub={sub} />
      <Card>
        <Empty icon={<Clapperboard />} title={t('project.none')}>
          <Button variant="primary" onClick={() => setWizard(true)}>{t('home.start')}</Button>
        </Empty>
      </Card>
    </div>
  );
}
