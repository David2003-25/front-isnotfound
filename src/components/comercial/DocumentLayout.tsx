import type { ReactNode } from 'react';

export function DocumentLayout({ children, summary }: { children: ReactNode; summary: ReactNode }) {
  return <div className="grid min-w-0 items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
    <div className="min-w-0 space-y-4">{children}</div>
    <aside className="min-w-0 rounded-xl border border-slate-200 bg-white p-3 sm:p-4 lg:sticky lg:top-[92px]">
      {summary}
    </aside>
  </div>;
}

export function DocumentSection({ title, action, children, compact = false }: { title: string; action?: ReactNode; children: ReactNode; compact?: boolean }) {
  return <section className={`@container min-w-0 rounded-xl border border-slate-200 bg-white ${compact ? 'space-y-2 px-3 py-2.5 sm:px-4' : 'space-y-3 p-3 sm:p-4'}`}>
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
      <h2 className="break-words text-sm font-semibold text-slate-900">{title}</h2>
      {action}
    </div>
    {children}
  </section>;
}
