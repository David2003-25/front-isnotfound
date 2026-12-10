import { useEffect, useId, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { DocumentInput, DocumentSelect } from '../../components/comercial/DocumentField';
import { DocumentItemsTable } from '../../components/comercial/DocumentItemsTable';
import { DocumentLayout, DocumentSection } from '../../components/comercial/DocumentLayout';
import { DocumentFormActions, DocumentTotals } from '../../components/comercial/DocumentTotals';
import { ProductSelector } from '../../components/comercial/ProductSelector';
import { etiquetaAfectacionIgv } from '../../components/comercial/afectacionIgv';
import { calculateTaxTotals } from '../../components/comercial/calculoImportes';
import { importeDocumento, opcionesMoneda } from '../../components/comercial/formatoDocumento';
import { DetailField } from '../../components/data/DetailField';
import { DiscardChangesDialog } from '../../components/forms/DiscardChangesDialog';
import { PageContainer } from '../../components/layout/PageContainer';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { QueryState } from '../../components/ui/QueryState';
import { useAuth } from '../../context/AuthContext';
import { useFormNavigationGuard } from '../../hooks/useFormNavigationGuard';
import { useResource } from '../../hooks/useResource';
import { catalogoService, productosActivosUrl } from '../../services/catalogoService';
import { ventasService, type TipoVenta } from '../../services/ventasService';
import type { Producto } from '../../types/catalogo';
import type { Moneda } from '../../types/comercial';
import type { Cliente, DocumentoVenta, FormaPago, ItemVenta, ProformaResponse } from '../../types/ventas';
import { esCatalogoVenta, productoSinStock, resolveCatalogoVenta } from './catalogoVenta';
import { options } from './opciones';
import { proformaRegistradaValida, ventaRegistradaValida } from './registroComercial';
import { hoyLima, milisegundosHastaMedianocheLima, vencimientoValido } from './vencimientoProforma';

const formasPago = [{ value: 'CONTADO', label: 'Contado' }, { value: 'CREDITO', label: 'Crédito' }];
const mensajeVencimiento = 'Ingresa una fecha válida, igual o posterior a hoy en Perú.';

function itemsFromProforma(origin?: ProformaResponse): ItemVenta[] {
  return origin?.detalles.map(d => ({
    id: d.id, productoId: d.productoId, nombre: d.productoNombre, unidad: d.unidadBase,
    cantidad: String(d.cantidad), precioUnitario: String(d.precioUnitario), descuento: String(d.descuento),
  })) ?? [];
}

export function VentaForm({ tipo, origin, onRegistered }: {
  tipo: TipoVenta;
  origin?: ProformaResponse;
  onRegistered: (document: DocumentoVenta) => void;
}) {
  const venta = tipo === 'venta';
  const base = venta ? '/ventas' : '/proformas';
  const nav = useNavigate();
  const { usuario } = useAuth();
  const saving = useRef(false);
  const vencimientoInput = useRef<HTMLInputElement>(null);
  const vencimientoErrorId = useId();
  const [cliente, setCliente] = useState(origin?.clienteId ?? '');
  const [moneda, setMoneda] = useState<Moneda>(origin?.moneda ?? 'PEN');
  const [pago, setPago] = useState<FormaPago>('CONTADO');
  const [venc, setVenc] = useState('');
  const [vencimientoIncompleto, setVencimientoIncompleto] = useState(false);
  const [reloj, setReloj] = useState(() => new Date());
  const [obs, setObs] = useState('');
  const [items, setItems] = useState(() => itemsFromProforma(origin));
  const [picker, setPicker] = useState(false);
  const [pendingSelection, setPendingSelection] = useState(false);
  const [confirmation, setConfirmation] = useState<'save' | 'discard' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [checkedCatalog, setCheckedCatalog] = useState<Producto[] | null>(null);
  const [refreshError, setRefreshError] = useState('');

  const clients = useResource<Cliente[]>('/api/cliente/listarActivos');
  const products = useResource<Producto[]>(productosActivosUrl);
  const catalogError = products.error || refreshError;
  const fetchedProducts = checkedCatalog ?? products.data;
  const catalog = !products.loading && !catalogError && esCatalogoVenta(fetchedProducts) ? fetchedProducts : null;
  const catalogIssue = !products.loading && !catalog ? catalogError || 'El catálogo de productos no está disponible.' : '';
  const snapshot = origin?.detalles ?? [];
  const resolved = resolveCatalogoVenta(items, catalog, snapshot);
  const totals = resolved.lines ? calculateTaxTotals(resolved.lines) : null;
  const stockIssue = venta && resolved.lines ? productoSinStock(resolved.lines) : undefined;
  const selectedClient = clients.data?.find(x => x.id === cliente);
  const general = !clients.loading && !clients.error && !!selectedClient && !!usuario?.sucursalId;
  const ready = general && !!totals && items.length > 0 && !stockIssue;
  const errorVencimiento = !venta && (vencimientoIncompleto || !vencimientoValido(venc, reloj));
  const dirty = cliente !== (origin?.clienteId ?? '') || moneda !== (origin?.moneda ?? 'PEN') || pago !== 'CONTADO'
    || !!venc || vencimientoIncompleto || !!obs || JSON.stringify(items) !== JSON.stringify(itemsFromProforma(origin));
  const { blocked, keepEditing, discardAndLeave, allowNavigation } = useFormNavigationGuard(dirty || (picker && !!catalog && pendingSelection), saving);
  const clientOptions = options(clients.data ?? [], x => `${x.ruc} — ${x.razonSocial}`);
  if (origin && !selectedClient) clientOptions.push({ value: origin.clienteId, label: origin.clienteRazonSocial });

  useEffect(() => {
    if (busy && blocked) keepEditing();
  }, [busy, blocked, keepEditing]);

  useEffect(() => {
    if (venta) return;
    let timer: number;
    function actualizarFecha() {
      const now = new Date();
      setReloj(previous => hoyLima(previous) === hoyLima(now) ? previous : now);
      window.clearTimeout(timer);
      timer = window.setTimeout(actualizarFecha, milisegundosHastaMedianocheLima(now));
    }
    actualizarFecha();
    window.addEventListener('focus', actualizarFecha);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', actualizarFecha);
    };
  }, [venta]);

  function validarVencimiento() {
    if (venta) return true;
    const now = new Date();
    const incompleto = vencimientoInput.current?.validity.badInput ?? false;
    setReloj(now);
    setVencimientoIncompleto(incompleto);
    return !incompleto && vencimientoValido(venc, now);
  }

  function reloadCatalog() {
    setCheckedCatalog(null);
    setRefreshError('');
    setError('');
    products.reload();
  }

  function addProducts(ids: string[]) {
    if (!catalog) return;
    setItems(old => {
      const next = [...old];
      for (const id of ids) {
        const product = catalog.find(p => p.id === id);
        if (!product || next.some(i => i.productoId === id)) continue;
        next.push({
          id: product.id, productoId: product.id, nombre: product.nombre, unidad: product.unidadMedidaNombre,
          cantidad: '1', precioUnitario: String(product.precioUnitarioVenta ?? 0), descuento: '0',
        });
      }
      return next;
    });
    setPicker(false);
  }

  function cancel() {
    if (saving.current) return;
    if (dirty) setConfirmation('discard');
    else nav(base);
  }

  async function save() {
    const previewLines = resolved.lines;
    if (saving.current || blocked || !ready || !previewLines) return;
    if (!validarVencimiento()) {
      setConfirmation(null);
      return;
    }
    saving.current = true;
    setBusy(true);
    setError('');
    try {
      let currentCatalog: Producto[];
      try {
        currentCatalog = await catalogoService.listarProductosActivos();
        if (!esCatalogoVenta(currentCatalog)) throw new Error('La respuesta del catálogo es inválida.');
      } catch (e) {
        setRefreshError(e instanceof Error ? e.message : 'No se pudo cargar el catálogo.');
        return;
      }
      setCheckedCatalog(currentCatalog);
      const current = resolveCatalogoVenta(items, currentCatalog, snapshot);
      if (!current.lines) return;

      if (current.lines.some((line, index) => line.tipoAfectacionIgv !== previewLines[index].tipoAfectacionIgv)) {
        setError('Cambió la afectación tributaria de un producto. Revisa los importes actualizados antes de confirmar.');
        return;
      }
      if (venta && productoSinStock(current.lines)) return;

      const common = { clienteId: cliente, moneda, items };
      if (venta) {
        const result = await ventasService.registrarVenta({ ...common, formaPago: pago, proformaId: origin?.id ?? null });
        if (!ventaRegistradaValida(result)) throw new Error('La respuesta de venta es inválida. Revisa el listado para confirmar si se registró.');
        allowNavigation(() => onRegistered(result));
      } else {
        if (!validarVencimiento()) return;
        const result = await ventasService.crearProforma({ ...common, fechaVencimiento: venc || null, observaciones: obs || null });
        if (!proformaRegistradaValida(result)) throw new Error('La respuesta de proforma es inválida. Revisa el listado para confirmar si se registró.');
        allowNavigation(() => onRegistered(result));
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar.');
    } finally {
      setConfirmation(null);
      saving.current = false;
      setBusy(false);
    }
  }

  const lineAmounts = new Map(resolved.lines?.map(line => [line.id, calculateTaxTotals([line])?.total ?? null]));
  const rows = items.map(item => {
    const product = catalog?.find(p => p.id === item.productoId);
    return {
      ...item,
      description: <>
        <p>{product?.codigoProducto ? `${product.codigoProducto} · ` : ''}{item.unidad}</p>
        {product && <p>{etiquetaAfectacionIgv(product.tipoAfectacionIgv)}</p>}
        {venta && product && <p>Disponible: {product.stockDisponible ?? '—'}</p>}
      </>,
      total: lineAmounts.get(item.id) ?? null,
    };
  });

  return <PageContainer header={null} scrollable={false}>
    {error && <Alert type="error" message={error}/>}
    <DocumentLayout summary={<DocumentTotals title={venta ? 'Resumen de venta' : 'Resumen de proforma'} moneda={moneda}
      subtotal={totals?.subtotal ?? null} descuento={totals?.descuentos ?? null} igv={totals?.igv ?? null} total={totals?.total ?? null}>
      <DocumentFormActions ready={ready && !errorVencimiento} busy={busy} onContinue={() => {
        if (validarVencimiento()) setConfirmation('save');
      }} onCancel={cancel}/>
    </DocumentTotals>}>
      <fieldset disabled={busy} className="min-w-0 space-y-4">
        <DocumentSection title="Datos generales">
          <QueryState {...clients}/>
          <div className="grid gap-4 @min-[480px]:grid-cols-[2fr_1fr_1fr]">
            <DocumentSelect label="Cliente" disabled={!!origin} value={cliente} searchable
              options={clientOptions} onChange={e => setCliente(e.target.value)}/>
            {venta ? <DocumentSelect label="Forma de pago" value={pago} options={formasPago}
              onChange={e => { if (e.target.value === 'CONTADO' || e.target.value === 'CREDITO') setPago(e.target.value); }}/>
              : <div className="min-w-0">
                <DocumentInput ref={vencimientoInput} label="Vencimiento" type="date" value={venc} min={hoyLima(reloj)}
                  aria-invalid={errorVencimiento || undefined} aria-describedby={errorVencimiento ? vencimientoErrorId : undefined}
                  onInput={event => {
                    setVenc(event.currentTarget.value);
                    setVencimientoIncompleto(event.currentTarget.validity.badInput);
                    setReloj(new Date());
                  }}/>
                {errorVencimiento && <p id={vencimientoErrorId} role="alert" className="mt-1 text-xs text-rose-700">{mensajeVencimiento}</p>}
              </div>}
            <DocumentSelect label="Moneda" value={moneda} options={opcionesMoneda}
              onChange={e => { if (e.target.value === 'PEN' || e.target.value === 'USD') setMoneda(e.target.value); }}/>
          </div>
          {!venta && <DocumentInput label="Observaciones (opcional)" value={obs} onChange={e => setObs(e.target.value)}/>}
          {origin && <DetailField label="Proforma de origen" value={origin.numeroCompleto}/>}
          {origin && !selectedClient && !clients.loading && !clients.error &&
            <Alert type="error" message="El cliente de la proforma no está disponible en el catálogo de clientes activos."/>}
          {!usuario?.sucursalId && <Alert type="warning" message="Debes tener una sucursal asignada para registrar la operación."/>}
        </DocumentSection>

        <DocumentSection title="Productos" action={<Button type="button" size="sm" disabled={!catalog} onClick={() => setPicker(true)}>
          <Plus size={15}/>Agregar productos
        </Button>}>
          <QueryState loading={products.loading} error={catalogIssue} reload={reloadCatalog}/>
          {catalog && resolved.error && <div className="space-y-2">
            <Alert type="error" message={resolved.error}/>
            <Button type="button" size="sm" variant="outline" onClick={reloadCatalog}>Volver a cargar catálogo</Button>
          </div>}
          {stockIssue && <Alert type="error" message={`Stock disponible insuficiente para ${stockIssue}.`}/>}
          {resolved.lines && !totals && <p className="text-xs text-rose-600">Revisa cantidades, precios y descuentos.</p>}
          <DocumentItemsTable rows={rows} moneda={moneda} includeTax empty="Aún no has agregado productos."
            onChange={(id, field, value) => setItems(old => old.map(item => item.id === id ? { ...item, [field]: value } : item))}
            onRemove={id => setItems(old => old.filter(item => item.id !== id))}/>
        </DocumentSection>
      </fieldset>
    </DocumentLayout>

    <ProductSelector isOpen={picker && !!catalog} options={(catalog ?? []).filter(p => !items.some(i => i.productoId === p.id))
      .map(p => ({ id: p.id, name: p.nombre, code: p.codigoProducto, unit: p.unidadMedidaNombre, photo: p.fotoUrl }))}
      onClose={() => setPicker(false)} onSelect={addProducts} onPendingSelectionChange={setPendingSelection}/>
    <ConfirmDialog isOpen={confirmation === 'save'} onClose={() => { if (!saving.current) setConfirmation(null); }} onConfirm={save}
      title={venta ? 'Confirmar venta' : 'Confirmar proforma'}
      message={`${importeDocumento(totals?.total ?? null, moneda)}. ${venta
        ? 'Se reservarán existencias y se emitirá una factura simulada, sin validez tributaria.'
        : 'Se registrará la proforma sin reservar existencias.'}`}
      confirmText={venta ? 'Registrar venta' : 'Registrar proforma'} cancelText="Volver" isLoading={busy}/>
    <DiscardChangesDialog isOpen={!busy && (confirmation === 'discard' || blocked)}
      onClose={() => { if (blocked) keepEditing(); if (confirmation === 'discard') setConfirmation(null); }}
      onDiscard={() => {
        if (blocked) discardAndLeave();
        else allowNavigation(() => { void nav(base); });
      }}/>
  </PageContainer>;
}
