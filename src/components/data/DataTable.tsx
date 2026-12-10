import type { ReactNode } from 'react';
import { partesFechaDocumento } from '../comercial/formatoDocumento';

export interface Column<T> {
  key: string;
  label: string;
  render: (row: T) => ReactNode;
  align?: 'number' | 'actions';
}

export function TableSurface({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white [scrollbar-width:thin] ${className}`}>
    {children}
  </div>;
}

const alignment = (column: { label: string; align?: Column<unknown>['align'] }) =>
  column.align === 'actions' || !column.label ? 'w-px whitespace-nowrap text-right'
    : column.align === 'number' ? 'whitespace-nowrap text-right tabular-nums' : 'text-left';

export function DataTable<T extends { id: string | number }>({ rows, columns, label, empty = 'No se encontraron registros.' }: {
  rows: readonly T[];
  columns: readonly Column<T>[];
  label?: string;
  empty?: string;
}) {
  return <TableSurface>
    <table className="w-full text-left text-[13px]" aria-label={label}>
      <thead className="bg-slate-50 text-xs text-slate-600"><tr>
        {columns.map(column => <th key={column.key} scope="col" className={`px-2 py-2.5 font-semibold sm:px-4 ${alignment(column)}`}>
          {column.label || <span className="sr-only">Acciones</span>}
        </th>)}
      </tr></thead>
      <tbody className="divide-y divide-slate-100">
        {rows.map(row => <tr key={row.id} className="hover:bg-slate-50/70 focus-within:bg-slate-50/70">
          {columns.map((column, index) => <td key={column.key}
            className={`px-2 py-2 text-slate-800 sm:px-4 ${alignment(column)} ${index === 0 ? 'font-medium' : ''}`}>
            {column.render(row)}
          </td>)}
        </tr>)}
      </tbody>
    </table>
    {!rows.length && <p className="p-6 text-center text-sm text-slate-500">{empty}</p>}
  </TableSurface>;
}

export function CellLines({ main, secondary, nowrap = false }: { main: ReactNode; secondary?: ReactNode; nowrap?: boolean }) {
  return <div className={`min-w-0 space-y-0.5 ${nowrap ? 'whitespace-nowrap' : 'wrap-anywhere'}`}>
    <div className="font-medium text-slate-900">{main}</div>
    {secondary != null && secondary !== '' && <div className="text-xs font-normal text-slate-600">{secondary}</div>}
  </div>;
}

export function DateCell({ value }: { value?: string | null }) {
  const parts = partesFechaDocumento(value);
  return <CellLines main={parts?.date ?? '—'} secondary={parts?.time.slice(0, 5)} nowrap/>;
}
