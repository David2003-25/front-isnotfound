import { DatePicker } from '../../components/forms/DatePicker';
import {DateRangeFilter} from '../../components/layout/DateRangeFilter';
import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {useState} from 'react';import {useNavigate,useParams,useSearchParams} from 'react-router-dom';import {Plus,RefreshCw} from 'lucide-react';import {PageContainer} from '../../components/layout/PageContainer';import {PageToolbar} from '../../components/layout/PageToolbar';import {BackLink} from '../../components/layout/BackLink';import {FilterBar} from '../../components/layout/FilterBar';import {SearchInput} from '../../components/ui/SearchInput';import {Select} from '../../components/ui/Select';import {Input} from '../../components/ui/Input';import {IconButton} from '../../components/ui/IconButton';import {Button} from '../../components/ui/Button';import {QueryState} from '../../components/ui/QueryState';import {ConfirmDialog} from '../../components/ui/ConfirmDialog';import {DataTable} from '../../components/data/DataTable';import {TableActions} from '../../components/data/TableActions';import {useResource} from '../../hooks/useResource';import {useToast} from '../../hooks/useToast';import {comprasService,type TipoOperacion} from '../../services/comprasService';import type {DocumentoCompra,PedidoResponse} from '../../types/compras';import {CompraPedidoForm} from './CompraPedidoForm';
import { PedidoNuevoView } from './PedidoNuevoView';
import { PedidoDetalleView } from './PedidoDetalleView';
import { CompraDetalle } from './CompraDetalle';
const pedidoState=(d:DocumentoCompra)=>'estado' in d?d.estado:undefined;
const fechaEstimada=(d:DocumentoCompra)=>'fechaEstimada' in d?d.fechaEstimada:null;
const money=(n:number,m:string)=>`${m==='PEN'?'S/':'US$'} ${Number(n).toFixed(2)}`;const estado=(s?:string)=>s==='REGISTRADO'?'Pendiente':s==='ATENDIDO'?'Atendido':s==='CANCELADO'?'Cancelado':'—';
export function DocumentosView({ tipo }: { tipo: TipoOperacion}){const compra=tipo==='compra',plural=compra?'Compras':'Pedidos',base=`/${plural.toLowerCase()}`,nav=useNavigate(),toast=useToast();const r=useResource<DocumentoCompra[]>(`/api/${tipo}/listarTodo`);

  const [search,setSearch]=useState(''),[status,setStatus]=useState(''),[order,setOrder]=useState('desc'),[from,setFrom]=useState(''),[to,setTo]=useState(''),[target,setTarget]=useState<DocumentoCompra|null>(null),[busy,setBusy]=useState(false);const [prov,P]=useState(''),[currency,C]=useState(''),[actor,U]=useState(''),[origin,O]=useState(''),[min,M]=useState(''),[max,X]=useState('');const [dueFrom,DF]=useState(''),[dueTo,DT]=useState('');const rows=(r.data??[]).filter(d=>{const due=fechaEstimada(d);return `${d.numeroCompleto} ${d.proveedorRazonSocial}`.toLowerCase().includes(search.toLowerCase())&&(!status||pedidoState(d)===status)&&(!prov||d.proveedorRazonSocial===prov)&&(!currency||d.moneda===currency)&&(!actor||d.usuarioNombre===actor)&&(!origin||!!('pedidoId' in d ? d.pedidoId : null)===(origin==='pedido'))&&(!min||d.importeTotal>=Number(min))&&(!max||d.importeTotal<=Number(max))&&(!dueFrom||!!due&&due>=dueFrom)&&(!dueTo||!!due&&due<=dueTo)&&(!from||d.fechaRegistro.slice(0,10)>=from)&&(!to||d.fechaRegistro.slice(0,10)<=to)}).sort((a,b)=>order==='totalAsc'?a.importeTotal-b.importeTotal:order==='totalDesc'?b.importeTotal-a.importeTotal:order==='numAsc'?a.numeroCompleto.localeCompare(b.numeroCompleto,'es',{numeric:true}):order==='numDesc'?b.numeroCompleto.localeCompare(a.numeroCompleto,'es',{numeric:true}):(order==='desc'?-1:1)*a.fechaRegistro.localeCompare(b.fechaRegistro));async function cancel(){if(!target||busy)return;setBusy(true);try{await comprasService.cancelarPedido(target.id);toast.success('Pedido cancelado.');setTarget(null);r.reload()}catch(e){toast.error(e instanceof Error?e.message:'No se pudo cancelar.')}finally{setBusy(false)}}return <PageContainer header={<><PageToolbar filters={<FilterBar><SearchInput value={search} onChange={setSearch}/><Select aria-label="Ordenar" value={order} onChange={e=>setOrder(e.target.value)} options={[{value:'desc',label:'Más recientes'},{value:'asc',label:'Más antiguos'},{value:'numAsc',label:'Número A–Z'},{value:'numDesc',label:'Número Z–A'},{value:'totalAsc',label:'Menor importe nominal'},{value:'totalDesc',label:'Mayor importe nominal'}]}/>{!compra&&<Select aria-label="Estado" value={status} onChange={e=>setStatus(e.target.value)} options={[{value:'',label:'Todos'},{value:'REGISTRADO',label:'Pendiente'},{value:'ATENDIDO',label:'Atendido'},{value:'CANCELADO',label:'Cancelado'}]}/>}<DateRangeFilter desde={from} hasta={to} onDesde={setFrom} onHasta={setTo}/><AdvancedFilters count={[dueFrom,dueTo,prov,currency,actor,origin,min,max].filter(Boolean).length}><Select label="Proveedor" value={prov} onChange={e=>P(e.target.value)} options={optionsFrom((r.data??[]).map(d=>d.proveedorRazonSocial),'Todos')}/><Select label="Moneda" value={currency} onChange={e=>C(e.target.value)} options={optionsFrom(['PEN','USD'],'Todas')}/><Select label="Registrado por" value={actor} onChange={e=>U(e.target.value)} options={optionsFrom((r.data??[]).map(d=>d.usuarioNombre),'Todos')}/>{compra&&<Select label="Origen" value={origin} onChange={e=>O(e.target.value)} options={[{value:'',label:'Todos'},{value:'pedido',label:'Desde pedido'},{value:'directa',label:'Directa'}]}/>}<Input label="Importe mínimo nominal" type="number" min="0" value={min} onChange={e=>M(e.target.value)}/><Input label="Importe máximo nominal" type="number" min="0" value={max} onChange={e=>X(e.target.value)}/>{!compra&&<div className="space-y-2"><p className="text-xs font-medium">Fecha estimada de llegada</p><DatePicker label="Desde" value={dueFrom} max={dueTo||undefined} onValueChange={DF}/><DatePicker label="Hasta" value={dueTo} min={dueFrom||undefined} onValueChange={DT}/></div>}</AdvancedFilters><IconButton label="Actualizar" onClick={()=>{setSearch('');setStatus('');setFrom('');setTo('');setOrder('desc');P('');C('');U('');O('');M('');X('');DF('');DT('');r.reload()}}><RefreshCw size={15}/></IconButton></FilterBar>}>
    <Button
  size="sm"
  onClick={() => nav(`${base}/nuevo`)}
>
  <Plus size={15}/>
  {compra ? 'Nueva compra' : 'Nuevo pedido'}
</Button>
    </PageToolbar></>}><QueryState {...r}/>{!r.loading&&!r.error&&<DataTable rows={rows} columns={[{key:'num',label:'Número',render:d=>d.numeroCompleto},{key:'prov',label:'Proveedor',render:d=>d.proveedorRazonSocial},{key:'fecha',label:'Fecha',render:d=>d.fechaRegistro.replace('T',' ').slice(0,16)},...(!compra?[{key:'estado',label:'Estado',render:(d:DocumentoCompra)=><span className={pedidoState(d)==='ATENDIDO'?'text-emerald-700':pedidoState(d)==='REGISTRADO'?'text-amber-700':'text-slate-500'}>{estado(pedidoState(d))}</span>}]:[]),{key:'total',label:'Total',render:d=>money(d.importeTotal,d.moneda)},{key:'actions',label:'',render:d=><TableActions extra={[{label:'Ver detalles',onClick:()=>nav(`${base}/${d.id}`)},...(!compra&&pedidoState(d)==='REGISTRADO'?[{label:'Registrar compra',onClick:()=>nav(`/compras/nuevo?pedido=${d.id}`)},{label:'Cancelar pedido',onClick:()=>setTarget(d)}]:[])]}/>}]}/>}<ConfirmDialog isOpen={!!target} onClose={()=>setTarget(null)} onConfirm={()=>void cancel()} title="Cancelar pedido" message="El pedido quedará cancelado y no podrá generar una compra." variant="danger" isLoading={busy}/>

</PageContainer>}
export function DocumentoDetalleView({ tipo }: { tipo: TipoOperacion }) {
  const { id } = useParams();
  const resource = useResource<DocumentoCompra>(id ? `/api/${tipo}/buscar/${encodeURIComponent(id)}` : null);
  const document = resource.data;
  if (!resource.loading && !resource.error && document) {
    if (tipo === 'pedido' && 'estado' in document) return <PedidoDetalleView pedido={document}/>;
    if (tipo === 'compra' && 'distribucionesPorProducto' in document) return <CompraDetalle compra={document}/>;
  }
  return <PageContainer header={null} scrollable={false}>
    <QueryState {...resource} error={resource.error || (!resource.loading ? 'No se encontró el documento.' : '')}/>
  </PageContainer>;
}

export function DocumentoNuevoView({ tipo }: { tipo: TipoOperacion }) {
  const [params] = useSearchParams();
  const id = tipo === 'compra' ? params.get('pedido') : null;
  const resource = useResource<PedidoResponse>(id ? `/api/pedido/buscar/${encodeURIComponent(id)}` : null);
  if (tipo === 'pedido') return <PedidoNuevoView/>;
  if (id && (resource.loading || resource.error || !resource.data)) return <PageContainer header={null} scrollable={false}>
    <QueryState {...resource} error={resource.error || (!resource.loading ? 'No se encontró el pedido de origen.' : '')}/>
  </PageContainer>;
  if (id && resource.data?.estado !== 'REGISTRADO') return <PageContainer header={null} scrollable={false}>
    <BackLink to="/pedidos" label="Volver a Pedidos"/>
    <p className="text-sm text-rose-600">El pedido no está pendiente.</p>
  </PageContainer>;
  return <CompraPedidoForm key={id ?? 'directo'} origin={id ? resource.data ?? undefined : undefined}/>;
}
