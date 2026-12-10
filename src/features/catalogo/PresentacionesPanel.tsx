import { useState } from 'react';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { Button } from '../../components/ui/Button';
import { QueryState } from '../../components/ui/QueryState';
import { DataTable } from '../../components/data/DataTable';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { useResource } from '../../hooks/useResource';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { catalogoService } from '../../services/catalogoService';
import { InlineEstadoRegistro, InlineProductoForm, type ProductoPanelActions } from './InlineProductoForm';
import type { Producto, Presentacion } from '../../types/catalogo';

const base = '/api/producto/presentaciones';

function PresentacionForm({ producto, row, onCancel, onSaved, onDirtyChange, onBusyChange }: {
  producto: Producto;
  row: Presentacion | null;
  onCancel: () => void;
  onSaved: () => void;
} & Pick<ProductoPanelActions, 'onDirtyChange' | 'onBusyChange'>) {
  const initial = { nombre: row?.nombre ?? '', cantidad: String(row?.cantidadPresentacion ?? '') };
  const [values, setValues] = useState(initial);

  function change(key: keyof typeof values, value: string) {
    const next = { ...values, [key]: value };
    setValues(next);
    onDirtyChange(next.nombre !== initial.nombre || next.cantidad !== initial.cantidad);
  }

  function save() {
    const nombre = values.nombre.trim();
    const cantidad = Number(values.cantidad);
    if (!nombre || !Number.isFinite(cantidad) || cantidad <= 0) throw new Error('Ingresa nombre y equivalencia válida.');

    return catalogoService.guardar(
      base,
      row ? { id: row.id, nombre } : { productoId: producto.id, nombre, cantidadPresentacion: cantidad },
      row?.id,
    );
  }

  return (
    <InlineProductoForm
      title={row ? 'Editar presentación' : 'Nueva presentación'}
      submitText={row ? 'Guardar cambios' : 'Registrar presentación'}
      onCancel={onCancel}
      onSave={save}
      onSaved={onSaved}
      onBusyChange={onBusyChange}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <UnderlineInput label="Nombre" value={values.nombre} required maxLength={100} onChange={e => change('nombre', e.target.value)} />
        <UnderlineInput
          label={'Equivalencia en ' + producto.unidadMedidaNombre}
          type="number"
          min="0.001"
          step="0.001"
          required
          disabled={!!row}
          value={values.cantidad}
          onChange={e => change('cantidad', e.target.value)}
        />
      </div>
      <p className="text-xs text-slate-500">Las presentaciones son informativas y no modifican el inventario.</p>
    </InlineProductoForm>
  );
}

export function PresentacionesPanel({ producto, requestAction, onDirtyChange, onBusyChange }: { producto: Producto } & ProductoPanelActions) {
  const resource = useResource<Presentacion[]>('/api/producto/' + producto.id + '/presentaciones?soloActivas=false');
  const [form, setForm] = useState<Presentacion | null | undefined>(undefined);
  const estado = useEstadoRegistro((id, activo) => catalogoService.estado(base, id, activo), resource.reload);

  function closeForm() {
    setForm(undefined);
    onDirtyChange(false);
  }

  if (form !== undefined) {
    return (
      <PresentacionForm
        producto={producto}
        row={form}
        onCancel={() => requestAction(closeForm)}
        onSaved={() => { resource.reload(); closeForm(); }}
        onDirtyChange={onDirtyChange}
        onBusyChange={onBusyChange}
      />
    );
  }

  if (estado.target) {
    return (
      <InlineEstadoRegistro
        active={estado.target.estado}
        busy={estado.busy}
        onCancel={() => estado.setTarget(null)}
        onConfirm={estado.confirm}
        onBusyChange={onBusyChange}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-slate-600">Equivalencias comerciales en la unidad base.</p>
        <Button type="button" onClick={() => setForm(null)} disabled={!producto.estado}>Nueva presentación</Button>
      </div>
      <QueryState {...resource} />
      {!resource.loading && !resource.error && (
        <DataTable rows={resource.data ?? []} columns={[
          { key: 'nombre', label: 'Presentación', render: row => row.nombre },
          { key: 'cantidad', label: 'Equivalencia', align: 'number', render: row => row.cantidadPresentacion + ' ' + producto.unidadMedidaNombre },
          { key: 'estado', label: 'Estado', render: row => <StatusBadge active={row.estado} /> },
          { key: 'acciones', label: '', render: row => (
            <TableActions active={row.estado} onEdit={() => setForm(row)} onToggle={() => estado.setTarget(row)} />
          ) },
        ]} />
      )}
    </div>
  );
}
