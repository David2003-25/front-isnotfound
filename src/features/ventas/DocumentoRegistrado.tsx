import { useLayoutEffect } from 'react';
import { ArrowLeft, Check, Download, Plus } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { etiquetaAfeccionHistorica } from '../../components/comercial/afectacionIgv';
import { cantidadDocumento, fechaDocumento, importeDocumento, nombreMoneda } from '../../components/comercial/formatoDocumento';
import { CellLines, DataTable } from '../../components/data/DataTable';
import { StatusBadge } from '../../components/data/StatusBadge';
import { Breadcrumbs } from '../../components/layout/Breadcrumbs';
import { PageContainer } from '../../components/layout/PageContainer';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { QueryState } from '../../components/ui/QueryState';
import { useAuth } from '../../context/AuthContext';
import { useResource } from '../../hooks/useResource';
import type { TipoVenta } from '../../services/ventasService';
import type { Empresa } from '../../types/empresa';
import type { Comprobante, DocumentoVenta } from '../../types/ventas';
import { greFromSale } from '../movimientos/rutasMovimientos';
import { accionDisponible, esVenta, formaPago, importeEmitido, puedeGestionarProforma, resumenDisponible, type RegistroDocumento } from './registroComercial';
import { useDocumentPdf } from './useDocumentPdf';

function ResumenRegistro({ doc }: { doc: DocumentoVenta }) {
  const nav = useNavigate();
  const { usuario, hasModule } = useAuth();
  const { activeId, download } = useDocumentPdf();
  const canSell = hasModule('VENTAS');
  const canDispatch = canSell || hasModule('ALMACENES');
  const sale = esVenta(doc) ? doc : null;
  const proforma = esVenta(doc) ? null : doc;
  const factura = sale?.factura;
  const empresa = useResource<Empresa>(hasModule('EMPRESA') ? '/api/empresa' : null);
  const comprobante = useResource<Comprobante>(factura && canSell ? `/api/comprobante/buscar/${encodeURIComponent(factura.id)}` : null);
  const emisor = comprobante.data?.emisorRazonSocial || empresa.data?.razonSocial;
  const nombreComercial = empresa.data?.nombreComercial;
  const comercio = nombreComercial && nombreComercial !== emisor ? nombreComercial : null;
  const tipo = sale ? 'Venta' : 'Proforma';
  const detail = `/${sale ? 'ventas' : 'proformas'}/${encodeURIComponent(doc.id)}`;
  const pdf = canSell ? sale ? factura : doc : null;
  const amount = (value: number) => importeDocumento(value, doc.moneda);

  return <>
    <article className="min-w-0 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
      <header className="flex items-center gap-2.5 px-4 py-3 sm:px-5">
        <span className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-50 text-emerald-700" aria-hidden="true"><Check size={15}/></span>
        <h1 className="text-sm font-semibold text-slate-900 sm:text-base">{tipo} registrada correctamente</h1>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-5">
        <div className="min-w-0 flex-1 space-y-0.5 wrap-anywhere">
          {emisor && <p className="text-base font-semibold leading-tight text-slate-900">{emisor}</p>}
          {comercio && <p className="text-xs text-slate-600">{comercio}</p>}
          {usuario?.sucursalNombre && <p className="text-xs text-slate-600">{usuario.sucursalNombre}</p>}
        </div>
        <div className="min-w-36 rounded-lg border border-slate-200 px-3 py-2 text-center">
          <p className="text-xs font-medium uppercase tracking-wide text-slate-600">{factura ? 'Factura' : tipo}</p>
          <p className="wrap-anywhere font-semibold tabular-nums text-[#0058bc]">{factura?.numeroCompleto ?? doc.numeroCompleto}</p>
          {factura && <p className="wrap-anywhere text-xs text-slate-600">Venta {doc.numeroCompleto}</p>}
          {proforma && <StatusBadge domain="proforma" code={proforma.estado}/>}
        </div>
      </div>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-2 px-4 py-3 sm:px-5">
        <div className="min-w-0"><dt className="text-xs text-slate-600">Cliente</dt><dd className="wrap-anywhere text-sm">{doc.clienteRazonSocial}</dd></div>
        <div className="min-w-0"><dt className="text-xs text-slate-600">Fecha de emisión</dt><dd className="text-sm">{fechaDocumento(sale?.fechaVenta ?? proforma?.fechaProforma)}</dd></div>
        {sale && <div className="min-w-0"><dt className="text-xs text-slate-600">Forma de pago</dt><dd className="text-sm">{formaPago(sale)}</dd></div>}
        <div className="min-w-0"><dt className="text-xs text-slate-600">Moneda</dt><dd className="text-sm">{nombreMoneda(doc.moneda)}</dd></div>
        {proforma && <div className="min-w-0"><dt className="text-xs text-slate-600">Vencimiento</dt><dd className="text-sm">{fechaDocumento(proforma.fechaVencimiento, 'Sin vencimiento')}</dd></div>}
      </dl>
      <div className="space-y-3 px-4 py-3 sm:px-5">
        <DataTable label="Productos del documento" rows={doc.detalles} columns={[
          { key: 'producto', label: 'Producto', render: item => <CellLines main={item.productoNombre}
            secondary={[item.productoCodigo, item.unidadBase, item.tipoAfeccion && etiquetaAfeccionHistorica(item.tipoAfeccion)].filter(Boolean).join(' · ')}/> },
          { key: 'cantidad', label: 'Cant.', align: 'number', render: item => cantidadDocumento(item.cantidad) },
          { key: 'importe', label: 'Importe', align: 'number', render: item => amount(item.total) },
        ]}/>
        <dl className="ml-auto w-full max-w-64 space-y-1.5 text-[13px] tabular-nums">
          <div className="flex justify-between gap-3"><dt className="text-slate-600">Subtotal</dt><dd className="text-right">{amount(doc.subtotal)}</dd></div>
          {doc.descuento !== 0 && <div className="flex justify-between gap-3"><dt className="text-slate-600">Descuento</dt><dd className="text-right">{amount(doc.descuento)}</dd></div>}
          <div className="flex justify-between gap-3"><dt className="text-slate-600">IGV</dt><dd className="text-right">{amount(doc.igv)}</dd></div>
          <div className="flex justify-between gap-3 border-t border-slate-200 pt-1.5 text-base font-semibold text-[#0058bc]">
            <dt>Total</dt><dd className="text-right">{amount(importeEmitido(doc))}</dd>
          </div>
        </dl>
      </div>
    </article>
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => nav(detail)}>Ver {tipo.toLowerCase()}</Button>
      {pdf && <Button type="button" size="sm" variant="outline" isLoading={activeId === pdf.id}
        onClick={() => void download(pdf, sale ? 'comprobante' : 'proforma')}>
        <Download size={15} aria-hidden="true"/>{sale ? 'Descargar factura' : 'Descargar PDF'}
      </Button>}
      {sale && accionDisponible(sale, 'gre', canSell, canDispatch) && <Button type="button" size="sm"
        onClick={() => void nav(greFromSale(sale.id), { state: { returnToPrevious: true } })}>Generar GRE</Button>}
      {proforma && puedeGestionarProforma(proforma, canSell) && <Button type="button" size="sm"
        onClick={() => void nav(`/ventas/nuevo?proforma=${encodeURIComponent(proforma.id)}`)}>Generar venta</Button>}
    </div>
  </>;
}

