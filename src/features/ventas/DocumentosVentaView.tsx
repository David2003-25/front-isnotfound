import { DatePicker } from '../../components/forms/DatePicker';
import { accionesVenta, accionDisponible, esProforma, esVenta } from './registroComercial';
import { DocumentoRegistrado } from './DocumentoRegistrado';
import { greFromSale } from '../movimientos/rutasMovimientos';
import { Alert } from '../../components/ui/Alert';
import { useAuth } from '../../context/AuthContext';
import {Plus,RefreshCw} from 'lucide-react';
import {FilterBar} from '../../components/layout/FilterBar';
import {SearchInput} from '../../components/ui/SearchInput';
import {IconButton} from '../../components/ui/IconButton';
import {DateRangeFilter} from '../../components/layout/DateRangeFilter';
import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {useState} from 'react';import {useLocation,useNavigate,useSearchParams} from 'react-router-dom';import {PageContainer} from '../../components/layout/PageContainer';import {PageToolbar} from '../../components/layout/PageToolbar';import {DataTable} from '../../components/data/DataTable';import {TableActions} from '../../components/data/TableActions';import {Button} from '../../components/ui/Button';import {Input} from '../../components/ui/Input';import {Select} from '../../components/ui/Select';import {QueryState} from '../../components/ui/QueryState';import {ConfirmDialog} from '../../components/ui/ConfirmDialog';import {useResource} from '../../hooks/useResource';import {useToast} from '../../hooks/useToast';import {ventasService,type TipoVenta} from '../../services/ventasService';import type {DocumentoVenta,ProformaResponse} from '../../types/ventas';import {VentaForm} from './VentaForm';
const fmt=(n:number|undefined|null)=>n==null?'—':Number(n).toFixed(2);
const date=(x:DocumentoVenta)=>esVenta(x)?x.fechaVenta:x.fechaProforma;
const total=(x:DocumentoVenta)=>esVenta(x)?x.importeVigente:x.importeTotal;
const vencimiento=(x:DocumentoVenta)=>esProforma(x)?x.fechaVencimiento:null;const plural=(t:TipoVenta)=>t==='venta'?'Ventas':'Proformas';const base=(t:TipoVenta)=>`/${plural(t).toLowerCase()}`;
export function DocumentosVentaView({tipo}:{tipo:TipoVenta}){const venta=tipo==='venta',r=useResource<DocumentoVenta[]>(`/api/${tipo}/listarTodo`),nav=useNavigate(),toast=useToast();const {hasModule}=useAuth();const canSell=hasModule('VENTAS'),canDispatch=canSell||hasModule('ALMACENES');const [q,Q]=useState(''),[status,S]=useState(''),[from,F]=useState(''),[to,T]=useState(''),[target,X]=useState<ProformaResponse|null>(null),[busy,B]=useState(false);const [order,O]=useState('desc'),[client,C]=useState(''),[currency,M]=useState(''),[payment,P]=useState(''),[origin,G]=useState(''),[min,L]=useState(''),[max,H]=useState('');const [actor,AU]=useState(''),[dueFrom,DF]=useState(''),[dueTo,DT]=useState('');const rows=(r.data??[]).filter(x=>{const due=vencimiento(x);return `${x.numeroCompleto} ${x.clienteRazonSocial}`.toLowerCase().includes(q.toLowerCase())&&(!status||x.estado===status)&&(!actor||x.usuarioNombre===actor)&&(!client||x.clienteRazonSocial===client)&&(!currency||x.moneda===currency)&&(!payment||esVenta(x)&&x.formaPago===payment)&&(!origin||esVenta(x)&&!!x.proformaId===(origin==='proforma'))&&(!min||total(x)>=Number(min))&&(!max||total(x)<=Number(max))&&(!dueFrom||!!due&&due>=dueFrom)&&(!dueTo||!!due&&due<=dueTo)&&(!from||date(x).slice(0,10)>=from)&&(!to||date(x).slice(0,10)<=to)}).sort((a,b)=>order==='asc'?date(a).localeCompare(date(b)):order==='totalAsc'?total(a)-total(b):order==='totalDesc'?total(b)-total(a):order==='numAsc'?a.numeroCompleto.localeCompare(b.numeroCompleto,'es',{numeric:true}):order==='numDesc'?b.numeroCompleto.localeCompare(a.numeroCompleto,'es',{numeric:true}):date(b).localeCompare(date(a)));const states=venta?['PENDIENTE_DESPACHO','DESPACHO_PARCIAL','DESPACHADA','CERRADA_CON_CANCELACION','CANCELADA']:['VIGENTE','ATENDIDA','VENCIDA','CANCELADA'];async function cancel(){if(!target||busy)return;B(true);try{await ventasService.cancelar(target.id);toast.success('Proforma cancelada.');X(null);r.reload()}catch(e){toast.error(e instanceof Error?e.message:'Error')}finally{B(false)}}return <PageContainer header={<><PageToolbar filters={<FilterBar><SearchInput placeholder="Buscar número o cliente" value={q} onChange={Q}/><Select aria-label="Ordenar" value={order} onChange={e=>O(e.target.value)} options={[{value:'desc',label:'Más recientes'},{value:'asc',label:'Más antiguos'},{value:'numAsc',label:'Número A–Z'},{value:'numDesc',label:'Número Z–A'},{value:'totalAsc',label:'Menor importe nominal'},{value:'totalDesc',label:'Mayor importe nominal'}]}/><Select aria-label="Estado" value={status} onChange={e=>S(e.target.value)} options={[{value:'',label:'Todos'},...states.map(x=>({value:x,label:x}))]}/><DateRangeFilter desde={from} hasta={to} onDesde={F} onHasta={T}/><AdvancedFilters count={[actor,dueFrom,dueTo,client,currency,payment,origin,min,max].filter(Boolean).length}><Select label="Cliente" value={client} onChange={e=>C(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.clienteRazonSocial),'Todos')}/><Select label="Registrado por" value={actor} onChange={e=>AU(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.usuarioNombre),'Todos')}/><Select label="Moneda" value={currency} onChange={e=>M(e.target.value)} options={optionsFrom(['PEN','USD'],'Todas')}/>{venta&&<><Select label="Forma de pago" value={payment} onChange={e=>P(e.target.value)} options={optionsFrom(['CONTADO','CREDITO'],'Todas')}/><Select label="Origen" value={origin} onChange={e=>G(e.target.value)} options={[{value:'',label:'Todos'},{value:'proforma',label:'Desde proforma'},{value:'directa',label:'Directa'}]}/></>}<Input label="Importe mínimo nominal" type="number" min="0" value={min} onChange={e=>L(e.target.value)}/><Input label="Importe máximo nominal" type="number" min="0" value={max} onChange={e=>H(e.target.value)}/>{!venta&&<div className="space-y-2"><p className="text-xs font-medium">Fecha de vencimiento</p><DatePicker label="Desde" value={dueFrom} max={dueTo||undefined} onValueChange={DF}/><DatePicker label="Hasta" value={dueTo} min={dueFrom||undefined} onValueChange={DT}/></div>}</AdvancedFilters><IconButton label="Actualizar listado" onClick={()=>{Q('');S('');F('');T('');O('desc');C('');M('');P('');G('');L('');H('');DF('');DT('');AU('');r.reload()}}><RefreshCw size={16}/></IconButton></FilterBar>}><Button size="sm" onClick={()=>nav(`${base(tipo)}/nuevo`)} ><Plus size={15}/>{venta?'Nueva venta':'Nueva proforma'}</Button></PageToolbar></>}><QueryState {...r}/>{!r.loading&&!r.error&&(venta?<DataTable rows={rows.filter(esVenta)} columns={[
 {key:'n',label:'Número',render:x=>x.numeroCompleto},
 {key:'c',label:'Cliente',render:x=>x.clienteRazonSocial},
 {key:'f',label:'Fecha',render:x=>date(x)},
 {key:'e',label:'Estado',render:x=>x.estado},
 {key:'t',label:'Total',render:x=>`${x.moneda} ${fmt(x.importeVigente)}`},
 {key:'a',label:'Acciones',render:x=><div className="flex flex-wrap items-center gap-1.5">{accionesVenta.map(({key,label})=><Button key={key} size="sm" variant="outline" disabled={!accionDisponible(x,key,canSell,canDispatch)} onClick={()=>key==='gre'?void nav(greFromSale(x.id),{state:{returnToPrevious:true}}):void nav(`/ventas/${x.id}?accion=${key}`)}>{label}</Button>)}<Button size="sm" onClick={()=>nav(`/ventas/${x.id}`)}>Ver detalles</Button></div>}
 ]}/>:<DataTable rows={rows.filter(esProforma)} columns={[{key:'n',label:'Número',render:x=>x.numeroCompleto},{key:'c',label:'Cliente',render:x=>x.clienteRazonSocial},{key:'f',label:'Vencimiento',render:x=>x.fechaVencimiento??'—'},{key:'t',label:'Total',render:x=>`${x.moneda} ${fmt(x.importeTotal)}`},{key:'e',label:'Estado',render:x=>x.estado},{key:'a',label:'',render:x=><TableActions extra={[{label:'Ver detalles',onClick:()=>nav(`/proformas/${x.id}`)},...(x.estado==='VIGENTE'?[{label:'Generar venta',onClick:()=>nav(`/ventas/nuevo?proforma=${x.id}`)},{label:'Cancelar',onClick:()=>X(x)}]:[])]}/>}]}/>)}<ConfirmDialog isOpen={!!target} onClose={()=>{if(!busy)X(null)}} onConfirm={cancel} title="Cancelar proforma" message="¿Confirmas la cancelación de la proforma?" isLoading={busy}/></PageContainer>}

