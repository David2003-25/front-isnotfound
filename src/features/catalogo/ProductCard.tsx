import {ImagePlaceholder} from '../../components/ui/ImagePlaceholder';
import {TableActions} from '../../components/data/TableActions';
import type {Producto} from '../../types/catalogo';
import { Button } from '../../components/ui/Button';
export function ProductCard({producto:p,onDetail,onEdit,onToggle}:{producto:Producto;onDetail:()=>void;onEdit:()=>void;onToggle:()=>void}){return <article className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5"><ImagePlaceholder src={p.fotoUrl} alt={p.nombre}/><div className="min-w-0 flex-1"><h2 className="truncate text-sm font-medium text-slate-900">{p.nombre}</h2><p className="truncate text-xs text-slate-500 mt-1">{p.codigoProducto} · {p.categoriaNombre} · {p.unidadMedidaNombre}</p></div><div className="flex flex-col items-center gap-1"><span className="text-sm font-medium tabular-nums">{p.precioUnitarioVenta==null?'—':`S/ ${Number(p.precioUnitarioVenta).toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:4})}`}</span><Button
  type="button"
  variant="outline"
  size="sm"
  onClick={onDetail}
>
  Ver producto
</Button></div><TableActions active={p.estado} onEdit={onEdit} onToggle={onToggle}/></article>}
