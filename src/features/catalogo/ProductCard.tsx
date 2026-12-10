import { precioDocumento } from '../../components/comercial/formatoDocumento';
import { TableActions } from '../../components/data/TableActions';
import { Button } from '../../components/ui/Button';
import { ImagePlaceholder } from '../../components/ui/ImagePlaceholder';
import type { Producto } from '../../types/catalogo';

export function ProductCard({ producto, onDetail, onEdit, onToggle }: {
  producto: Producto; onDetail: () => void; onEdit: () => void; onToggle: () => void;
}) {
  return <article className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 hover:bg-slate-50/70 sm:flex-nowrap">
    <ImagePlaceholder src={producto.fotoUrl} alt={producto.nombre}/>
    <div className="min-w-0 flex-1 basis-1/2 sm:basis-auto">
      <h2 className="wrap-anywhere text-sm font-medium text-slate-900">{producto.nombre}</h2>
      <p className="mt-1 wrap-anywhere text-xs text-slate-500">
        {producto.codigoProducto} · {producto.categoriaNombre} · {producto.unidadMedidaNombre}
      </p>
    </div>
    <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
      <span className="text-right text-sm font-medium tabular-nums">{precioDocumento(producto.precioUnitarioVenta, 'PEN')}</span>
      <Button type="button" variant="outlinePrimary" size="sm" onClick={onDetail}>Ver producto</Button>
      <TableActions active={producto.estado} onEdit={onEdit} onToggle={onToggle}/>
    </div>
  </article>;
}
