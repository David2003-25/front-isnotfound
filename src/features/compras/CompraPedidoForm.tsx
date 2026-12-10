import { useEffect, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DocumentSelect } from '../../components/comercial/DocumentField';
import { DocumentItemsTable } from '../../components/comercial/DocumentItemsTable';
import { DocumentLayout, DocumentSection } from '../../components/comercial/DocumentLayout';
import { DocumentFormActions, DocumentTotals } from '../../components/comercial/DocumentTotals';
import { ProductSelector } from '../../components/comercial/ProductSelector';
import { calculateNetLine, calculateNetTotals } from '../../components/comercial/calculoImportes';
import { distributionAmounts, validDistribution } from '../../components/comercial/distribucionAlmacen';
import { cantidadDistribuida, importeDocumento, opcionesMoneda } from '../../components/comercial/formatoDocumento';
import { DiscardChangesDialog } from '../../components/forms/DiscardChangesDialog';
import { PageContainer } from '../../components/layout/PageContainer';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { QueryState } from '../../components/ui/QueryState';
import { useAuth } from '../../context/AuthContext';
import { useFormNavigationGuard } from '../../hooks/useFormNavigationGuard';
import { useResource } from '../../hooks/useResource';
import { useToast } from '../../hooks/useToast';
import { comprasService } from '../../services/comprasService';
import type { Producto } from '../../types/catalogo';
import type { Moneda } from '../../types/comercial';
import type { AsociacionCompra, ItemComercial, OpcionAlmacen, PedidoResponse, Proveedor } from '../../types/compras';
import { CompraDistribucionDialog } from './CompraDistribucionDialog';

const options = <T extends { id: string },>(rows: T[], label: (row: T) => string) => [
  { value: '', label: 'Seleccionar' },
  ...rows.map(row => ({ value: row.id, label: label(row) })),
];

function itemsFromOrder(order?: PedidoResponse): ItemComercial[] {
  return order?.detalles.map(d => ({
    productoProveedorId: d.productoProveedorId, productoId: d.productoId,
    nombre: d.productoNombre, codigo: d.codigoProducto, unidad: d.unidadBase,
    cantidad: String(d.cantidad), precioUnitario: String(d.precioUnitario),
    descuento: String(d.descuento), distribuciones: [],
  })) ?? [];
}

