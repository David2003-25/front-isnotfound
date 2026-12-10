import type { ReactNode } from 'react';
import { Breadcrumbs } from './Breadcrumbs';

export function PageContainer({
  header,
  children,
  wizard = false,
  scrollable = true,
  showBreadcrumbs = true,
}: {
  header: ReactNode;
  children: ReactNode;
  wizard?: boolean;
  scrollable?: boolean;
  showBreadcrumbs?: boolean;
}) {
  const scrollbar = `
    [scrollbar-width:thin]
    [scrollbar-color:#cbd5e1_transparent]
    [&::-webkit-scrollbar]:w-1.5
    [&::-webkit-scrollbar]:h-1.5
    [&::-webkit-scrollbar-track]:bg-transparent
    [&::-webkit-scrollbar-thumb]:rounded-full
    [&::-webkit-scrollbar-thumb]:bg-slate-300
    [&::-webkit-scrollbar-thumb:hover]:bg-slate-400
  `;

  const height =
    wizard || scrollable
      ? 'h-[calc(100dvh-116px)] min-h-0'
      : '';

  const content = wizard
    ? 'erp-step-body min-h-0 flex-1'
    : `space-y-3 ${
        scrollable
          ? `min-h-0 flex-1 overflow-auto ${scrollbar}`
          : ''
      }`;

  return (
    <section className={`flex flex-col gap-3 ${height}`}>
      <div className="page-header shrink-0">
        {showBreadcrumbs && <Breadcrumbs />}
        {header}
      </div>

      <div className={content}>
        {children}
      </div>
    </section>
  );
}