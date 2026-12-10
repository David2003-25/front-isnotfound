import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DocumentLayout, DocumentSection } from '../../components/comercial/DocumentLayout';
import { DocumentOrigin } from '../../components/comercial/DocumentOrigin';
import { DocumentTotals } from '../../components/comercial/DocumentTotals';
import { etiquetaAfeccionHistorica } from '../../components/comercial/afectacionIgv';
import { fechaDocumento, importeDocumento, nombreMoneda, precioDocumento } from '../../components/comercial/formatoDocumento';
import { DataTable } from '../../components/data/DataTable';
import { etiquetaCodigo, presentacionEstado } from '../../components/data/estados';
import { DetailField } from '../../components/data/DetailField';
import { PageContainer } from '../../components/layout/PageContainer';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Dialog } from '../../components/ui/Dialog';
import { QueryState } from '../../components/ui/QueryState';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import { useToast } from '../../hooks/useToast';
import { ventasService, type TipoVenta } from '../../services/ventasService';
import type { Comprobante, DocumentoResumen, DocumentoVenta, VentaResponse } from '../../types/ventas';
import { greFromSale } from '../movimientos/rutasMovimientos';
import { NotaForm } from './DocumentosAsociados';
import { ProformaPdfButton } from './ProformaPdfButton';
import { accionesVenta, accionDisponible, esVenta, estadoDespacho, estadoProforma, formaPago, importeEmitido, puedeGestionarProforma, type AccionVenta } from './registroComercial';
import { useDocumentPdf } from './useDocumentPdf';

function ComprobanteDetalle({ doc, onClose }: { doc: DocumentoResumen; onClose: () => void }) {
  const resource = useResource<Comprobante>(`/api/comprobante/buscar/${doc.id}`);
  const x = resource.data;

  return <Dialog isOpen title={doc.numeroCompleto} maxWidth="xl" onClose={onClose}>
    <QueryState {...resource}/>
    {x && <div className="space-y-3">
      <p>{etiquetaCodigo(x.tipoDocumento)} · {fechaDocumento(x.fechaEmision)}</p>
      <p className="text-xs text-slate-500">Comprobante simulado.</p>
      <DataTable rows={x.detalles} columns={[
        { key: 'p', label: 'Producto', render: d => d.nombreProducto },
        { key: 'q', label: 'Cantidad', align: 'number', render: d => d.cantidad },
        { key: 'af', label: 'Afectación', render: d => etiquetaAfeccionHistorica(d.tipoAfeccion) },
        { key: 'igv', label: 'IGV', align: 'number', render: d => importeDocumento(d.igv, x.moneda) },
        { key: 't', label: 'Total', align: 'number', render: d => importeDocumento(d.total, x.moneda) },
      ]}/>
      <div className="grid grid-cols-2 gap-3">
        <DetailField label="Subtotal" value={importeDocumento(x.subtotal, x.moneda)}/>
        <DetailField label="Descuento" value={importeDocumento(x.descuento, x.moneda)}/>
        <DetailField label="IGV" value={importeDocumento(x.igv, x.moneda)}/>
        <DetailField label="Total" value={importeDocumento(x.importeTotal, x.moneda)}/>
      </div>
    </div>}
  </Dialog>;
}

