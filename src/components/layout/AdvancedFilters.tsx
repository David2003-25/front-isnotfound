import { useRef, type ReactNode } from 'react';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import { FilterStyleContext } from './FilterBar';

export function AdvancedFilters({ children, count = 0, onOpen }: {
  children: ReactNode;
  count?: number;
  onOpen?: () => void;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  return (
    <details ref={ref} className="relative shrink-0" onToggle={event => {
      if (event.currentTarget.open) onOpen?.();
    }}>
      <summary className="erp-filter-control flex cursor-pointer list-none items-center gap-2 px-3">
        <SlidersHorizontal size={15} />
        Más filtros
        {count > 0 && <span className="rounded-full bg-slate-200 px-2">{count}</span>}
        <ChevronDown size={14} className="text-slate-500" />
      </summary>
      <div className="absolute right-0 z-30 mt-1 w-72 max-w-[85vw] max-h-[55dvh] overflow-y-auto space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-lg">
        <FilterStyleContext.Provider value={false}>{children}</FilterStyleContext.Provider>
        <div className="flex justify-end">
          <button type="button" className="rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-slate-50" onClick={() => {
            if (ref.current) ref.current.open = false;
          }}>Cerrar</button>
        </div>
      </div>
    </details>
  );
}

export function optionsFrom(values: (string | null | undefined)[], label: string) {
  const uniqueValues = [...new Set(values.filter((value): value is string => !!value))];
  return [{ value: '', label }, ...uniqueValues.sort((a, b) => a.localeCompare(b, 'es')).map(value => ({ value, label: value }))];
}
