import { Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Moneda } from '../../types/comercial';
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
    <div className="overflow-x-auto [scrollbar-width:thin]">
      <table className="w-full min-w-[415px] table-fixed text-left text-xs">
        <colgroup>
          <col className="w-[29%]"/><col className="w-[14%]"/><col className="w-[16%]"/>
          <col className="w-[15%]"/><col className="w-[18%]"/><col className="w-[8%]"/>
        </colgroup>
        <thead className="border-b border-slate-200 text-slate-500">
          <tr>
            <th scope="col" className="px-2 py-2 font-medium">Producto</th>
            <th scope="col" className="px-2 py-2 font-medium">Cantidad</th>
            <th scope="col" className="px-2 py-2 font-medium">{includeTax ? 'Precio unit. sin IGV' : 'Precio unit.'}</th>
            <th scope="col" className="px-2 py-2 font-medium">Descuento</th>
            <th scope="col" className="px-2 py-2 font-medium">Total</th>
            <th scope="col"><span className="sr-only">Acciones</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200">{rows.map(item => <tr key={item.id}>
          <td className="px-2 py-3">
            <p className="break-words font-semibold">{item.nombre}</p>
            <div className="text-slate-500">{item.description}</div>
          </td>
          {editFields.map(({ key, label, step }) => <td key={key} className="px-2 py-2">
            <DocumentInput aria-label={`${label}: ${item.nombre}`} type="number" min={key === 'cantidad' ? '0.001' : '0'}
              step={step} value={item[key]} onChange={event => onChange(item.id, key, event.target.value)}/>
          </td>)}
          <td className="break-words px-2 font-semibold tabular-nums">{importeDocumento(item.total, moneda)}</td>
          <td className="text-right"><Button type="button" variant="ghost" size="sm" aria-label={`Quitar ${item.nombre}`} onClick={() => onRemove(item.id)}>
            <Trash2 size={15}/>
          </Button></td>
        </tr>)}</tbody>
      </table>
    </div>
    <p className="text-xs text-slate-500">{rows.length} {rows.length === 1 ? 'producto agregado' : 'productos agregados'}</p>
  </>;
}
