import { ModuleCard, type ModuleCardProps } from './ModuleCard';
import { PageContainer } from './PageContainer';
import { PageHeader } from './PageHeader';

export function ModuleOverview({ title, description, sections }: {
  title: string;
  description: string;
  sections: readonly ModuleCardProps[];
}) {
  return (
    <PageContainer scrollable={false} showBreadcrumbs={false} header={<PageHeader title={title} description={description} />}>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-4">
        {sections.map(section => <ModuleCard key={section.to} {...section} />)}
      </div>
    </PageContainer>
  );
}
