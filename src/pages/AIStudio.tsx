import { useState } from 'react';
import { useT } from '@/i18n';
import type { AISection } from '@/domain/ai/prompts';
import { AIChat } from '@/components/AIChat';
import { Card, PageHeader, Tabs } from '@/components/ui';
import { useSettings } from '@/store/settings';

export function AIStudioPage() {
  const { t } = useT();
  const [section, setSection] = useState<AISection>('general');
  const used = useSettings((s) => s.tokensUsed);
  return (
    <div>
      <PageHeader eyebrow={`Σ ${used.toLocaleString()} ${t('ai.tokens')}`} title={t('ai.title')} sub={t('ai.sub')} />
      <Tabs
        className="mb-4"
        value={section}
        onChange={setSection}
        tabs={[
          { id: 'general', label: '✦ General' },
          { id: 'pipeline', label: t('nav.pipeline') },
          { id: 'script', label: t('nav.script') },
          { id: 'budget', label: t('nav.budget') },
          { id: 'schedule', label: t('nav.schedule') },
          { id: 'casting', label: t('nav.casting') },
          { id: 'academy', label: t('nav.academy') },
          { id: 'tools', label: t('nav.tools') },
        ]}
      />
      <Card className="overflow-hidden h-[70vh] flex flex-col">
        <AIChat key={section} section={section} />
      </Card>
    </div>
  );
}
