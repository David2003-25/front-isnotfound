import type { ReactNode } from 'react';

export function ModalFormSection({title, children, columns = 2, compact = false}: {
  title?: string; children: ReactNode; columns?: 1 | 2 | 3; compact?: boolean;
}) {
  const grids = {1: 'grid-cols-1', 2: 'grid-cols-1 sm:grid-cols-2', 3: 'grid-cols-1 sm:grid-cols-3'};
  return <section className={`[&+section]:border-t [&+section]:border-slate-200 ${compact ? 'space-y-2 [&+section]:pt-3' : 'space-y-3 [&+section]:pt-4'}`}>
    {title && <h3 className="text-[13px] font-semibold text-slate-700">{title}</h3>}
    <div className={`grid ${compact ? 'gap-x-5 gap-y-3' : 'gap-3'} ${grids[columns]}`}>{children}</div>
  </section>;
}
