import { useLayoutEffect } from 'react';
import { ArrowLeft, Check, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { fechaDocumento, importeDocumento } from '../../components/comercial/formatoDocumento';
import { DetailField } from '../../components/data/DetailField';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { useAuth } from '../../context/AuthContext';
import type { DocumentoVenta } from '../../types/ventas';
import { greFromSale } from '../movimientos/rutasMovimientos';
import { ProformaPdfButton } from './ProformaPdfButton';
import { accionesVenta, accionDisponible, esVenta, estadoDespacho, estadoProforma, formaPago } from './registroComercial';
import { useDocumentPdf } from './useDocumentPdf';

export function DocumentoRegistrado({ doc, onRestart }: { doc: DocumentoVenta; onRestart: () => void }) {
  const nav = useNavigate();
  const { hasModule } = useAuth();
  const { activeId, download } = useDocumentPdf();
  const canSell = hasModule('VENTAS');
  const canDispatch = canSell || hasModule('ALMACENES');
  const sale = esVenta(doc) ? doc : null;
  const base = sale ? '/ventas' : '/proformas';
  const detail = `${base}/${encodeURIComponent(doc.id)}`;
  const label = sale ? 'Venta registrada' : 'Proforma registrada';
  const factura = sale?.factura;

  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);

  return <PageContainer header={<Breadcrumbs currentLabel={label}/>} showBreadcrumbs={false} scrollable={false}>
    <article className="@container mx-auto w-full max-w-[800px] space-y-3 rounded-xl border border-slate-200 bg-white px-3 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={() => nav(base)}><ArrowLeft size={15}/>
          {sale ? 'Volver a ventas' : 'Volver a proformas'}</Button>
        <Button type="button" size="sm" variant="outline" onClick={onRestart}><Plus size={15}/>
          {sale ? 'Registrar otra venta' : 'Registrar otra proforma'}</Button>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2 text-center">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden="true"><Check size={20}/></span>
        <h1 className="min-w-0 break-words text-base font-semibold text-slate-900 sm:text-lg">{label} correctamente</h1>
      </div>

      {esVenta(doc) ? <>
        <div className="grid gap-x-5 gap-y-3 border-y border-slate-200 py-3 @min-[360px]:grid-cols-2 @min-[520px]:grid-cols-3">
          <DetailField label="Número de venta" value={doc.numeroCompleto}/>
          <DetailField label="Factura" value={factura?.numeroCompleto ?? 'No disponible'}/>
          <DetailField label="Cliente" value={doc.clienteRazonSocial}/>
          <DetailField label="Estado de despacho" value={estadoDespacho(doc)}/>
          <DetailField label="Forma de pago" value={formaPago(doc)}/>
          <DetailField label="Importe total" value={<span className="font-semibold text-[#0058bc]">{importeDocumento(doc.importeTotalOriginal, doc.moneda)}</span>}/>
        </div>
        <div className="mx-auto grid max-w-lg gap-2 @min-[390px]:grid-cols-2">
          <Button type="button" size="sm" className="min-w-0 break-words" disabled={!factura || !canSell}
            isLoading={!!factura && activeId === factura.id} onClick={() => { if (factura && canSell) void download(factura, 'comprobante'); }}>
            Descargar factura
          </Button>
          {accionesVenta.map(({ key, label: actionLabel }) => <Button key={key} type="button" size="sm" variant="outline"
            disabled={!accionDisponible(doc, key, canSell, canDispatch)} onClick={() => {
              if (key === 'gre') void nav(greFromSale(doc.id), { state: { returnToPrevious: true } });
              else void nav(`${detail}?accion=${key}`);
            }}>
            {actionLabel}
          </Button>)}
        </div>
        <div className="space-y-1 text-center">
          <p className="text-xs text-slate-500">{factura ? 'Factura simulada, sin validez tributaria.' : 'La factura no está disponible para esta venta.'}</p>
          <Link to={detail} className="text-sm font-medium text-primary underline">Ver venta</Link>
        </div>
      </> : <>
        <div className="grid gap-x-5 gap-y-3 border-y border-slate-200 py-3 @min-[360px]:grid-cols-2 @min-[520px]:grid-cols-3">
          <DetailField label="Número de proforma" value={doc.numeroCompleto}/>
          <DetailField label="Cliente" value={doc.clienteRazonSocial}/>
          <DetailField label="Estado" value={estadoProforma(doc)}/>
          <DetailField label="Vencimiento" value={fechaDocumento(doc.fechaVencimiento)}/>
          <DetailField label="Productos" value={doc.detalles.length}/>
          <DetailField label="Importe total" value={<span className="font-semibold text-[#0058bc]">{importeDocumento(doc.importeTotal, doc.moneda)}</span>}/>
        </div>
        <div className="flex flex-wrap items-start justify-center gap-2 text-center">
          <Button type="button" size="sm" onClick={() => nav(detail)}>Ver proforma</Button>
          {canSell && <ProformaPdfButton doc={doc}/>}
          {doc.estado === 'VIGENTE' && canSell && <Button type="button" size="sm" variant="outline"
            onClick={() => nav(`/ventas/nuevo?proforma=${encodeURIComponent(doc.id)}`)}>Generar venta</Button>}
        </div>
      </>}
    </article>
  </PageContainer>;
}
