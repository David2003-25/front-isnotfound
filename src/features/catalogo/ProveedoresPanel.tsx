import { useState } from 'react';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { Button } from '../../components/ui/Button';
import { QueryState } from '../../components/ui/QueryState';
import { DataTable } from '../../components/data/DataTable';
import { precioDocumento } from '../../components/comercial/formatoDocumento';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { useResource } from '../../hooks/useResource';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { catalogoService } from '../../services/catalogoService';
import { InlineEstadoRegistro, InlineProductoForm, type ProductoPanelActions } from './InlineProductoForm';
import type { Producto, AsociacionProveedor, ProveedorOpcion } from '../../types/catalogo';

const base = '/api/producto-proveedor';
const currencies = ['PEN', 'USD'].map(value => ({ value, label: value }));

function AsociacionForm({ producto, row, existing, onCancel, onSaved, onDirtyChange, onBusyChange }: {
  producto: Producto;
  row: AsociacionProveedor | null;
  existing: AsociacionProveedor[];
  onCancel: () => void;
  onSaved: () => void;
} & Pick<ProductoPanelActions, 'onDirtyChange' | 'onBusyChange'>) {
  const providers = useResource<ProveedorOpcion[]>(row ? null : '/api/proveedor/listarActivos');
  const initial = { proveedorId: '', codigo: row?.codigoProveedor ?? '', precio: String(row?.precioReferencial ?? ''), moneda: row?.moneda ?? 'PEN' };
  const [values, setValues] = useState(initial);
  const associated = new Set(existing.map(association => association.proveedorId));
  const available = (providers.data ?? []).filter(provider => provider.estado && !associated.has(provider.id));

  function change(key: keyof typeof values, value: string) {
    const next = { ...values, [key]: value };
    setValues(next);
    onDirtyChange(next.proveedorId !== initial.proveedorId || next.codigo !== initial.codigo || next.precio !== initial.precio || next.moneda !== initial.moneda);
  }

  function save() {
    if (!row && !available.some(provider => provider.id === values.proveedorId)) throw new Error('Selecciona un proveedor disponible.');
    const precioReferencial = values.precio === '' ? null : Number(values.precio);
    if (precioReferencial !== null && (!Number.isFinite(precioReferencial) || precioReferencial < 0)) {
      throw new Error('Ingresa un precio referencial válido.');
    }

    const fields = { codigoProveedor: values.codigo.trim(), precioReferencial, moneda: values.moneda };
    return row
      ? catalogoService.guardar(base, { id: row.id, ...fields }, row.id)
      : catalogoService.asociar({ productoId: producto.id, proveedorId: values.proveedorId, ...fields });
  }

  return (
    <InlineProductoForm
      title={row ? 'Editar condiciones' : 'Asociar proveedor'}
      submitText={row ? 'Guardar cambios' : 'Asociar proveedor'}
      onCancel={onCancel}
      onSave={save}
      onSaved={onSaved}
      onBusyChange={onBusyChange}
    >
      <ModalFormSection title="Proveedor" columns={1}>
        {row ? (
          <p className="break-words text-sm font-medium">{row.proveedorRazonSocial}</p>
        ) : (
          <>
            <QueryState {...providers} />
            <UnderlineSelect
              label="Proveedor"
              required
              disabled={providers.loading || !!providers.error}
              value={values.proveedorId}
              onChange={e => change('proveedorId', e.target.value)}
              options={[
                { value: '', label: 'Seleccionar proveedor' },
                ...available.map(provider => ({ value: provider.id, label: provider.razonSocial + ' · ' + provider.numeroDocumento })),
              ]}
            />
          </>
        )}
      </ModalFormSection>
      <ModalFormSection title="Condiciones comerciales">
        <UnderlineInput label="Código del proveedor (opcional)" maxLength={50} value={values.codigo} onChange={e => change('codigo', e.target.value)} />
        <UnderlineInput
          label="Precio referencial (opcional)"
          type="number"
          min="0"
          step="0.0001"
          value={values.precio}
          onChange={e => change('precio', e.target.value)}
        />
        <UnderlineSelect label="Moneda" value={values.moneda} onChange={e => change('moneda', e.target.value)} options={currencies} />
      </ModalFormSection>
    </InlineProductoForm>
  );
}

export function ProveedoresPanel({ producto, requestAction, onDirtyChange, onBusyChange }: { producto: Producto } & ProductoPanelActions) {
  const resource = useResource<AsociacionProveedor[]>(base + '/listarPorProducto/' + producto.id);
  const [form, setForm] = useState<AsociacionProveedor | null | undefined>(undefined);
  const estado = useEstadoRegistro((id, activo) => catalogoService.estado(base, id, activo), resource.reload);

  function closeForm() {
    setForm(undefined);
    onDirtyChange(false);
  }

  if (form !== undefined) {
    return (
      <AsociacionForm
        producto={producto}
        row={form}
        existing={resource.data ?? []}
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
        <p className="text-sm text-slate-600">Proveedores asociados al producto.</p>
        <Button type="button" disabled={!producto.estado || resource.loading || !!resource.error} onClick={() => setForm(null)}>
          Asociar proveedor
        </Button>
      </div>
      <QueryState {...resource} />
      {!resource.loading && !resource.error && (
        <DataTable rows={resource.data ?? []} columns={[
          { key: 'proveedor', label: 'Proveedor', render: row => row.proveedorRazonSocial },
          { key: 'codigo', label: 'Código proveedor', render: row => row.codigoProveedor || '—' },
          { key: 'precio', label: 'Precio referencial', align: 'number', render: row => precioDocumento(row.precioReferencial, row.moneda) },
          { key: 'estado', label: 'Estado', render: row => <StatusBadge active={row.estado} /> },
          { key: 'acciones', label: '', render: row => (
            <TableActions active={row.estado} onEdit={() => setForm(row)} onToggle={() => estado.setTarget(row)} />
          ) },
        ]} />
      )}
    </div>
  );
}
