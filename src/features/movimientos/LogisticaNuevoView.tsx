import { useState } from 'react';
import { Plus } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { DocumentSection } from '../../components/comercial/DocumentLayout';
import { ProductSelector } from '../../components/comercial/ProductSelector';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { identificadorInput } from '../../components/forms/identificadorInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { QueryState } from '../../components/ui/QueryState';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { ProtectedRoute } from '../../routes/ProtectedRoute';
import { httpClient } from '../../services/httpClient';
import type { Producto } from '../../types/catalogo';
import type { OpcionAlmacen } from '../../types/compras';
import type { Gre, StockLocal, VentaLogistica } from '../../types/logistica';
import { options } from '../ventas/opciones';
import { changeSale, changeWarehouse, collectQuantities, hasQuantity, movementRows, physicalEligible, salesFromGuides, transportPayload,
  validarTransporte, warehouseLabel, type TransportMode, type TransportValues } from './logisticaFormulario';
import { generalGrid, MovementQuantities, TransportFields } from './MovimientoFields';
import { MovimientoPage } from './MovimientoPage';

export function NuevaGreView() {
  const [params] = useSearchParams();
  const ventaId = params.get('venta') || '';
  return ventaId ? <ProtectedRoute module="VENTAS"><GreForm key={ventaId} initialSale={ventaId}/></ProtectedRoute>
    : <ProtectedRoute module="ALMACENES"><GreForm key="movimientos" initialSale=""/></ProtectedRoute>;
}

function GreForm({ initialSale }: { initialSale: string }) {
  const { hasModule } = useAuth();
  const [draft, setDraft] = useState(() => changeSale(initialSale));
  const [nextSale, setNextSale] = useState<string | null>(null);
  const [warehouse, setWarehouse] = useState('');
  const [mode, setMode] = useState<TransportMode>('PUBLICO');
  const [transport, setTransport] = useState<TransportValues>({});
  const [observations, setObservations] = useState('');
  const sales = useResource<VentaLogistica[]>(initialSale ? null : '/api/venta/pendientesDespacho');
  const warehouses = useResource<OpcionAlmacen[]>('/api/almacen/listarActivos');
  const detail = useResource<VentaLogistica>(draft.saleId ? `/api/venta/${encodeURIComponent(draft.saleId)}/pendientesDespacho` : null);
  const sale = detail.data?.id === draft.saleId ? detail.data : null;
  const rows = movementRows(sale?.detalles ?? [], 'pendiente');
  const address = draft.address ?? sale?.clienteDireccion ?? '';
  const ubigeo = draft.ubigeo ?? sale?.clienteUbigeo ?? '';
  const modifiedAddress = address !== (sale?.clienteDireccion ?? '') || ubigeo !== (sale?.clienteUbigeo ?? '');
  const modifiedSale = modifiedAddress || hasQuantity(draft.quantities);
  const dirty = draft.saleId !== initialSale || modifiedSale || !!warehouse || mode !== 'PUBLICO'
    || Object.values(transport).some(Boolean) || !!observations;
  const count = rows.filter(row => Number(draft.quantities[row.id]) > 0).length;
  const returnTo = initialSale ? `/ventas/${encodeURIComponent(initialSale)}` : '/movimientos/gre';
  const canSubmit = !!sale && rows.length > 0 && !detail.loading && !warehouses.loading && !warehouses.error
    && (!!initialSale || !sales.loading && !sales.error);

  function requestSale(id: string) {
    if (id === draft.saleId) return;
    if (modifiedSale) setNextSale(id);
    else setDraft(changeSale(id));
  }

  function prepare() {
    if (!sale || !warehouses.data?.some(item => item.id === warehouse)) throw new Error('Selecciona una venta y un almacén válidos.');
    if (!address.trim()) throw new Error('Ingresa la dirección de llegada.');
    validarTransporte(mode, transport);
    const detalles = collectQuantities(rows, draft.quantities, 'detalleVentaId');
    const data = { ventaId: sale.id, almacenOrigenId: warehouse, ...transportPayload(mode, transport),
      direccionLlegada: address, ubigeoLlegada: draft.ubigeo ?? sale.clienteUbigeo, observaciones: observations || null, detalles };
    return () => httpClient('/api/gre/registrar', { method: 'POST', data });
  }

  return <>
    <MovimientoPage dirty={dirty} count={count} summary="Resumen del despacho" effect="Las cantidades indicadas saldrán del stock físico."
      action="Registrar GRE" success="GRE registrada correctamente." returnTo={returnTo} canSubmit={canSubmit} prepare={prepare}
      breadcrumbParent={initialSale && !hasModule('ALMACENES') ? { path: returnTo, label: 'Detalle de la venta' } : undefined}>
      <DocumentSection compact title="Datos generales">
        {!initialSale && <QueryState {...sales}/>}
        <QueryState {...warehouses}/>
        <div className={generalGrid}>
          {initialSale ? <UnderlineInput label="Venta pendiente" value={sale?.numeroCompleto ?? ''} readOnly/>
            : <UnderlineSelect label="Venta pendiente" required value={draft.saleId} disabled={sales.loading || !!sales.error}
              options={options(sales.data ?? [], item => `${item.numeroCompleto} — ${item.clienteRazonSocial}`)} onChange={e => requestSale(e.target.value)}/>}
          <UnderlineSelect label="Almacén de origen" required value={warehouse} disabled={warehouses.loading || !!warehouses.error}
            options={options(warehouses.data ?? [], warehouseLabel)} onChange={e => setWarehouse(e.target.value)}/>
          <UnderlineInput label="Dirección de llegada" required maxLength={250} disabled={!sale} value={address}
            onChange={e => setDraft(current => ({ ...current, address: e.target.value }))}/>
          <UnderlineInput label="Ubigeo de llegada" disabled={!sale} value={ubigeo}
            {...identificadorInput(6, value => setDraft(current => ({ ...current, ubigeo: value })), null)}/>
        </div>
        {draft.saleId && <QueryState {...detail}/>}
        {sale?.clienteRazonSocial && <p className="text-xs text-slate-600">Destinatario · <span className="font-medium text-slate-900">{sale.clienteRazonSocial}</span></p>}
        {sales.data?.length === 0 && <p className="text-xs text-slate-600">No hay ventas pendientes de despacho.</p>}
        {warehouses.data?.length === 0 && <p className="text-xs text-slate-600">No hay almacenes activos.</p>}
      </DocumentSection>
      <DocumentSection compact title="Transporte">
        <TransportFields mode={mode} onMode={setMode} values={transport} onValues={setTransport}/>
      </DocumentSection>
      <DocumentSection compact title="Productos pendientes de despacho">
        {rows.length > 0 ? <MovementQuantities label="Productos pendientes de despacho" rows={rows} quantities={draft.quantities}
          limitLabel="Pendiente" quantityLabel="Cantidad" onChange={(id, value) => setDraft(current => ({ ...current, quantities: { ...current.quantities, [id]: value } }))}/>
          : <p className="text-[13px] text-slate-600">{!draft.saleId ? 'Selecciona una venta para ver sus productos pendientes.'
            : detail.error ? 'Consulta la venta para cargar sus productos.' : detail.loading ? 'Cargando productos…' : 'Esta venta no tiene productos pendientes.'}</p>}
        <UnderlineInput label="Observaciones" maxLength={250} value={observations} onChange={e => setObservations(e.target.value)}/>
      </DocumentSection>
    </MovimientoPage>
    <ConfirmDialog isOpen={nextSale !== null} title="¿Cambiar de venta?" message="Se restablecerán las cantidades, la dirección y el ubigeo."
      variant="warning" confirmText="Cambiar venta" cancelText="Volver" onClose={() => setNextSale(null)} onConfirm={() => {
        if (nextSale !== null) setDraft(changeSale(nextSale));
        setNextSale(null);
      }}/>
  </>;
}

