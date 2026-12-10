import type { ReactNode } from 'react';
import { ClipboardList } from 'lucide-react';
import { Button } from '../ui/Button';
import type { Column } from './DataTable';
import { EmptyRecords } from './EmptyRecords';

export function RecordCards<T extends { id: string | number }>({
  rows, columns, primary, variant = 'record', onDetail, detailLabel = 'Ver detalle', avatar,
}: {
  rows: T[]; columns: Column<T>[]; primary?: string; variant?: 'record' | 'stock' | 'audit';
  onDetail?: (row: T) => void; detailLabel?: string; avatar?: (row: T) => ReactNode;
}) {
  if (!rows.length) return <EmptyRecords/>;
  const main = columns.find(column => column.key === primary) ?? columns[0];
  const status = columns.find(column => column.key === 'estado');
  const actions = columns.filter(column => !column.label);
  const fields = columns.filter(column => column !== main && column !== status && column.label);
  const stock = variant === 'stock';

  return <div className="space-y-2">{rows.map(row => <article key={row.id}
    className="rounded-xl border border-slate-200 bg-white px-4 py-3 hover:bg-slate-50/70">
    <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">
      {avatar?.(row)}
      {variant === 'audit' && <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#F4F6FC] text-slate-500">
        <ClipboardList size={19} aria-hidden="true"/>
      </span>}
      <div className="min-w-0 flex-1 basis-1/2 sm:basis-auto">
        <div className="wrap-anywhere text-sm font-medium text-slate-900">{main?.render(row)}</div>
        {!stock && <div className="mt-1 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-600">
          {fields.map(column => <div key={column.key} className="flex min-w-0 flex-wrap items-center gap-1">
            <span>{column.label}:</span><div className="min-w-0 wrap-anywhere">{column.render(row)}</div>
          </div>)}
        </div>}
      </div>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        {status?.render(row)}
        {onDetail && <Button type="button" size="sm" variant="outlinePrimary" onClick={() => onDetail(row)}>{detailLabel}</Button>}
        {actions.map(column => <div key={column.key}>{column.render(row)}</div>)}
      </div>
    </div>
    {stock && <div className="mt-3 flex flex-wrap justify-between gap-3 border-t border-slate-100 pt-3">
      {fields.map(column => <div key={column.key} className="min-w-20 flex-1 text-center">
        <div className="text-xs text-slate-600">{column.label}</div>
        <div className={`mt-1 text-lg font-semibold tabular-nums ${column.key === 'd' ? 'text-emerald-700' : 'text-slate-800'}`}>
          {column.render(row)}
        </div>
      </div>)}
    </div>}
  </article>)}</div>;
}
