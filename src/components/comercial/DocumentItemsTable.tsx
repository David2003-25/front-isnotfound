import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Moneda } from '../../types/comercial';
import { TableSurface } from '../data/DataTable';
import { Button } from '../ui/Button';
import { DocumentInput } from './DocumentField';
import { importeDocumento } from './formatoDocumento';

const editFields = [
  { key: 'cantidad', label: 'Cantidad', step: '0.001' },
  { key: 'precioUnitario', label: 'Precio unitario', step: '0.0001' },
  { key: 'descuento', label: 'Descuento', step: '0.01' },
] as const;
type ItemField = typeof editFields[number]['key'];
interface EditableLine {
  id: string;
  nombre: string;
  description: ReactNode;
  cantidad: string;
  precioUnitario: string;
  descuento: string;
  total: bigint | null;
}

export function DocumentItemsTable({ rows, moneda, onChange, onRemove, empty, includeTax = false }: {
  rows: EditableLine[];
  moneda: Moneda;
  onChange: (id: string, field: ItemField, value: string) => void;
  onRemove: (id: string) => void;
  empty: string;
  includeTax?: boolean;
}) {
  if (!rows.length) return <p className="py-8 text-center text-sm text-slate-500">{empty}</p>;

  return <>
    <TableSurface>
      <table className="w-full min-w-[415px] table-fixed text-left text-xs">
        <colgroup>
          <col className="w-[29%]"/><col className="w-[14%]"/><col className="w-[16%]"/>
          <col className="w-[15%]"/><col className="w-[18%]"/><col className="w-[8%]"/>
        </colgroup>
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            <th scope="col" className="px-2 py-2 font-semibold">Producto</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">Cantidad</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">{includeTax ? 'Precio unit. sin IGV' : 'Precio unit.'}</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">Descuento</th>
            <th scope="col" className="px-2 py-2 text-right font-semibold">Total</th>
            <th scope="col"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">{rows.map(item => <tr key={item.id} className="hover:bg-slate-50/70">
          <td className="px-2 py-2">
            <p className="wrap-anywhere font-medium">{item.nombre}</p>
            <div className="text-slate-500">{item.description}</div>
          </td>
          {editFields.map(({ key, label, step }) => <td key={key} className="px-2 py-2">
            <DocumentInput aria-label={`${label}: ${item.nombre}`} className="text-right tabular-nums" type="number" min={key === 'cantidad' ? '0.001' : '0'}
              step={step} value={item[key]} onChange={event => onChange(item.id, key, event.target.value)}/>
          </td>)}
          <td className="wrap-anywhere px-2 text-right font-semibold tabular-nums">{importeDocumento(item.total, moneda)}</td>
          <td className="text-right"><Button type="button" variant="ghost" size="sm" aria-label={`Quitar ${item.nombre}`} onClick={() => onRemove(item.id)}>
            <Trash2 size={15}/>
          </Button></td>
        </tr>)}</tbody>
      </table>
    </TableSurface>
    <p className="text-xs text-slate-500">{rows.length} {rows.length === 1 ? 'producto agregado' : 'productos agregados'}</p>
  </>;
}
