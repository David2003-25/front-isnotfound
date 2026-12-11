import { useId, type ReactNode } from 'react';
import { Trash2 } from 'lucide-react';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { identificadorInput } from '../../components/forms/identificadorInput';
import { TableSurface } from '../../components/data/DataTable';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { Button } from '../../components/ui/Button';
import { quantityError, transportFields, type MovementRow, type TransportMode, type TransportValues } from './logisticaFormulario';

export const generalGrid = 'grid gap-x-5 gap-y-2 @min-[420px]:grid-cols-2';
export const tableNumber = 'px-2 py-1.5 text-right tabular-nums';
const transportLimits = { transportistaRazonSocial: 200, placaVehiculo: 20, conductorNombre: 150, conductorLicencia: 30 };

export function TransportFields({ mode, onMode, values, onValues }: {
  mode: TransportMode; onMode: (mode: TransportMode) => void; values: TransportValues; onValues: (values: TransportValues) => void;
}) {
  return <div className="grid gap-x-5 gap-y-2 @min-[400px]:grid-cols-2 @min-[520px]:grid-cols-3">
    <UnderlineSelect label="Modalidad de transporte" required value={mode}
      options={[{ value: 'PUBLICO', label: 'Público' }, { value: 'PRIVADO', label: 'Privado' }]}
      onChange={e => onMode(e.target.value === 'PRIVADO' ? 'PRIVADO' : 'PUBLICO')}/>
    {transportFields[mode].map(([key, label]) => {
      const change = (value: string) => onValues({ ...values, [key]: value });
      const props = key === 'transportistaRuc' ? identificadorInput(11, change)
        : key === 'conductorDni' ? identificadorInput(15, change, 8)
          : { maxLength: transportLimits[key], onChange: (event: React.ChangeEvent<HTMLInputElement>) => change(event.target.value) };
      return <UnderlineInput key={key} label={label} required value={values[key] ?? ''} {...props}/>;
    })}
  </div>;
}

export function MovementTable({ label, headings, children, footer, className = '' }: {
  label: string;
  headings: readonly { label: string; numeric?: boolean }[];
  children: ReactNode;
  footer?: ReactNode;
  className?: string;
}) {
  return <TableSurface>
    <table className={`w-full text-left text-[13px] ${className}`} aria-label={label}>
      <thead className="bg-slate-50 text-xs text-slate-600"><tr>
        {headings.map(({ label: title, numeric }) => <th key={title} scope="col"
          className={`${numeric ? tableNumber : 'px-2 py-1.5'} font-semibold`}>{title}</th>)}
      </tr></thead>
      <tbody className="divide-y divide-slate-100 [&>tr:hover]:bg-slate-50/70">{children}</tbody>
      {footer && <tfoot className="border-t border-slate-200 bg-slate-50">{footer}</tfoot>}
    </table>
  </TableSurface>;
}

export function MovementProduct({ name, code, unit }: { name: string; code?: string; unit?: string }) {
  const metadata = [code, unit].filter(Boolean).join(' · ');
  return <div className="min-w-[75px] break-words">
    <p className="font-medium text-slate-900">{name}</p>
    {metadata && <p className="text-xs text-slate-600">{metadata}</p>}
  </div>;
}

function QuantityCell({ row, value, label, optional, onChange }: {
  row: MovementRow; value: string; label: string; optional: boolean; onChange: (value: string) => void;
}) {
  const feedbackId = useId();
  const error = value ? quantityError(value, row.limit, optional) : '';
  return <td className={`${tableNumber} w-32`}>
    <UnderlineInput type="number" min={optional ? '0' : '0.001'} max={row.limit} step="0.001" inputMode="decimal" value={value}
      className="min-w-[70px] text-right tabular-nums" aria-label={`${label} de ${row.name}`}
      aria-invalid={!!error} aria-describedby={error ? feedbackId : undefined} onChange={e => onChange(e.target.value)}/>
    {error && <p id={feedbackId} className="mt-1 text-xs text-rose-700" role="status">{error}</p>}
  </td>;
}

export function MovementQuantities({ label, rows, quantities, limitLabel, quantityLabel, onChange, onRemove }: {
  label: string; rows: MovementRow[]; quantities: Record<string, string>; limitLabel: string; quantityLabel: string;
  onChange: (id: string, value: string) => void; onRemove?: (id: string) => void;
}) {
  return <MovementTable label={label} headings={[
    { label: 'Producto' }, { label: limitLabel, numeric: true }, { label: quantityLabel, numeric: true },
    ...(onRemove ? [{ label: 'Quitar' }] : []),
  ]}>
    {rows.map(row => <tr key={row.id}>
      <td className="px-2 py-1.5"><MovementProduct {...row}/></td>
      <td className={tableNumber}>{row.limit}</td>
      <QuantityCell row={row} value={quantities[row.id] ?? ''} label={quantityLabel} optional={!onRemove} onChange={value => onChange(row.id, value)}/>
      {onRemove && <td className="w-12 text-center"><Button type="button" size="sm" variant="ghost" aria-label={`Quitar ${row.name}`}
        onClick={() => onRemove(row.id)}><Trash2 size={15} aria-hidden="true"/></Button></td>}
    </tr>)}
  </MovementTable>;
}
