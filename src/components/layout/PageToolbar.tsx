import type { ReactNode } from 'react';

interface PageToolbarProps {
  backLink?: ReactNode;
  filters?: ReactNode;
  children?: ReactNode;
}

export function PageToolbar({ backLink, filters, children }: PageToolbarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      {backLink && <div className="min-w-0 flex-1">{backLink}</div>}

      {children && <div className="ml-auto flex shrink-0 items-center gap-2 empty:hidden [&>button]:min-h-9 [&>button]:px-3 [&>button]:text-[13px]">{children}</div>}
      {filters && <div className="min-w-0 basis-full">{filters}</div>}
    </div>
  );
}
