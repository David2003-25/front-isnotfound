import { presentacionEstado, type DominioEstado } from './estados';

const styles = {
  green: ['text-emerald-700', 'bg-emerald-600'],
  gray: ['text-slate-600', 'bg-slate-500'],
  blue: ['text-[#0058bc]', 'bg-[#0058bc]'],
  red: ['text-red-700', 'bg-red-700'],
  amber: ['text-amber-800', 'bg-amber-600'],
};

export function StatusBadge(props: { active: boolean } | { domain: DominioEstado; code: string | null | undefined }) {
  const state = 'active' in props
    ? props.active ? { label: 'Activo', tone: 'green' as const } : { label: 'Inactivo', tone: 'gray' as const }
    : presentacionEstado(props.domain, props.code);
  const [text, background] = styles[state.tone];
  return <span className={`inline-flex items-baseline gap-1.5 text-xs font-medium ${text}`}>
    <span aria-hidden="true" className={`relative -top-px size-1.5 shrink-0 rounded-full ${background}`}/>
    {state.label}
  </span>;
}