function DocumentosDeVenta({ venta, canSell, canDispatch, onConsult }: {
  venta: VentaResponse;
  canSell: boolean;
  canDispatch: boolean;
  onConsult: (doc: DocumentoResumen) => void;
}) {
  const { activeId, download } = useDocumentPdf();
  const documents = [
    ...(venta.factura ? [{ doc: venta.factura, kind: 'comprobante' as const, label: 'Factura' }] : []),
    ...venta.guiasRemision.map(doc => ({ doc, kind: 'gre' as const, label: 'Guía de remisión' })),
    ...venta.notasCredito.map(doc => ({ doc, kind: 'comprobante' as const, label: 'Nota de crédito' })),
    ...venta.notasDebito.map(doc => ({ doc, kind: 'comprobante' as const, label: 'Nota de débito' })),
    ...venta.devoluciones.map(doc => ({ doc, kind: 'devolucion' as const, label: 'Devolución' })),
  ];

  return <DocumentSection title="Documentos asociados">
    {documents.length ? <>
      <ul className="divide-y divide-slate-200">
        {documents.map(({ doc, kind, label }) => <li key={doc.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
          <div className="min-w-0">
            <p className="break-words text-sm font-medium">{label} · {doc.numeroCompleto}</p>
            <p className="break-words text-xs text-slate-500">{fechaDocumento(doc.fecha)}{doc.estado
              ? ` · ${kind === 'devolucion' ? presentacionEstado('devolucion', doc.estado).label : etiquetaCodigo(doc.estado)}` : ''}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {kind === 'comprobante' && canSell &&
              <Button type="button" size="sm" variant="outline" onClick={() => onConsult(doc)}>Consultar</Button>}
            {(kind === 'comprobante' && canSell || kind === 'gre' && canDispatch) &&
              <Button type="button" size="sm" aria-label={`Descargar PDF de ${doc.numeroCompleto}`}
                disabled={!!activeId && activeId !== doc.id} isLoading={activeId === doc.id}
                onClick={() => void download(doc, kind)}>PDF</Button>}
          </div>
        </li>)}
      </ul>
      {documents.some(({ kind }) => kind !== 'devolucion') &&
        <p className="text-xs text-slate-500">PDF simulados, sin validez tributaria.</p>}
    </> : <p className="text-sm text-slate-500">Sin documentos asociados.</p>}
  </DocumentSection>;
}

export function DocumentoVentaDetalle({ tipo }: { tipo: TipoVenta }) {
  const { id } = useParams();
  const [params, setParams] = useSearchParams();
  const resource = useResource<DocumentoVenta>(id ? `/api/${tipo}/buscar/${encodeURIComponent(id)}` : null);
  const nav = useNavigate();
  const { hasModule } = useAuth();
  const canSell = hasModule('VENTAS');
  const canDispatch = canSell || hasModule('ALMACENES');
  const [doc, setDoc] = useState<DocumentoResumen | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);
  const toast = useToast();
  const action = accionesVenta.find(({ key }) => key === params.get('accion'))?.key;

  function changeAction(value?: AccionVenta) {
    const next = new URLSearchParams(params);
    if (value) next.set('accion', value);
    else next.delete('accion');
    setParams(next, { replace: !value });
  }

  const x = resource.data;
  if (!x || resource.loading || resource.error) return <PageContainer header={null} scrollable={false}>
    <QueryState {...resource} error={resource.error || (!resource.loading ? 'No se encontró el documento.' : '')}/>
  </PageContainer>;

  const venta = esVenta(x) ? x : null;
  const proforma = esVenta(x) ? null : x;
  const canManageQuote = proforma && puedeGestionarProforma(proforma, canSell);
  const enabledAction = venta && action && accionDisponible(venta, action, canSell, canDispatch) ? action : undefined;
  const moneda = x.moneda;
  const rows: (DocumentoVenta['detalles'][number] & { despacho: { despachado: number; pendiente: number } | null })[] = venta
    ? venta.detalles.map(d => ({ ...d, despacho: { despachado: d.cantidadDespachada, pendiente: d.cantidadPendiente } }))
    : x.detalles.map(d => ({ ...d, despacho: null }));

  async function cancelQuote() {
    if (!proforma || !canManageQuote || cancelBusy) return;
    setCancelBusy(true);
    try {
      await ventasService.cancelar(proforma.id);
      toast.success('Proforma cancelada.');
      setCancelOpen(false);
      resource.reload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cancelar la proforma.');
    } finally {
      setCancelBusy(false);
    }
  }

  return <PageContainer header={null} scrollable={false}>
    {venta && action && !enabledAction && <Alert type="warning" message="La acción solicitada no está disponible para esta venta."/>}
    <DocumentLayout summary={<DocumentTotals title={venta ? 'Resumen de venta' : 'Resumen de proforma'} moneda={moneda}
      subtotal={x.subtotal} descuento={x.descuento} igv={x.igv} total={importeEmitido(x)}
      vigente={venta?.importeVigente}>
      {proforma && <>
        {canManageQuote && <Button type="button" size="sm" className="w-full"
          onClick={() => nav(`/ventas/nuevo?proforma=${encodeURIComponent(proforma.id)}`)}>Generar venta</Button>}
        {canSell && <ProformaPdfButton doc={proforma} label="Descargar PDF" fullWidth/>}
        {canManageQuote && <Button type="button" variant="outline" size="sm" className="w-full"
          onClick={() => setCancelOpen(true)}>Cancelar proforma</Button>}
      </>}
      {venta && accionesVenta.map(({ key, label }) => <Button type="button" key={key} size="sm"
        variant={key === 'gre' ? 'primary' : 'outline'} className="w-full" disabled={!accionDisponible(venta, key, canSell, canDispatch)}
        onClick={() => {
          if (key === 'gre') void nav(greFromSale(venta.id), { state: { returnToPrevious: true } });
          else changeAction(key);
        }}>{label}</Button>)}
    </DocumentTotals>}>
      <DocumentSection title="Información general">
        <div className="grid gap-x-5 gap-y-4 @min-[360px]:grid-cols-2 @min-[520px]:grid-cols-3">
          <DetailField label={venta ? 'Número de venta' : 'Número de proforma'} value={x.numeroCompleto}/>
          <div className="@min-[520px]:col-span-2"><DetailField label="Cliente" value={x.clienteRazonSocial}/></div>
          <DetailField label="Fecha de registro" value={fechaDocumento(venta?.fechaVenta ?? proforma?.fechaProforma ?? null)}/>
          {proforma && <DetailField label="Vencimiento" value={fechaDocumento(proforma.fechaVencimiento)}/>}
          <DetailField label="Moneda" value={nombreMoneda(moneda)}/>
          {venta && <DetailField label="Forma de pago" value={formaPago(venta)}/>}
          {venta && <DetailField label="Estado de despacho" value={estadoDespacho(venta)}/>}
          {proforma && <DetailField label="Estado" value={estadoProforma(proforma)}/>}
          {venta?.proformaId && <DocumentOrigin kind="proforma" id={venta.proformaId} allowed={canSell}/>}
          {proforma?.observaciones && <div className="col-span-full">
            <DetailField label="Observaciones" value={<span className="whitespace-pre-wrap">{proforma.observaciones}</span>}/>
          </div>}
        </div>
      </DocumentSection>

      <DocumentSection title="Productos">
        <DataTable rows={rows} columns={[
          { key: 'p', label: 'Producto', render: d => <div className="space-y-0.5">
            <p className="font-medium">{d.productoNombre}</p>
            <p className="text-xs text-slate-500">{d.productoCodigo} · {etiquetaAfeccionHistorica(d.tipoAfeccion)}</p>
            {d.despacho && <p className="text-xs text-slate-500">
              Despachado: {d.despacho.despachado} · Pendiente: {d.despacho.pendiente}
            </p>}
          </div> },
          { key: 'q', label: 'Cantidad', align: 'number', render: d => <>{d.cantidad} {d.unidadBase}</> },
          { key: 'price', label: 'Precio unit.', align: 'number', render: d => precioDocumento(d.precioUnitario, moneda) },
          { key: 'd', label: 'Descuento', align: 'number', render: d => importeDocumento(d.descuento, moneda) },
          { key: 'igv', label: 'IGV', align: 'number', render: d => importeDocumento(d.igv, moneda) },
          { key: 't', label: 'Total', align: 'number', render: d => <span className="font-medium">{importeDocumento(d.total, moneda)}</span> },
        ]}/>
      </DocumentSection>
      {venta && <DocumentosDeVenta venta={venta} canSell={canSell} canDispatch={canDispatch} onConsult={setDoc}/>}
    </DocumentLayout>
    {venta && enabledAction === 'gre' && <Navigate to={greFromSale(venta.id)} replace/>}
    {venta?.factura && (enabledAction === 'nc' || enabledAction === 'nd') &&
      <NotaForm key={enabledAction} venta={venta} factura={venta.factura} credito={enabledAction === 'nc'} onClose={() => changeAction()} onSaved={resource.reload}/>}
    {doc && <ComprobanteDetalle doc={doc} onClose={() => setDoc(null)}/>}
    <ConfirmDialog isOpen={cancelOpen && !!canManageQuote} title="Cancelar proforma" message="¿Confirmas la cancelación de la proforma?"
      isLoading={cancelBusy} onClose={() => { if (!cancelBusy) setCancelOpen(false); }} onConfirm={cancelQuote}/>
  </PageContainer>;
}