export function CompraPedidoForm({ origin }: { origin?: PedidoResponse }) {
  const nav = useNavigate();
  const toast = useToast();
  const { usuario } = useAuth();
  const saving = useRef(false);
  const sucursal = usuario?.sucursalId;
  const [provider, setProvider] = useState(origin?.proveedorId ?? '');
  const [moneda, setMoneda] = useState<Moneda>(origin?.moneda ?? 'PEN');
  const [pedido, setPedido] = useState(origin?.id ?? '');
  const [fromOrder, setFromOrder] = useState(!!origin);
  const [items, setItems] = useState(() => itemsFromOrder(origin));
  const [picker, setPicker] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(false);
  const [distributionId, setDistributionId] = useState<string | null>(null);
  const [distributionDirty, setDistributionDirty] = useState(false);
  const [confirmation, setConfirmation] = useState<'save' | 'discard' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const suppliers = useResource<Proveedor[]>('/api/proveedor/listarActivos');
  const products = useResource<Producto[]>('/api/producto/listarActivos');
  const associations = useResource<AsociacionCompra[]>(provider ? `/api/producto-proveedor/listarPorProveedor/${provider}` : null);
  const warehouses = useResource<OpcionAlmacen[]>('/api/almacen/listarActivos');
  const orders = useResource<PedidoResponse[]>(fromOrder ? '/api/pedido/listarPorEstado?estado=REGISTRADO' : null);
  const selectedOrder = orders.data?.find(order => order.id === pedido && order.estado === 'REGISTRADO');
  const selectedSupplier = suppliers.data?.find(supplier => supplier.id === provider);
  const activeWarehouses = (warehouses.data ?? []).filter(w => w.estado && w.sucursalId === sucursal)
    .map(w => ({ id: w.id, label: `${w.codigo} — ${w.sucursalNombre}` }));
  const available = (associations.data ?? []).filter(a =>
    a.estado && a.proveedorId === provider && products.data?.some(p => p.id === a.productoId),
  );
  const totals = calculateNetTotals(items);
  const readyGeneral = !!sucursal && !suppliers.loading && !suppliers.error && !!selectedSupplier
    && (!fromOrder || (!orders.loading && !orders.error && selectedOrder?.proveedorId === provider));
  const canPick = readyGeneral && !associations.loading && !associations.error && !products.loading && !products.error;
  const readyItems = canPick && items.length > 0 && !!totals && items.every(i => available.some(a => a.id === i.productoProveedorId));
  const readyDistribution = !warehouses.loading && !warehouses.error
    && items.every(i => validDistribution(i.cantidad, i.distribuciones, activeWarehouses));
  const ready = readyGeneral && readyItems && readyDistribution;
  const dirty = fromOrder !== !!origin || pedido !== (origin?.id ?? '') || provider !== (origin?.proveedorId ?? '')
    || moneda !== (origin?.moneda ?? 'PEN') || JSON.stringify(items) !== JSON.stringify(itemsFromOrder(origin));
  const distributionItem = items.find(item => item.productoProveedorId === distributionId);
  const { blocked, keepEditing, discardAndLeave, allowNavigation } = useFormNavigationGuard(
    dirty || (picker && canPick && pendingSelection) || (!!distributionItem && distributionDirty), saving,
  );

  useEffect(() => {
    if (busy && blocked) keepEditing();
  }, [busy, blocked, keepEditing]);

  function selectOrder(id: string) {
    const order = orders.data?.find(row => row.id === id);
    setPedido(id);
    setProvider(order?.proveedorId ?? '');
    setMoneda(order?.moneda ?? 'PEN');
    setItems(itemsFromOrder(order));
    if ((order?.proveedorId ?? '') !== provider) setPendingSelection(false);
  }

  function addProducts(ids: string[]) {
    if (!canPick) return;
    setItems(old => {
      const next = [...old];
      for (const id of ids) {
        const association = available.find(a => a.id === id);
        const product = products.data?.find(p => p.id === association?.productoId);
        if (!association || !product || next.some(i => i.productoProveedorId === id)) continue;
        next.push({
          productoProveedorId: id, productoId: product.id, nombre: product.nombre, codigo: product.codigoProducto,
          unidad: product.unidadMedidaNombre, cantidad: '1',
          precioUnitario: association.moneda === moneda ? String(association.precioReferencial ?? 0) : '0',
          descuento: '0', distribuciones: [],
        });
      }
      return next;
    });
    setPicker(false);
  }

  function cancel() {
    if (saving.current) return;
    if (dirty) setConfirmation('discard');
    else nav('/compras');
  }

  async function submit() {
    if (saving.current || blocked || !ready) return;
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await comprasService.registrarCompra({
        proveedorId: provider, moneda, pedidoId: fromOrder ? pedido : null, items,
      });
      if (!result?.id || !result.numeroCompleto) {
        throw new Error('La respuesta de compra es inválida. Revisa el listado para confirmar si se registró.');
      }
      toast.success(`Registro ${result.numeroCompleto} guardado.`);
      allowNavigation(() => { void nav('/compras', { replace: true }); });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar.');
    } finally {
      setConfirmation(null);
      saving.current = false;
      setBusy(false);
    }
  }

  return <PageContainer header={null} scrollable={false}>
    {error && <Alert type="error" message={error}/>}
    <DocumentLayout summary={<DocumentTotals title="Resumen de compra" moneda={moneda}
      subtotal={totals?.subtotal ?? null} descuento={totals?.descuentos ?? null} total={totals?.total ?? null}>
      <DocumentFormActions ready={ready} busy={busy} onContinue={() => setConfirmation('save')} onCancel={cancel}/>
    </DocumentTotals>}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <DocumentSection title="Datos generales">
          <QueryState {...suppliers}/>
          {fromOrder && <QueryState {...orders}/>}
          <div className={`grid gap-4 ${fromOrder ? '@min-[380px]:grid-cols-2' : '@min-[480px]:grid-cols-[1fr_2fr_1fr]'}`}>
            <DocumentSelect label="Origen" value={fromOrder ? 'pedido' : 'directa'}
              onChange={e => { setFromOrder(e.target.value === 'pedido'); selectOrder(''); }}
              options={[{ value: 'directa', label: 'Compra directa' }, { value: 'pedido', label: 'Desde pedido' }]}/>
            {fromOrder && <DocumentSelect label="Pedido de origen" value={pedido} onChange={e => selectOrder(e.target.value)}
              options={options(orders.data ?? (origin ? [origin] : []), p => `${p.numeroCompleto} — ${p.proveedorRazonSocial}`)}/>}
            <DocumentSelect label="Proveedor" value={provider} disabled={fromOrder}
              onChange={e => { setProvider(e.target.value); setItems([]); setPendingSelection(false); }}
              options={options(suppliers.data ?? [], p => p.razonSocial)}/>
            <DocumentSelect label="Moneda" value={moneda}
              onChange={e => { if (e.target.value === 'PEN' || e.target.value === 'USD') setMoneda(e.target.value); }}
              options={opcionesMoneda}/>
          </div>
          {fromOrder && pedido && !selectedOrder && !orders.loading && !orders.error &&
            <Alert type="error" message="El pedido seleccionado ya no está pendiente. Selecciona un pedido vigente."/>}
          {!sucursal && <Alert type="warning" message="Debes tener una sucursal asignada para registrar la compra."/>}
        </DocumentSection>

        <DocumentSection title="Productos" action={<Button type="button" size="sm" disabled={!canPick} onClick={() => setPicker(true)}>
          <Plus size={15}/>Agregar productos
        </Button>}>
          <QueryState {...products}/>
          {provider && <QueryState {...associations}/>}
          <DocumentItemsTable rows={items.map(item => ({
            ...item, id: item.productoProveedorId, description: `${item.codigo} · ${item.unidad}`,
            total: calculateNetLine(item)?.total ?? null,
          }))} moneda={moneda} empty={provider ? 'Aún no has agregado productos.' : 'Selecciona un proveedor para agregar productos.'}
            onChange={(id, field, value) => setItems(old => old.map(item => item.productoProveedorId === id ? { ...item, [field]: value } : item))}
            onRemove={id => setItems(old => old.filter(item => item.productoProveedorId !== id))}/>
          {items.length > 0 && !totals && <p className="text-xs text-rose-600">Revisa cantidades, precios y descuentos.</p>}
          {items.length > 0 && canPick && items.some(item => !available.some(a => a.id === item.productoProveedorId)) &&
            <p className="text-xs text-rose-600">Revisa las asociaciones activas del proveedor.</p>}
        </DocumentSection>

        <DocumentSection title="Distribución por almacén">
          <QueryState {...warehouses}/>
          {!items.length && <p className="text-xs text-slate-500">Agrega productos para distribuir la compra.</p>}
          {!!items.length && !warehouses.loading && !warehouses.error && !activeWarehouses.length &&
            <Alert type="error" message="No hay almacenes activos disponibles en tu sucursal."/>}
          <ul className="divide-y divide-slate-200">{items.map(item => {
            const amounts = distributionAmounts(item.cantidad, item.distribuciones);
            const valid = validDistribution(item.cantidad, item.distribuciones, activeWarehouses);
            return <li key={item.productoProveedorId} className="flex flex-wrap items-start justify-between gap-2 py-3">
              <div className="min-w-0 flex-1 space-y-1 text-xs">
                <p className="break-words text-sm font-semibold">{item.nombre}</p>
                <p className={valid ? 'text-emerald-700' : 'text-amber-700'}>
                  {cantidadDistribuida(amounts.assigned)}/{amounts.received === null ? '—' : cantidadDistribuida(amounts.received)} {item.unidad} distribuidas
                  {valid ? '' : ' · Por completar'}
                </p>
                {item.distribuciones.map(d => <p key={d.almacenId} className="break-words text-slate-500">
                  {activeWarehouses.find(w => w.id === d.almacenId)?.label ?? 'Almacén no disponible'} · {d.cantidad} {item.unidad}
                </p>)}
              </div>
              <Button type="button" size="sm" variant="outline" disabled={!amounts.received || !activeWarehouses.length}
                aria-label={`Distribuir ${item.nombre}`} onClick={() => setDistributionId(item.productoProveedorId)}>Distribuir</Button>
            </li>;
          })}</ul>
        </DocumentSection>
      </fieldset>
    </DocumentLayout>

    <ProductSelector key={provider} isOpen={picker && canPick} options={available
      .filter(a => !items.some(i => i.productoProveedorId === a.id))
      .map(a => {
        const product = products.data?.find(p => p.id === a.productoId);
        return { id: a.id, name: a.productoNombre, code: a.productoCodigo, unit: product?.unidadMedidaNombre ?? '', photo: product?.fotoUrl };
      })} onClose={() => setPicker(false)} onSelect={addProducts} onPendingSelectionChange={setPendingSelection}/>
    {distributionItem && <CompraDistribucionDialog item={distributionItem} warehouses={activeWarehouses}
      onDirtyChange={setDistributionDirty} onClose={() => { setDistributionId(null); setDistributionDirty(false); }} onSave={distribuciones => {
        setItems(old => old.map(item => item.productoProveedorId === distributionId ? { ...item, distribuciones } : item));
        setDistributionId(null);
        setDistributionDirty(false);
      }}/>}
    <ConfirmDialog isOpen={confirmation === 'save'} onClose={() => { if (!saving.current) setConfirmation(null); }} onConfirm={submit}
      title="Confirmar compra" message={`Se registrará la compra por ${importeDocumento(totals?.total ?? null, moneda)}. Esta operación incrementará el stock físico.`}
      confirmText="Registrar compra" cancelText="Volver" isLoading={busy}/>
    <DiscardChangesDialog isOpen={!busy && (confirmation === 'discard' || blocked)}
      onClose={() => { if (blocked) keepEditing(); if (confirmation === 'discard') setConfirmation(null); }}
      onDiscard={() => {
        if (blocked) discardAndLeave();
        else allowNavigation(() => { void nav('/compras'); });
      }}/>
  </PageContainer>;
}
