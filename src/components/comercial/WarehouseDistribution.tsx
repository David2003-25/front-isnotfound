import type { Distribucion } from '../../types/compras';
import { Button } from '../ui/Button';
import { DocumentInput, DocumentSelect } from './DocumentField';
import { distributionAmounts, type AlmacenDistribucion } from './distribucionAlmacen';
import { cantidadDistribuida } from './formatoDocumento';

export function WarehouseDistribution({ name, code, quantity, unit, rows, warehouses, onChange }: {
  name: string;
  code: string;
  quantity: string;
  unit: string;
  rows: Distribucion[];
  warehouses: AlmacenDistribucion[];
  onChange: (rows: Distribucion[]) => void;
}) {
  const { received, assigned, difference } = distributionAmounts(quantity, rows);

  function update(index: number, field: keyof Distribucion, value: string) {
    onChange(rows.map((row, position) => position === index ? { ...row, [field]: value } : row));
  }

  return <div className="space-y-3">
    <div>
      <p className="break-words text-sm font-semibold">{name}</p>
      <p className="text-xs text-slate-500">{code} · {unit}</p>
    </div>
    <dl className="flex flex-wrap gap-x-5 gap-y-2 rounded-lg border border-slate-200 p-3 text-xs">
      <div><dt className="text-slate-500">Recibida</dt><dd>{received === null ? '—' : cantidadDistribuida(received)}</dd></div>
      <div><dt className="text-slate-500">Distribuida</dt><dd>{cantidadDistribuida(assigned)}</dd></div>
      <div>
        <dt className="text-slate-500">{difference !== null && difference < 0n ? 'Excedente' : 'Pendiente'}</dt>
        <dd>{difference === null ? '—' : cantidadDistribuida(difference < 0n ? -difference : difference)}</dd>
      </div>
    </dl>
    {rows.map((row, index) => <div key={index} className="grid items-end gap-2 border-b border-slate-100 pb-2 sm:grid-cols-[minmax(0,1fr)_100px_auto]">
      <DocumentSelect label="Almacén" value={row.almacenId} onChange={event => update(index, 'almacenId', event.target.value)}
        options={[{ value: '', label: 'Seleccionar almacén' }, ...warehouses
          .filter(w => w.id === row.almacenId || !rows.some(other => other.almacenId === w.id))
          .map(w => ({ value: w.id, label: w.label }))]}/>
      <DocumentInput label="Cantidad" type="number" min="0.001" step="0.001" value={row.cantidad} onChange={event => update(index, 'cantidad', event.target.value)}/>
      <Button type="button" variant="outline" size="sm" onClick={() => onChange(rows.filter((_, position) => position !== index))}>Quitar</Button>
    </div>)}
    <Button type="button" variant="outline" size="sm" disabled={rows.length >= warehouses.length}
      onClick={() => onChange([...rows, { almacenId: '', cantidad: '' }])}>Agregar almacén</Button>
    {!warehouses.length && <p className="text-xs text-rose-600">No hay almacenes activos de tu sucursal disponibles.</p>}
  </div>;
}
