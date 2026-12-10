import { DocumentLayout, DocumentSection } from '../../components/comercial/DocumentLayout';
import { DocumentOrigin } from '../../components/comercial/DocumentOrigin';
import { DocumentTotals } from '../../components/comercial/DocumentTotals';
import { fechaDocumento, importeDocumento, nombreMoneda, precioDocumento } from '../../components/comercial/formatoDocumento';
import { DataTable } from '../../components/data/DataTable';
import { DetailField } from '../../components/data/DetailField';
import { PageContainer } from '../../components/layout/PageContainer';
import { useAuth } from '../../context/AuthContext';
import type { CompraResponse } from '../../types/compras';

export function CompraDetalle({ compra }: { compra: CompraResponse }) {
  const { hasModule } = useAuth();
  const { moneda } = compra;

  return <PageContainer header={null} scrollable={false}>
    <DocumentLayout summary={<DocumentTotals title="Resumen de compra" moneda={moneda}
      subtotal={compra.subtotal} descuento={compra.descuentos} total={compra.importeTotal}/>}>
      <DocumentSection title="Información general">
        <div className="grid gap-x-5 gap-y-4 @min-[360px]:grid-cols-2 @min-[520px]:grid-cols-3">
          <DetailField label="Número de compra" value={compra.numeroCompleto}/>
          <div className="@min-[520px]:col-span-2"><DetailField label="Proveedor" value={compra.proveedorRazonSocial}/></div>
          <DetailField label="Fecha de registro" value={fechaDocumento(compra.fechaRegistro)}/>
          {compra.pedidoId
            ? <DocumentOrigin kind="pedido" id={compra.pedidoId} allowed={hasModule('COMPRAS')}/>
            : <DetailField label="Origen" value="Compra directa"/>}
          <DetailField label="Moneda" value={nombreMoneda(moneda)}/>
        </div>
      </DocumentSection>
      <DocumentSection title="Productos">
        <DataTable rows={compra.detalles} columns={[
          { key: 'producto', label: 'Producto', render: item => <div className="space-y-0.5">
            <p className="font-medium">{item.productoNombre}</p>
            <p className="text-xs text-slate-500">{item.codigoProducto}</p>
          </div> },
          { key: 'cantidad', label: 'Cantidad', render: item => <span className="whitespace-nowrap">{item.cantidad} {item.unidadBase}</span> },
          { key: 'precio', label: 'Precio unit.', render: item => <span className="whitespace-nowrap">{precioDocumento(item.precioUnitario, moneda)}</span> },
          { key: 'descuento', label: 'Descuento', render: item => <span className="whitespace-nowrap">{importeDocumento(item.descuento, moneda)}</span> },
          { key: 'total', label: 'Total', render: item => <span className="whitespace-nowrap font-medium">{importeDocumento(item.total, moneda)}</span> },
        ]}/>
      </DocumentSection>
    </DocumentLayout>
  </PageContainer>;
}
