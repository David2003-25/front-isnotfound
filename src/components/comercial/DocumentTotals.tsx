import type { ReactNode } from 'react';
import type { Moneda } from '../../types/comercial';
import { Button } from '../ui/Button';
import { importeDocumento } from './formatoDocumento';

type Amount = number | bigint | null;

export function DocumentTotals({ title, moneda, subtotal, descuento, total, igv, vigente, children }: {
  title: string;
  moneda: Moneda;
  subtotal: Amount;
  descuento: Amount;
  total: Amount;
  igv?: Amount;
  vigente?: number;
  children?: ReactNode;
}) {
  const rows = [
    { label: 'Subtotal', value: subtotal },
    { label: igv === undefined ? 'Descuentos' : 'Descuento', value: descuento },
  ];
  if (igv !== undefined) rows.push({ label: 'IGV', value: igv });

  return <div className="space-y-3">
    <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
    <dl className="space-y-3">
      {rows.map(({ label, value }) => <div key={label}>
        <dt className="text-xs text-slate-500">{label}</dt>
        <dd className="break-words text-sm font-medium tabular-nums">{importeDocumento(value, moneda)}</dd>
      </div>)}
      <div className="border-t border-slate-200 pt-3">
        <dt className="text-xs text-slate-500">{vigente === undefined ? 'Importe total' : 'Importe original'}</dt>
        <dd className={`mt-1 break-words font-semibold tabular-nums ${vigente === undefined ? 'text-2xl text-[#0058bc]' : 'text-lg text-slate-900'}`}>
          {importeDocumento(total, moneda)}
        </dd>
      </div>
      {vigente !== undefined && <div>
        <dt className="text-xs text-slate-500">Importe vigente</dt>
        <dd className="mt-1 break-words text-2xl font-semibold tabular-nums text-[#0058bc]">{importeDocumento(vigente, moneda)}</dd>
      </div>}
    </dl>
    {children && <div className="space-y-2 border-t border-slate-200 pt-3">{children}</div>}
  </div>;
}

export function DocumentFormActions({ ready, busy, onContinue, onCancel }: {
  ready: boolean; busy: boolean; onContinue: () => void; onCancel: () => void;
}) {
  return <>
    <Button type="button" className="w-full break-words" disabled={!ready || busy} onClick={onContinue}>Continuar</Button>
    <Button type="button" className="w-full break-words" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button>
  </>;
}
