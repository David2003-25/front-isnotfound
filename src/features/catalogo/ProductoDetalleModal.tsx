import { useEffect, useRef, useState } from 'react';
import { DataTable } from '../../components/data/DataTable';
import { cantidadDocumento, precioDocumento } from '../../components/comercial/formatoDocumento';
import { DetailField } from '../../components/data/DetailField';
import { StatusBadge } from '../../components/data/StatusBadge';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { ImagePlaceholder } from '../../components/ui/ImagePlaceholder';
import { QueryState } from '../../components/ui/QueryState';
import { Tabs } from '../../components/ui/Tabs';
import { esAfectacionIgv, etiquetaAfectacionIgv } from '../../components/comercial/afectacionIgv';
import { useResource } from '../../hooks/useResource';
import type { Producto, StockAlmacen } from '../../types/catalogo';
import { PresentacionesPanel } from './PresentacionesPanel';
import { ProveedoresPanel } from './ProveedoresPanel';
import { ProductForm } from './ProductForm';

const tabs = [
  'Información general',
  'Presentaciones',
  'Proveedores',
  'Existencias',
] as const;

type Tab = typeof tabs[number];

const tabItems = tabs.map(value => ({
  value,
  label: value,
}));

const scrollClass =
  'min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 ' +
  '[scrollbar-width:thin] ' +
  '[scrollbar-color:#cbd5e1_transparent] ' +
  '[&::-webkit-scrollbar]:w-1.5 ' +
  '[&::-webkit-scrollbar-track]:bg-transparent ' +
  '[&::-webkit-scrollbar-thumb]:rounded-full ' +
  '[&::-webkit-scrollbar-thumb]:bg-slate-300 ' +
  '[&::-webkit-scrollbar-thumb:hover]:bg-slate-400';

// Información general del producto
function InformacionGeneral({
  producto,
  price,
}: {
  producto: Producto;
  price: string;
}) {
  return (
    <div className="space-y-5">

      {/* Identificación del producto */}
      <section className="space-y-3">
        <h3 className="text-sm font-semibold text-slate-900">
          Identificación del producto
        </h3>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
          <DetailField
            label="Código"
            value={producto.codigoProducto}
          />

          <DetailField
            label="Categoría"
            value={producto.categoriaNombre}
          />

          <DetailField
            label="Unidad base"
            value={producto.unidadMedidaNombre}
          />
        </div>
      </section>

      {/* Información comercial */}
      <section className="space-y-3 border-t border-slate-200 pt-4">
        <h3 className="text-sm font-semibold text-slate-900">
          Información comercial
        </h3>

        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-3">
          <DetailField
            label="Precio de venta (sin IGV)"
            value={price}
          />

          <DetailField label="Afectación tributaria" value={etiquetaAfectacionIgv(producto.tipoAfectacionIgv)}/>

          <DetailField
            label="Peso unitario"
            value={producto.pesoUnitario}
          />
        </div>
      </section>
    </div>
  );
}

// Existencias del producto
function Existencias({
  producto,
}: {
  producto: Producto;
}) {
  const resource = useResource<StockAlmacen[]>(
    `/api/inventario/stock/producto/${producto.id}`
  );

  const stats = [
    ['Disponible', producto.stockDisponible],
    ['Físico', producto.stockFisico],
    ['Reservado', producto.stockReservado],
    ['En revisión', producto.stockRevision],
    ['Mínimo', producto.stockMinimo],
  ] as const;

  return (
    <div className="space-y-4">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {stats.map(([label, value]) => (
          <div key={label} className="text-center">
            <dt className="text-xs text-slate-500">
              {label}
            </dt>

            <dd className="text-xl font-semibold tabular-nums text-slate-900">
              {Number(value).toLocaleString('es-PE', {
                maximumFractionDigits: 3,
              })}
            </dd>
          </div>
        ))}
      </dl>

      <h3 className="border-t border-slate-200 pt-4 text-sm font-semibold">
        Distribución por almacenes
      </h3>

      <QueryState {...resource} />

      {!resource.loading && !resource.error && (
        <DataTable
          rows={resource.data ?? []}
          columns={[
            {
              key: 'almacen',
              label: 'Almacén',
              render: row => row.almacenCodigo,
            },
            {
              key: 'fisico',
              label: 'Físico',
              align: 'number',
              render: row => cantidadDocumento(row.stockFisico),
            },
            {
              key: 'revision',
              label: 'En revisión',
              align: 'number',
              render: row => cantidadDocumento(row.stockRevision),
            },
            {
              key: 'utilizable',
              label: 'Utilizable',
              align: 'number',
              render: row =>
                row.stockFisico - row.stockRevision,
            },
          ]}
        />
      )}

      <p className="text-xs text-slate-500">
        La reserva corresponde a tu sucursal.
        No se distribuye por almacén.
      </p>
    </div>
  );
}

