import type { ReactNode } from 'react';

export function ModalFormSection({title, children, columns = 2}: {
  title?: string; children: ReactNode; columns?: 1 | 2 | 3;
}) {
  const grids = {1: 'grid-cols-1', 2: 'grid-cols-1 sm:grid-cols-2', 3: 'grid-cols-1 sm:grid-cols-3'};
  return <section className="space-y-3 [&+section]:border-t [&+section]:border-slate-200 [&+section]:pt-4">
    {title && <h3 className="text-[13px] font-semibold text-slate-700">{title}</h3>}
    <div className={`grid gap-3 ${grids[columns]}`}>{children}</div>
  </section>;
}
