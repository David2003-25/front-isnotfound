import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description: string;
  children?: ReactNode;
  backLink?: ReactNode;
}

export function PageHeader({ title, description, children, backLink }: PageHeaderProps) {
  return (
    <div className="flex items-start justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-[30px] font-semibold tracking-[-1px] leading-[1.2] text-slate-900">{title}</h1>
        <p className="mt-1 text-[14px] text-slate-500">{description}</p>
        {backLink && <div className="mt-2">{backLink}</div>}
      </div>
      {children && <div className="flex shrink-0 items-center gap-2 self-center">{children}</div>}
    </div>
  );
}
