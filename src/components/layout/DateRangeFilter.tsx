import { useId, useRef, useState } from 'react';
import { CalendarDays, ChevronDown } from 'lucide-react';
import { finDeMes, hoyLima, indiceDiaSemana, inicioDeMes, sumarDias, sumarMeses } from '../../utils/fechas';
import { DatePicker } from '../forms/DatePicker';

const presets = [
  ['', 'Todas'], ['today', 'Hoy'], ['week', 'Esta semana'], ['month', 'Este mes'], ['previous', 'Mes anterior'],
] as const;

export function DateRangeFilter({ desde, hasta, onDesde, onHasta }: {
  desde: string;
  hasta: string;
  onDesde: (value: string) => void;
  onHasta: (value: string) => void;
}) {
  const id = useId();
  const ref = useRef<HTMLDetailsElement>(null);
  const [presetVersion, setPresetVersion] = useState(0);

  function preset(period: (typeof presets)[number][0]) {
    setPresetVersion(version => version + 1);
    const today = hoyLima();
    if (!period) {
      onDesde('');
      onHasta('');
    } else if (period === 'week') {
      const monday = sumarDias(today, -indiceDiaSemana(today));
      onDesde(monday);
      onHasta(sumarDias(monday, 6));
    } else if (period === 'month' || period === 'previous') {
      const month = period === 'month' ? today : sumarMeses(today, -1);
      onDesde(inicioDeMes(month));
      onHasta(finDeMes(month));
    } else {
      onDesde(today);
      onHasta(today);
    }
  }

  return <details ref={ref} className="relative shrink-0">
    <summary className="erp-filter-control flex cursor-pointer list-none items-center gap-2 px-3">
      <CalendarDays size={15}/>{desde || hasta ? 'Periodo aplicado' : 'Periodo'}<ChevronDown size={14} className="text-slate-500"/>
    </summary>
    <div className="absolute right-0 z-30 mt-1 w-72 max-w-[85vw] max-h-[55dvh] space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
      <div className="grid grid-cols-2 gap-1">
        {presets.map(([period, label]) => <button type="button" key={period}
          className="rounded-md bg-slate-50 p-2 text-xs hover:bg-slate-100" onClick={() => preset(period)}>{label}</button>)}
      </div>
      <DatePicker key={`${presetVersion}-from`} id={`${id}-from`} label="Desde" value={desde}
        max={hasta || undefined} onValueChange={onDesde}/>
      <DatePicker key={`${presetVersion}-to`} id={`${id}-to`} label="Hasta" value={hasta}
        min={desde || undefined} onValueChange={onHasta}/>
      <div className="flex justify-end">
        <button type="button" className="rounded-md px-3 py-2 text-sm font-medium text-primary hover:bg-slate-50"
          onClick={() => { if (ref.current) ref.current.open = false; }}>Cerrar</button>
      </div>
    </div>
  </details>;
}
