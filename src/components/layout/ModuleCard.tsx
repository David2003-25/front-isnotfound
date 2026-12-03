import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface ModuleCardProps {
  title: string;
  description: string;
  to: string;
  icon: LucideIcon;
  disabled?: boolean;
}

export function ModuleCard({ title, description, to, icon: Icon, disabled = false }: ModuleCardProps) {
  const content = <>
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/5 text-primary">
          <Icon size={21} strokeWidth={1.75} aria-hidden="true" />
        </span>
        <h2 className="min-w-0 text-base font-semibold text-on-surface wrap-anywhere">{title}</h2>
      </div>
      <p className="text-[13px] leading-relaxed text-on-surface-variant wrap-anywhere">{description}</p>
    </>;
  const base = 'flex min-h-29 min-w-0 flex-col gap-2.5 rounded-xl border border-outline-variant/40 bg-white p-4.5';
  return disabled ? <div aria-disabled="true" className={`${base} opacity-60`}>{content}<p className="text-xs text-on-surface-variant">Próximamente</p></div> : <Link to={to} className={`${base} transition-colors hover:border-primary/50 hover:bg-surface-container-low/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary`}>{content}</Link>;
}
