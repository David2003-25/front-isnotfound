import {ImagePlaceholder} from '../../components/ui/ImagePlaceholder';
import {Plus,RefreshCw} from 'lucide-react';
import {IconButton} from '../../components/ui/IconButton';
import {SearchInput} from '../../components/ui/SearchInput';
import {DateRangeFilter} from '../../components/layout/DateRangeFilter';
import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {useState} from 'react';
import {PageContainer} from '../../components/layout/PageContainer';
import {PageToolbar} from '../../components/layout/PageToolbar';
import { EmptyRecords } from '../../components/data/EmptyRecords';
import {FilterBar} from '../../components/layout/FilterBar';
import {DataTable,type Column} from '../../components/data/DataTable';
import {Pagination} from '../../components/data/Pagination';
import {DetailField} from '../../components/data/DetailField';
import {Button} from '../../components/ui/Button';

import {Select} from '../../components/ui/Select';
import {Dialog} from '../../components/ui/Dialog';
import {QueryState} from '../../components/ui/QueryState';
import {useResource} from '../../hooks/useResource';
import type {Producto} from '../../types/catalogo';
import type {OpcionAlmacen} from '../../types/compras';
import type {StockLocal,Kardex} from '../../types/logistica';
import {AjusteForm} from '../movimientos/LogisticaForms';
import {options} from '../ventas/opciones';
function StockDetail({producto, onClose}: {producto: Producto; onClose: () => void}) {
  const detail = useResource<StockLocal[]>(`/api/inventario/stock/producto/${producto.id}`);
  const cantidades = [
    ['Disponible', producto.stockDisponible],
    ['Físico', producto.stockFisico],
    ['Reservado', producto.stockReservado],
    ['En revisión', producto.stockRevision],
    ['Stock mínimo', producto.stockMinimo],
  ] as const;

  return (
    <div className="[&_[role=dialog]]:max-w-[800px]">
      <Dialog isOpen title="Detalles de stock" onClose={onClose} maxWidth="xl" flushBody>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4 [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent]">
          <div className="flex shrink-0 items-center gap-3">
            <ImagePlaceholder src={producto.fotoUrl} alt={producto.nombre} />
            <div className="min-w-0">
              <p className="text-xs text-slate-500">{producto.codigoProducto}</p>
              <h3 className="break-words text-xl font-semibold text-slate-900">{producto.nombre}</h3>
              <p className="text-sm text-slate-500">{producto.unidadMedidaNombre}</p>
            </div>
          </div>
          <section className="shrink-0 space-y-3 border-t border-slate-200 pt-3">
            <h4 className="text-sm font-semibold text-slate-800">Existencias de la sucursal</h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {cantidades.map(([label, value], index) => (
                <div key={label} className="text-center">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className={`mt-1 font-semibold tabular-nums ${index === 0 ? 'text-2xl text-primary' : 'text-xl text-slate-800'}`}>{value}</p>
                </div>
              ))}
            </div>
          </section>
          <section className="flex min-h-[100px] flex-col gap-3 border-t border-slate-200 pt-3">
            <div className="flex shrink-0 items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-800">Distribución por almacenes</h4>
              {detail.data && <span className="text-xs text-slate-500">{detail.data.length} almacenes</span>}
            </div>
            <QueryState {...detail}/>
            {detail.data && (
              <div className="min-h-0 max-h-[240px] overflow-auto rounded-xl border border-slate-200 bg-white [scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb:hover]:bg-slate-400" tabIndex={0} role="region" aria-label="Existencias por almacén">
                <table className="w-full text-left text-[13px]">
                  <thead className="sticky top-0 z-10 bg-slate-50 text-xs text-slate-600">
                    <tr>
                      {['Almacén','Físico','En revisión','Utilizable'].map((label, index) => <th key={label} scope="col" className={`px-4 py-3 font-medium ${index ? 'text-center' : ''}`}>{label}</th>)}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {detail.data.map(row => (
                      <tr key={row.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-3 text-slate-800">{row.almacenCodigo}</td>
                        <td className="px-4 py-3 text-center tabular-nums text-slate-800">{row.stockFisico}</td>
                        <td className="px-4 py-3 text-center tabular-nums text-slate-800">{row.stockRevision}</td>
                        <td className="px-4 py-3 text-center font-medium tabular-nums text-slate-800">{Number((row.stockFisico - row.stockRevision).toFixed(10))}</td>
                      </tr>
                    ))}
                    {!detail.data.length && <tr><td colSpan={4} className="p-6 text-center text-sm text-slate-500">No se encontraron existencias por almacén.</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
            <p className="shrink-0 text-xs text-slate-500">Las reservas se gestionan por sucursal, no por almacén.</p>
          </section>
        </div>
        <div className="flex shrink-0 justify-end border-t border-slate-200 px-6 py-3">
          <Button variant="outline" size="sm" type="button" onClick={onClose}>Cerrar</Button>
        </div>
      </Dialog>
    </div>
  );
}

export function StockView() {
  const products = useResource<Producto[]>('/api/producto/listarTodo');
  const [q,Q] = useState(''), [filter,F] = useState(''), [id,I] = useState(''), [order,O] = useState('asc'), [cat,C] = useState(''), [unit,U] = useState('');
  const rows = (products.data ?? []).filter(p => `${p.codigoProducto} ${p.nombre}`.toLowerCase().includes(q.trim().toLowerCase()) && (!cat || p.categoriaNombre === cat) && (!unit || p.unidadMedidaNombre === unit) && (!filter || (filter === 'low' ? p.stockDisponible <= p.stockMinimo : p.stockDisponible > p.stockMinimo))).sort((a,b) => order === 'stockAsc' ? a.stockDisponible-b.stockDisponible : order === 'stockDesc' ? b.stockDisponible-a.stockDisponible : (order === 'asc' ? 1 : -1)*a.nombre.localeCompare(b.nombre,'es'));
  const selected = products.data?.find(p => p.id === id);
  return (
    <PageContainer header={
      <FilterBar>
        <SearchInput value={q} onChange={Q} placeholder="Buscar producto o código..."/>
        <Select aria-label="Ordenar" value={order} onChange={e=>O(e.target.value)} options={[{value:'asc',label:'Nombre A–Z'},{value:'desc',label:'Nombre Z–A'},{value:'stockAsc',label:'Menor stock'},{value:'stockDesc',label:'Mayor stock'}]}/>
        <Select aria-label="Nivel de stock" value={filter} onChange={e=>F(e.target.value)} options={[{value:'',label:'Todos'},{value:'low',label:'Stock bajo'},{value:'normal',label:'Stock normal'}]}/>
        <AdvancedFilters count={[cat,unit].filter(Boolean).length}>
          <Select label="Categoría" value={cat} onChange={e=>C(e.target.value)} options={optionsFrom((products.data??[]).map(p=>p.categoriaNombre),'Todas')}/>
          <Select label="Unidad de medida" value={unit} onChange={e=>U(e.target.value)} options={optionsFrom((products.data??[]).map(p=>p.unidadMedidaNombre),'Todas')}/>
        </AdvancedFilters>
        <IconButton label="Actualizar listado" onClick={()=>{Q('');F('');O('asc');C('');U('');I('');products.reload()}}><RefreshCw size={16}/></IconButton>
      </FilterBar>
    }>
      <QueryState {...products}/>
      {products.data && (rows.length ? (
        <div className="space-y-2">
          {rows.map(p => (
            <article key={p.id} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3">
              <ImagePlaceholder src={p.fotoUrl} alt={p.nombre}/>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-slate-900">{p.nombre}</p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                  <span>{p.codigoProducto}</span><span aria-hidden="true">·</span>
                  <span>{p.unidadMedidaNombre}</span><span aria-hidden="true">·</span>
                  <span>Disponible: <strong className="font-semibold tabular-nums text-slate-900">{p.stockDisponible}</strong></span>
                </div>
              </div>
              <Button variant="outline" size="sm" type="button" className="shrink-0" onClick={()=>I(p.id)}>Ver detalles de stock</Button>
            </article>
          ))}
        </div>
      ) : <EmptyRecords/>)}
      {selected && <StockDetail key={selected.id} producto={selected} onClose={()=>I('')}/>}
    </PageContainer>
  );
}

export function AlmacenesReporteView() {
  const wh = useResource<OpcionAlmacen[]>('/api/almacen/listarTodo');
  const products = useResource<Producto[]>('/api/producto/listarTodo');
  const [selected,A] = useState(''), [q,Q] = useState(''), [filter,F] = useState(''), [order,O] = useState('asc');
  const alm = wh.data?.some(w => w.id === selected) ? selected : wh.data?.find(w => w.estado)?.id ?? wh.data?.[0]?.id ?? '';
  const warehouse = wh.data?.find(w => w.id === alm);
  const local = useResource<StockLocal[]>(alm ? `/api/inventario/stock/almacen/${alm}` : null);
  const records = local.data ?? [];
  const catalog = new Map((products.data ?? []).map(p => [p.id, p]));
  const rows = records.filter(p => `${p.productoCodigo} ${p.productoNombre}`.toLowerCase().includes(q.trim().toLowerCase()) && (!filter || (filter === 'with' ? p.stockFisico > 0 : filter === 'zero' ? p.stockFisico === 0 : p.stockRevision > 0))).sort((a,b) => order === 'stockAsc' ? a.stockFisico-b.stockFisico : order === 'stockDesc' ? b.stockFisico-a.stockFisico : (order === 'asc' ? 1 : -1)*a.productoNombre.localeCompare(b.productoNombre,'es'));
  const summary = [
    ['Productos registrados', records.length],
    ['Con existencias', records.filter(p => p.stockFisico > 0).length],
    ['En revisión', records.filter(p => p.stockRevision > 0).length],
  ] as const;
  return (
    <PageContainer header={<>
      <FilterBar>
        <div className="min-w-[160px] flex-1 space-y-1">
          <p className="text-xs text-slate-500">{warehouse?.sucursalNombre ?? 'Sucursal actual'}</p>
          <Select aria-label="Almacén" value={alm} options={[{value:'',label:'Seleccionar almacén'},...(wh.data??[]).map(w=>({value:w.id,label:w.codigo+(w.estado?'':' (Inactivo)')}))]} onChange={e=>{A(e.target.value);Q('');F('')}}/>
        </div>
        <div className="hidden h-10 w-px shrink-0 bg-slate-200 sm:block" aria-hidden="true" />
        <div className="grid min-w-0 flex-[2_1_320px] grid-cols-3 gap-3">
          {summary.map(([label,value]) => <div key={label} className="text-center">
            <p className="text-xs text-slate-500">{label}</p>
            <p className="mt-1 text-lg font-semibold tabular-nums text-slate-900">{alm && !local.data ? '—' : value}</p>
          </div>)}
        </div>
      </FilterBar>
      <FilterBar>
        <SearchInput value={q} onChange={Q} placeholder="Buscar producto o código..."/>
        <Select aria-label="Ordenar" value={order} onChange={e=>O(e.target.value)} options={[{value:'asc',label:'Nombre A–Z'},{value:'desc',label:'Nombre Z–A'},{value:'stockAsc',label:'Menor stock'},{value:'stockDesc',label:'Mayor stock'}]}/>
        <Select aria-label="Existencias" value={filter} options={[{value:'',label:'Todos'},{value:'with',label:'Con existencias'},{value:'zero',label:'Sin existencias'},{value:'review',label:'En revisión'}]} onChange={e=>F(e.target.value)}/>
        <IconButton label="Actualizar listado" onClick={()=>{Q('');F('');O('asc');wh.reload();local.reload();products.reload()}}><RefreshCw size={16}/></IconButton>
      </FilterBar>
    </>}>
      <QueryState {...wh}/>
      {alm ? <>
        <QueryState {...local}/>
        {local.data && (rows.length ? <div className="space-y-2">
          {rows.map(row => {
            const product = catalog.get(row.productoId);
            const quantities = [
              ['Físico',row.stockFisico],
              ['En revisión',row.stockRevision],
              ['Utilizable',Number((row.stockFisico-row.stockRevision).toFixed(10))],
            ] as const;
            return <article key={row.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-nowrap">
              <ImagePlaceholder src={product?.fotoUrl} alt={row.productoNombre}/>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-semibold text-slate-900">{row.productoNombre}</p>
                <p className="mt-1 text-xs text-slate-500">{row.productoCodigo}{product?.unidadMedidaNombre ? ` · ${product.unidadMedidaNombre}` : ''}</p>
              </div>
              <div className="grid w-full grid-cols-3 gap-3 sm:w-[48%] sm:shrink-0">
                {quantities.map(([label,value]) => <div key={label} className="text-center">
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="mt-1 break-words text-base font-semibold tabular-nums text-slate-800">{value}</p>
                </div>)}
              </div>
            </article>;
          })}
        </div> : <EmptyRecords/>)}
      </> : !wh.loading && !wh.error && <EmptyRecords/>}
    </PageContainer>
  );
}
export function KardexView({ajustes=false}:{ajustes?:boolean}){const products=useResource<Producto[]>('/api/producto/listarTodo'),wh=useResource<OpcionAlmacen[]>('/api/almacen/listarTodo');const [prod,P]=useState(''),[alm,A]=useState(''),[tipo,T]=useState(''),[from,F]=useState(''),[to,E]=useState(''),[q,Q]=useState(''),[page,N]=useState(0),[newForm,M]=useState(false),[selected,S]=useState<Kardex|null>(null);const [origin,G]=useState(''),[actor,U]=useState(''),[order,O]=useState('desc');const params=new URLSearchParams();if(prod)params.set('productoId',prod);if(alm)params.set('almacenId',alm);if(tipo)params.set('tipo',tipo);if(from)params.set('desde',from+'T00:00:00');if(to)params.set('hasta',to+'T23:59:59.999999');const resource=useResource<Kardex[]>(`/api/inventario/kardex?${params}`);const rows=(resource.data??[]).filter(r=>(!ajustes||r.origenTipo==='AJUSTE')&&(!origin||r.origenTipo===origin)&&(!actor||r.usuarioNombre===actor)&&`${r.productoNombre} ${r.almacenCodigo} ${r.descripcion} ${r.origenTipo}`.toLowerCase().includes(q.toLowerCase())).sort((a,b)=>order==='asc'?a.fechaMovimiento.localeCompare(b.fechaMovimiento):b.fechaMovimiento.localeCompare(a.fechaMovimiento));const count=Math.ceil(rows.length/20),current=Math.min(page,Math.max(0,count-1));const columns:Column<Kardex>[]=[{key:'fecha',label:'Fecha',render:r=>r.fechaMovimiento.replace('T',' ').slice(0,16)},{key:'producto',label:'Producto',render:r=>r.productoNombre},{key:'almacen',label:'Almacén',render:r=>r.almacenCodigo},{key:'origen',label:'Origen',render:r=>r.origenTipo},{key:'tipo',label:'Tipo',render:r=>r.tipo==='EN'?'Entrada':'Salida'},{key:'inicio',label:'Inicial',render:r=>r.stockInicial},{key:'qty',label:'Cantidad',render:r=>r.cantidad},{key:'fin',label:'Final',render:r=>r.stockResultante},{key:'a',label:'',render:r=><Button variant="ghost" size="sm" onClick={()=>S(r)}>Ver</Button>}];return <PageContainer header={<>{ajustes&&<PageToolbar><Button onClick={()=>M(true)}><Plus size={16}/>Nuevo ajuste</Button></PageToolbar>}<FilterBar><SearchInput value={q} onChange={v=>{Q(v);N(0)}}/><Select aria-label="Producto" searchable value={prod} options={[{value:'',label:'Todos los productos'},...options(products.data??[],p=>p.nombre).slice(1)]} onChange={e=>{P(e.target.value);N(0)}}/><Select aria-label="Almac?n" searchable value={alm} options={[{value:'',label:'Todos los almacenes'},...options(wh.data??[],w=>w.codigo).slice(1)]} onChange={e=>{A(e.target.value);N(0)}}/><Select aria-label="Tipo de movimiento" value={tipo} options={[{value:'',label:'Todos'},{value:'EN',label:'Entrada'},{value:'SA',label:'Salida'}]} onChange={e=>{T(e.target.value);N(0)}}/><DateRangeFilter desde={from} hasta={to} onDesde={v=>{F(v);N(0)}} onHasta={v=>{E(v);N(0)}}/><AdvancedFilters count={[origin,actor,order==='asc'?order:''].filter(Boolean).length}><Select label="Ordenar" value={order} onChange={e=>{O(e.target.value);N(0)}} options={[{value:'desc',label:'Más recientes'},{value:'asc',label:'Más antiguos'}]}/>{!ajustes&&<Select label="Origen" value={origin} onChange={e=>{G(e.target.value);N(0)}} options={optionsFrom((resource.data??[]).map(r=>r.origenTipo),'Todos')}/>}<Select label="Usuario" value={actor} onChange={e=>{U(e.target.value);N(0)}} options={optionsFrom((resource.data??[]).map(r=>r.usuarioNombre),'Todos')}/></AdvancedFilters><IconButton label="Actualizar listado" onClick={()=>{P('');A('');T('');F('');E('');Q('');G('');U('');O('desc');N(0);resource.reload()}}><RefreshCw size={16}/></IconButton></FilterBar></>}><QueryState {...products}/><QueryState {...wh}/><QueryState {...resource}/>{resource.data&&<><DataTable rows={ajustes?rows:rows.slice(current*20,current*20+20)} columns={columns}/>{!ajustes&&<Pagination page={current} totalPages={count} totalElements={rows.length} onChange={N}/>}</>}{newForm&&<AjusteForm onClose={()=>M(false)} onSaved={resource.reload}/>} {selected&&<Dialog isOpen title="Detalle del movimiento" onClose={()=>S(null)} maxWidth="lg"><div className="grid grid-cols-2 gap-3">{[['Producto',selected.productoNombre],['Almacén',selected.almacenCodigo],['Usuario',selected.usuarioNombre],['Fecha',selected.fechaMovimiento],['Tipo',selected.tipo],['Origen',selected.origenTipo],['Documento origen (ID)',selected.documentoOrigenId],['Stock inicial',selected.stockInicial],['Cantidad',selected.cantidad],['Stock resultante',selected.stockResultante],['Descripción',selected.descripcion]].map(([label,value])=><DetailField key={label} label={String(label)} value={value}/>)}</div></Dialog>}</PageContainer>}