export function DocumentoRegistrado({ tipo, registro, onRestart }: {
  tipo: TipoVenta;
  registro: RegistroDocumento;
  onRestart: () => void;
}) {
  const venta = tipo === 'venta';
  const base = venta ? '/ventas' : '/proformas';
  const label = venta ? 'Venta registrada' : 'Proforma registrada';
  const detail = useResource<DocumentoVenta>(registro.id && !registro.documento ? `/api/${tipo}/buscar/${encodeURIComponent(registro.id)}` : null);
  const doc = registro.documento ?? (resumenDisponible(detail.data, tipo) && detail.data.id === registro.id ? detail.data : null);
  useLayoutEffect(() => { window.scrollTo(0, 0); }, []);

  return <PageContainer header={<Breadcrumbs currentLabel={label}/>} showBreadcrumbs={false} scrollable={false}>
    <div className="mx-auto w-full max-w-[800px] space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link to={base} className="inline-flex items-center gap-1.5 rounded-md px-1 py-1.5 text-xs font-medium text-[#0058bc] hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-primary">
          <ArrowLeft size={15} aria-hidden="true"/>Volver a {venta ? 'ventas' : 'proformas'}
        </Link>
        {doc && <Button type="button" size="sm" variant="outline" onClick={onRestart}><Plus size={15} aria-hidden="true"/>
          {venta ? 'Nueva venta' : 'Nueva proforma'}
        </Button>}
      </div>
      {doc ? <ResumenRegistro doc={doc}/> : registro.id ? <QueryState {...detail}
        error={detail.error || (!detail.loading ? 'El registro se guardó, pero no se pudo cargar el resumen. Reintenta la consulta o revisa el listado.' : '')}/>
        : <Alert type="warning" message="El servidor aceptó la operación, pero no devolvió el identificador. Revisa el listado antes de volver a registrarla."/>}
    </div>
  </PageContainer>;
}