export function TrasladoForm() {
  const [{ origin, destination, quantities }, setDraft] = useState(() => changeWarehouse('', ''));
  const [nextOrigin, setNextOrigin] = useState<string | null>(null);
  const [picker, setPicker] = useState(false);
  const [mode, setMode] = useState<TransportMode>('PUBLICO');
  const [transport, setTransport] = useState<TransportValues>({});
  const [observations, setObservations] = useState('');
  const warehouses = useResource<OpcionAlmacen[]>('/api/almacen/listarActivos');
  const products = useResource<Producto[]>('/api/producto/listarActivos');
  const stock = useResource<StockLocal[]>(origin ? `/api/inventario/stock/almacen/${encodeURIComponent(origin)}` : null);
  const catalog = new Map(products.data?.map(product => [product.id, product]));
  const available = new Map((stock.data ?? []).flatMap(item => {
    const product = catalog.get(item.productoId);
    const limit = physicalEligible(item);
    if (item.almacenId !== origin || !product || limit <= 0) return [];
    return [[product.id, { id: product.id, name: product.nombre, code: product.codigoProducto, unit: product.unidadMedidaNombre, photo: product.fotoUrl, limit }]] as const;
  }));
  const selected = Object.keys(quantities);
  const rows = selected.flatMap(id => available.get(id) ?? []);
  const pickerOptions = [...available.values()].filter(item => !Object.hasOwn(quantities, item.id));
  const canPick = !!origin && !stock.loading && !stock.error && !products.loading && !products.error;
  const dirty = !!origin || !!destination || selected.length > 0 || mode !== 'PUBLICO' || Object.values(transport).some(Boolean) || !!observations;

  function requestOrigin(id: string) {
    if (id === origin) return;
    if (selected.length || (destination && id === destination)) setNextOrigin(id);
    else setDraft(changeWarehouse(id, destination));
  }

  function remove(id: string) {
    setDraft(current => {
      const next = { ...current.quantities };
      delete next[id];
      return { ...current, quantities: next };
    });
  }

  function prepare() {
    const ids = new Set(warehouses.data?.map(item => item.id));
    if (!ids.has(origin) || !ids.has(destination) || origin === destination) throw new Error('Selecciona almacenes de origen y destino distintos.');
    if (rows.length !== selected.length) throw new Error('Retira los productos que ya no tienen stock apto en el origen.');
    validarTransporte(mode, transport);
    const detalles = collectQuantities(rows, quantities, 'productoId', false);
    const data = { almacenOrigenId: origin, almacenDestinoId: destination, ...transportPayload(mode, transport), observaciones: observations || null, detalles };
    return () => httpClient('/api/traslado/registrar', { method: 'POST', data });
  }

  return <>
    <MovimientoPage dirty={dirty} count={selected.length} summary="Resumen del traslado" effect="El traslado es inmediato y genera una GRE."
      action="Registrar traslado" success="Traslado registrado correctamente." returnTo="/movimientos/traslados"
      canSubmit={canPick && !!warehouses.data?.length} prepare={prepare}>
      <DocumentSection compact title="Datos del traslado">
        <QueryState {...warehouses}/>
        <div className={generalGrid}>
          <UnderlineSelect label="Almacén de origen" required value={origin} disabled={warehouses.loading || !!warehouses.error}
            options={options(warehouses.data ?? [], warehouseLabel)} onChange={e => requestOrigin(e.target.value)}/>
          <UnderlineSelect label="Almacén de destino" required value={destination} disabled={warehouses.loading || !!warehouses.error}
            options={options((warehouses.data ?? []).filter(item => item.id !== origin), warehouseLabel)}
            onChange={e => setDraft(current => ({ ...current, destination: e.target.value }))}/>
        </div>
        {warehouses.data?.length === 0 && <p className="text-xs text-slate-600">No hay almacenes activos.</p>}
      </DocumentSection>
      <DocumentSection compact title="Productos" action={<Button type="button" size="sm" disabled={!canPick || !pickerOptions.length}
        onClick={() => setPicker(true)}><Plus size={15} aria-hidden="true"/>Agregar productos</Button>}>
        <QueryState {...products}/>
        {origin && <QueryState {...stock}/>}
        {rows.length > 0 && <MovementQuantities label="Productos del traslado" rows={rows} quantities={quantities} limitLabel="Físico apto" quantityLabel="Cantidad"
          onChange={(id, value) => setDraft(current => ({ ...current, quantities: { ...current.quantities, [id]: value } }))} onRemove={remove}/>}
        {!origin && <p className="text-[13px] text-slate-600">Selecciona un almacén de origen para agregar productos.</p>}
        {canPick && !selected.length && <p className="text-[13px] text-slate-600">{available.size ? 'Aún no has agregado productos.' : 'El almacén no tiene productos activos con stock apto.'}</p>}
        {canPick && selected.filter(id => !available.has(id)).map(id => <div key={id} className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <p className="text-rose-700">{catalog.get(id)?.nombre ?? 'Producto seleccionado'} sin stock apto en el origen.</p>
          <Button type="button" size="sm" variant="outline" onClick={() => remove(id)}>Quitar producto</Button>
        </div>)}
      </DocumentSection>
      <DocumentSection compact title="Transporte">
        <TransportFields mode={mode} onMode={setMode} values={transport} onValues={setTransport}/>
        <UnderlineInput label="Observaciones" maxLength={250} value={observations} onChange={e => setObservations(e.target.value)}/>
      </DocumentSection>
    </MovimientoPage>
    {picker && <ProductSelector isOpen options={pickerOptions} onClose={() => setPicker(false)}
      onSelect={ids => {
        const newQuantities = Object.fromEntries(pickerOptions.filter(item => ids.includes(item.id)).map(item => [item.id, String(Math.min(1, item.limit))]));
        setDraft(current => ({ ...current, quantities: { ...current.quantities, ...newQuantities } }));
        setPicker(false);
      }}/>}
    <ConfirmDialog isOpen={nextOrigin !== null} title="¿Cambiar el almacén de origen?"
      message={[
        selected.length > 0 && 'Se retirarán los productos seleccionados.',
        nextOrigin === destination && 'Se limpiará el destino porque coincide con el nuevo origen.',
      ].filter(Boolean).join(' ')}
      variant="warning" confirmText="Cambiar origen" cancelText="Volver" onClose={() => setNextOrigin(null)} onConfirm={() => {
        if (nextOrigin !== null) setDraft(changeWarehouse(nextOrigin, destination));
        setNextOrigin(null);
      }}/>
  </>;
}