export { DocumentoVentaDetalle } from './DocumentoVentaDetalle';

export function DocumentoVentaNuevo({ tipo }: { tipo: TipoVenta }) {
  const nav = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [registered, setRegistered] = useState<DocumentoVenta | null>(null);
  const registeredSaleId = tipo === 'venta' && typeof location.state?.registeredSaleId === 'string' ? location.state.registeredSaleId : null;
  const restoredSale = useResource<DocumentoVenta>(registeredSaleId && !registered ? `/api/venta/buscar/${encodeURIComponent(registeredSaleId)}` : null);
  const id = tipo === 'venta' ? params.get('proforma') : null;
  const resource = useResource<ProformaResponse>(id && !registered ? `/api/proforma/buscar/${encodeURIComponent(id)}` : null);
  const formPath = `${base(tipo)}/nuevo`;

  const result = registered ?? (registeredSaleId ? restoredSale.data : null);
  if (result) return <DocumentoRegistrado doc={result} onRestart={() => {
    setRegistered(null);
    if (registeredSaleId) void nav(formPath, { replace: true, state: null });
    window.scrollTo(0, 0);
  }}/>;

  if (registeredSaleId) return <PageContainer header={null} scrollable={false}>
    <QueryState {...restoredSale} error={restoredSale.error || (!restoredSale.loading ? 'No se encontró la venta registrada.' : '')}/>
  </PageContainer>;

  if (id && (resource.loading || resource.error || !resource.data)) return <PageContainer header={null} scrollable={false}>
    <QueryState {...resource} error={resource.error || (!resource.loading ? 'No se encontró la proforma de origen.' : '')}/>
  </PageContainer>;
  if (id && resource.data?.estado !== 'VIGENTE') return <PageContainer header={null} scrollable={false}>
    <Alert type="error" message="La proforma ya no está vigente."/>
    <Button type="button" variant="outline" onClick={() => nav(`/proformas/${encodeURIComponent(id)}`)}>Ver proforma</Button>
  </PageContainer>;

  return <VentaForm key={`${tipo}-${id ?? 'directa'}`} tipo={tipo} origin={id ? resource.data ?? undefined : undefined}
    onRegistered={document => {
      setRegistered(document);
      void nav(formPath, { replace: true, state: tipo === 'venta' ? { registeredSaleId: document.id } : null });
    }}/>;
}
