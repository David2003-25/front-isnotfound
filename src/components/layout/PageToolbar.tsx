import type { ReactNode } from 'react';

interface PageToolbarProps {
  filters?: ReactNode;
  children?: ReactNode;
}

export function PageToolbar({ filters, children }: PageToolbarProps) {
  return (
    <>
      {children && <div className="page-actions flex items-center gap-2 empty:hidden [&>button]:min-h-9 [&>button]:px-3 [&>button]:text-sm">{children}</div>}
      {filters && <div className="min-w-0">{filters}</div>}
    </>
  );
}
