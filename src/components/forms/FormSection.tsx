import type { ReactNode } from 'react';
export function FormSection({title,children}:{title:string;children:ReactNode}) {return <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-4"><h2 className="text-sm font-semibold text-slate-800">{title}</h2><div className="grid grid-cols-1 md:grid-cols-2 gap-3">{children}</div></section>}
