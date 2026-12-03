import type { ReactNode } from 'react';
export function PageContainer({header,children,wizard=false}:{header:ReactNode;children:ReactNode;wizard?:boolean}) {
 return <section className="flex flex-col gap-3 h-[calc(100dvh-116px)] min-h-0"><div className="shrink-0 space-y-3">{header}</div><div className={wizard?"erp-step-body min-h-0 flex-1":"min-h-0 flex-1 overflow-auto space-y-3"}>{children}</div></section>;
}