// Modal principal
export function ProductoDetalleModal({
  productoId,
  onClose,
  onSaved,
}: {
  productoId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const resource = useResource<Producto>(
    `/api/producto/buscar/${encodeURIComponent(productoId)}`
  );

  const [tab, setTab] = useState<Tab>(tabs[0]);
  const [editing, setEditing] = useState(false);
  const [savedProduct, setSavedProduct] = useState<Producto | null>(null);

  const [pendingAction, setPendingAction] =
    useState<(() => void) | null>(null);

  const [busy, setBusy] = useState(false);

  const dirty = useRef(false);
  const saving = useRef(false);

  const content = useRef<HTMLDivElement>(null);

  const continueButton = useRef<HTMLButtonElement>(null);

  const previousFocus = useRef<HTMLElement | null>(null);

  const producto =
    !resource.loading && !resource.error
      ? savedProduct ?? resource.data
      : null;

  const price =
    producto?.precioUnitarioVenta == null
      ? 'Sin precio'
      : precioDocumento(producto.precioUnitarioVenta, 'PEN');

  // Reiniciar scroll al cambiar de pestaña
  useEffect(() => {
    content.current?.scrollTo({ top: 0 });
  }, [tab]);

  // Control del foco al solicitar confirmación
  useEffect(() => {
    if (pendingAction) {
      continueButton.current?.focus();
    } else if (previousFocus.current) {
      previousFocus.current.focus({
        preventScroll: true,
      });

      previousFocus.current = null;
    }
  }, [pendingAction]);

  function setSaving(value: boolean) {
    saving.current = value;
    setBusy(value);
  }

  function requestAction(action: () => void) {
    if (saving.current || pendingAction) return;

    if (!dirty.current) {
      action();
      return;
    }

    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;

    setPendingAction(() => action);
  }

  function requestClose() {
    if (pendingAction) {
      setPendingAction(null);
    } else {
      requestAction(onClose);
    }
  }

  function discard() {
    dirty.current = false;
    previousFocus.current = null;

    setPendingAction(null);

    pendingAction?.();
  }

  const panelActions = {
    requestAction,

    onDirtyChange: (value: boolean) => {
      dirty.current = value;
    },

    onBusyChange: setSaving,
  };

  return (<>
    <div
      className="
        contents
        [&_[role=dialog]]:h-[min(620px,calc(100dvh-32px))]
        [&_[role=dialog]]:max-w-[900px]
      "
    >
      <Dialog
        isOpen
        title="Detalle del producto"
        maxWidth="xl"
        flushBody
        onClose={requestClose}
        closeDisabled={busy}
      >

        {/* Identidad permanente del producto */}
        {producto && (
          <>
            <div className="flex shrink-0 items-center gap-3 px-4 py-3 sm:gap-4 sm:px-6 sm:py-4">

              <div className="shrink-0 max-sm:[&>div]:!size-14">
                <ImagePlaceholder
                  src={producto.fotoUrl}
                  alt={producto.nombre}
                  large
                />
              </div>

              <div className="min-w-0 flex-1 space-y-1">

                <p className="break-words text-xs text-slate-500">
                  {producto.codigoProducto}
                  {' · '}
                  {producto.categoriaNombre}
                </p>

                <h3 className="break-words text-lg font-semibold text-slate-900">
                  {producto.nombre}
                </h3>

                <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">

                  <span>
                    {producto.unidadMedidaNombre}
                  </span>

                  <span aria-hidden="true">·</span>

                  <span className="font-semibold text-slate-900">
                    {price}
                  </span>

                  <StatusBadge active={producto.estado} />

                </div>
              </div>
            </div>

            {/* Pestañas */}
            <div
              inert={busy || !!pendingAction}
              className="
                shrink-0 overflow-x-auto px-4 sm:px-6
                [&_button]:shrink-0
                [&_button]:whitespace-nowrap
                [&_button]:focus:outline-none
                [&_button]:focus-visible:ring-2
                [&_button]:focus-visible:ring-inset
                [&_button]:focus-visible:ring-blue-500
              "
            >
              <Tabs
                items={tabItems}
                value={tab}
                onChange={next => {
                  if (next !== tab) {
                    requestAction(() => setTab(next));
                  }
                }}
              />
            </div>
          </>
        )}

        {/* Contenido desplazable */}
        <div ref={content} className={scrollClass}>

          {/* Confirmación de cambios sin guardar */}
          {pendingAction && (
            <div className="space-y-3">

              <h3 className="text-sm font-semibold text-slate-900">
                ¿Descartar los cambios?
              </h3>

              <p className="text-sm text-slate-600">
                Se perderán los cambios sin guardar.
              </p>

              <div className="flex flex-wrap justify-end gap-2">

                <Button
                  ref={continueButton}
                  type="button"
                  variant="outline"
                  onClick={() => setPendingAction(null)}
                >
                  Continuar editando
                </Button>

                <Button
                  type="button"
                  variant="danger"
                  onClick={discard}
                >
                  Descartar
                </Button>

              </div>
            </div>
          )}

          {/* Contenido de las pestañas */}
          <div hidden={!!pendingAction}>

            <QueryState {...resource} reload={() => { setSavedProduct(null); resource.reload(); }} error={resource.error || (
              producto && !esAfectacionIgv(producto.tipoAfectacionIgv)
                ? 'La afectación tributaria del producto es inválida. Vuelve a cargar el detalle o edita el producto.'
                : ''
            )} />

            {producto && tab === 'Información general' && (
              <InformacionGeneral
                producto={producto}
                price={price}
              />
            )}

            {producto && tab === 'Presentaciones' && (
              <PresentacionesPanel
                producto={producto}
                {...panelActions}
              />
            )}

            {producto && tab === 'Proveedores' && (
              <ProveedoresPanel
                producto={producto}
                {...panelActions}
              />
            )}

            {producto && tab === 'Existencias' && (
              <Existencias producto={producto} />
            )}

          </div>
        </div>

        {/* Pie fijo del modal */}
        <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-6 sm:py-4">
          {producto && <Button type="button" size="sm" disabled={busy || !!pendingAction}
            onClick={() => requestAction(() => setEditing(true))}>Editar producto</Button>}
          <Button
            type="button"
            variant="outline"
            disabled={busy}
            onClick={requestClose}
          >
            Cerrar
          </Button>
        </div>

      </Dialog>
    </div>
    {editing && producto && <ProductForm row={producto} onClose={() => setEditing(false)} onSaved={saved => {
      setSavedProduct(saved);
      onSaved();
    }}/>}
  </>);
}