export function DevolucionForm() {
  const [{ saleId, quantities }, setDraft] = useState(() => changeSale(''));
  const [nextSale, setNextSale] = useState<string | null>(null);
  const [warehouse, setWarehouse] = useState('');
  const [reason, setReason] = useState('');
  const [observations, setObservations] = useState('');
  const guides = useResource<Gre[]>('/api/gre/listarTodo');
  const warehouses = useResource<OpcionAlmacen[]>('/api/almacen/listarActivos');
  const detail = useResource<VentaLogistica>(saleId ? `/api/venta/${encodeURIComponent(saleId)}/cantidadesDevolvibles` : null);
  const sale = detail.data?.id === saleId ? detail.data : null;
  const sales = salesFromGuides(guides.data ?? []);
  const rows = movementRows(sale?.detalles ?? [], 'devolvible');
  const dirty = !!(saleId || warehouse || reason || observations) || hasQuantity(quantities);
  const canSubmit = !!sale && rows.length > 0 && !detail.loading && !guides.loading && !guides.error && !warehouses.loading && !warehouses.error;

  function requestSale(id: string) {
    if (id === saleId) return;
    if (hasQuantity(quantities)) setNextSale(id);
    else setDraft(changeSale(id));
  }

  function prepare() {
    if (!sale || !warehouses.data?.some(item => item.id === warehouse) || !reason.trim()) throw new Error('Completa la venta, el almacén receptor y el motivo.');
    const detalles = collectQuantities(rows, quantities, 'detalleVentaId');
    const data = { ventaId: sale.id, almacenId: warehouse, motivo: reason, observaciones: observations || null, detalles };
    return () => httpClient('/api/devolucion/registrar', { method: 'POST', data });
  }

  return <>
    <MovimientoPage dirty={dirty} count={rows.filter(row => Number(quantities[row.id]) > 0).length} summary="Resumen de la devolución"
      effect="Los productos ingresarán al stock en revisión." action="Registrar devolución" success="Devolución registrada correctamente."
      returnTo="/movimientos/devoluciones" canSubmit={canSubmit} prepare={prepare}>
      <DocumentSection compact title="Datos generales">
        <QueryState {...guides}/><QueryState {...warehouses}/>
        <div className={generalGrid}>
          <UnderlineSelect label="Venta de origen (por GRE)" required value={saleId} disabled={guides.loading || !!guides.error}
            options={options(sales, item => item.label)} onChange={e => requestSale(e.target.value)}/>
          <UnderlineSelect label="Almacén receptor" required value={warehouse} disabled={warehouses.loading || !!warehouses.error}
            options={options(warehouses.data ?? [], warehouseLabel)} onChange={e => setWarehouse(e.target.value)}/>
          <UnderlineInput label="Motivo" required value={reason} onChange={e => setReason(e.target.value)}/>
          <UnderlineInput label="Observaciones" value={observations} onChange={e => setObservations(e.target.value)}/>
        </div>
        {guides.data && !sales.length && <p className="text-xs text-slate-600">No hay guías asociadas a ventas.</p>}
        {warehouses.data?.length === 0 && <p className="text-xs text-slate-600">No hay almacenes activos.</p>}
        {sale && <p className="text-xs text-slate-600">Venta {sale.numeroCompleto}{sale.clienteRazonSocial && ` · ${sale.clienteRazonSocial}`}</p>}
      </DocumentSection>
      <DocumentSection compact title="Productos de la venta">
        {saleId && <QueryState {...detail}/>}
        {rows.length > 0 && <MovementQuantities label="Productos de la venta" rows={rows} quantities={quantities} limitLabel="Devolvible"
          quantityLabel="Recibida" onChange={(id, value) => setDraft(current => ({ ...current, quantities: { ...current.quantities, [id]: value } }))}/>}
        {!saleId && <p className="text-[13px] text-slate-600">Selecciona una venta para consultar las cantidades devolvibles.</p>}
        {sale && !rows.length && <p className="text-[13px] text-slate-600">Esta venta no tiene productos devolvibles.</p>}
      </DocumentSection>
    </MovimientoPage>
    <ConfirmDialog isOpen={nextSale !== null} title="¿Cambiar de venta?" message="Se limpiarán las cantidades recibidas."
      variant="warning" confirmText="Cambiar venta" cancelText="Volver" onClose={() => setNextSale(null)} onConfirm={() => {
        if (nextSale !== null) setDraft(changeSale(nextSale));
        setNextSale(null);
      }}/>
  </>;
}
