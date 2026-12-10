import { useId, useState } from 'react';
import { parseQuantity } from '../../components/comercial/calculoImportes';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { QueryState } from '../../components/ui/QueryState';
import { useResource } from '../../hooks/useResource';
import { httpClient } from '../../services/httpClient';
import type { OpcionAlmacen } from '../../types/compras';
import type { Producto } from '../../types/catalogo';
import type { DetalleLogistica, Devolucion } from '../../types/logistica';
import { options } from '../ventas/opciones';
import { emptyEvaluation, evaluationError, evaluationPayload, warehouseLabel, type EvaluationValues } from './logisticaFormulario';
import { MovementProduct, MovementTable, tableNumber } from './MovimientoFields';

type FormProps = { onClose: () => void; onSaved: () => void };

export function AjusteForm({ onClose, onSaved }: FormProps) {
  const warehouses = useResource<OpcionAlmacen[]>('/api/almacen/listarActivos');
  const products = useResource<Producto[]>('/api/producto/listarActivos');
  const [warehouse, setWarehouse] = useState('');
  const [product, setProduct] = useState('');
  const [type, setType] = useState('EN');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [description, setDescription] = useState('');
  const quantityErrorId = useId();
  const quantityValid = (parseQuantity(quantity) ?? 0n) > 0n;
  const invalidQuantity = !!quantity && !quantityValid;
  const dirty = !!(warehouse || product || quantity || reason || description) || type !== 'EN';

  async function save() {
    if (!warehouse || !product || !quantityValid || !reason.trim()) throw new Error('Completa almacén, producto, cantidad y motivo.');
    await httpClient('/api/inventario/ajuste', { method: 'POST', data: {
      almacenId: warehouse, productoId: product, tipo: type, cantidad: quantity, motivo: reason, descripcion: description || null,
    }});
  }

  return <RecordFormDialog compact maxWidth="3xl" guardNavigation title="Nuevo ajuste" submitText="Registrar ajuste" dirty={dirty}
    onClose={onClose} onSaved={onSaved} onSave={save} canSubmit={!!warehouses.data?.length && !!products.data?.length}>
    <QueryState {...warehouses}/><QueryState {...products}/>
    <ModalFormSection compact title="Información del ajuste">
      <UnderlineSelect required label="Almacén" options={options(warehouses.data ?? [], warehouseLabel)} value={warehouse}
        disabled={warehouses.loading || !!warehouses.error} onChange={e => setWarehouse(e.target.value)}/>
      <UnderlineSelect required label="Producto" options={options(products.data ?? [], item => `${item.codigoProducto} — ${item.nombre}`)} value={product}
        disabled={products.loading || !!products.error} onChange={e => setProduct(e.target.value)}/>
      {warehouses.data?.length === 0 && <p className="col-span-full text-xs text-slate-600">No hay almacenes activos.</p>}
      {products.data?.length === 0 && <p className="col-span-full text-xs text-slate-600">No hay productos activos.</p>}
      <UnderlineSelect required label="Tipo de ajuste" value={type}
        options={[{ value: 'EN', label: 'Entrada' }, { value: 'SA', label: 'Salida' }]} onChange={e => setType(e.target.value)}/>
      <div>
        <UnderlineInput required label="Cantidad (unidad base)" type="number" min="0.001" step="0.001" inputMode="decimal" placeholder="0.000"
          value={quantity} aria-invalid={invalidQuantity} aria-describedby={invalidQuantity ? quantityErrorId : undefined}
          onChange={e => setQuantity(e.target.value)}/>
        {invalidQuantity && <p id={quantityErrorId} className="mt-1 text-xs text-rose-700" role="status">Ingresa una cantidad positiva de hasta tres decimales.</p>}
      </div>
    </ModalFormSection>
    <ModalFormSection compact columns={1} title="Motivo del ajuste">
      <UnderlineInput required maxLength={100} label="Motivo" value={reason} onChange={e => setReason(e.target.value)}/>
      <UnderlineInput maxLength={255} label="Descripción (opcional)" value={description} onChange={e => setDescription(e.target.value)}/>
      <p className="text-xs text-slate-600">El ajuste modifica el stock físico de forma definitiva.</p>
    </ModalFormSection>
  </RecordFormDialog>;
}

function EvaluationRow({ row, values, update }: {
  row: DetalleLogistica; values: EvaluationValues; update: (key: keyof EvaluationValues, value: string) => void;
}) {
  const errorId = useId();
  const error = evaluationError(row, values);
  return <tr>
    <td className="px-2 py-1.5"><MovementProduct name={row.nombreProducto} code={row.codigoProducto} unit={row.unidadMedida}/></td>
    <td className={tableNumber}>{row.cantidadRecibida}</td>
    {(['apta', 'baja'] as const).map((key, index) => <td key={key} className={`${tableNumber} w-[16%]`}>
      <UnderlineInput type="number" min="0" step="0.001" inputMode="decimal" className="min-w-[56px] text-right tabular-nums"
        aria-label={`${index === 0 ? 'Apta' : 'Baja'} de ${row.nombreProducto}`} aria-invalid={!!error}
        aria-describedby={error ? errorId : undefined} value={values[key]} onChange={e => update(key, e.target.value)}/>
    </td>)}
    <td className="w-[30%] px-2 py-1.5">
      <UnderlineInput aria-label={`Observación de ${row.nombreProducto}`} className="min-w-[92px]" value={values.obs} onChange={e => update('obs', e.target.value)}/>
      {error && <p id={errorId} className="mt-1 text-xs text-rose-700" role="status">{error}</p>}
    </td>
  </tr>;
}

export function EvaluacionForm({ record, onClose, onSaved }: FormProps & { record: Devolucion }) {
  const rows = record.detalles.filter(item => !item.fechaEvaluacion);
  const [values, setValues] = useState<Record<string, EvaluationValues>>({});
  const dirty = Object.values(values).some(value => !!(value.apta || value.baja || value.obs));

  function save() {
    const data = evaluationPayload(rows, values);
    return httpClient(`/api/devolucion/evaluar/${encodeURIComponent(record.id)}`, { method: 'PATCH', data });
  }

  return <RecordFormDialog compact maxWidth="3xl" guardNavigation title="Evaluar devolución" description={`${record.numeroCompleto} · ${record.almacenCodigo}`}
    submitText="Guardar evaluación" showRequiredLegend={false} canSubmit={rows.length > 0} dirty={dirty} onClose={onClose} onSaved={onSaved} onSave={save}>
    {rows.length ? <MovementTable label="Productos pendientes de evaluación" headings={[
      { label: 'Producto' }, { label: 'Recibida', numeric: true }, { label: 'Apta', numeric: true }, { label: 'Baja', numeric: true }, { label: 'Observación' },
    ]}>
      {rows.map(row => <EvaluationRow key={row.id} row={row} values={values[row.id] ?? emptyEvaluation}
        update={(key, value) => setValues(current => ({ ...current, [row.id]: { ...(current[row.id] ?? emptyEvaluation), [key]: value } }))}/>)}
    </MovementTable> : <p className="text-[13px] text-slate-600">No hay productos pendientes de evaluación.</p>}
    {!!rows.length && <p className="text-xs leading-relaxed text-slate-600">Apta + baja debe ser igual a la cantidad recibida.<br/>Deja ambos campos vacíos para posponer un detalle.</p>}
  </RecordFormDialog>;
}
