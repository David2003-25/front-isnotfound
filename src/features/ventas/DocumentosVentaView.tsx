import { DatePicker } from '../../components/forms/DatePicker';
import { esProforma, esVenta, importeListado, registroDocumento, type RegistroDocumento } from './registroComercial';
import { DocumentoRegistrado } from './DocumentoRegistrado';
import { Alert } from '../../components/ui/Alert';
import {Plus,RefreshCw} from 'lucide-react';
import {FilterBar} from '../../components/layout/FilterBar';
import {SearchInput} from '../../components/ui/SearchInput';
import {IconButton} from '../../components/ui/IconButton';
import {DateRangeFilter} from '../../components/layout/DateRangeFilter';
import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {useState} from 'react';import {useLocation,useNavigate,useSearchParams} from 'react-router-dom';import {PageContainer} from '../../components/layout/PageContainer';import {PageToolbar} from '../../components/layout/PageToolbar';import {CellLines,DataTable} from '../../components/data/DataTable';import {TableActions} from '../../components/data/TableActions';import {Button} from '../../components/ui/Button';import {Input} from '../../components/ui/Input';import {Select} from '../../components/ui/Select';import {QueryState} from '../../components/ui/QueryState';import {useResource} from '../../hooks/useResource';import {type TipoVenta} from '../../services/ventasService';import type {DocumentoVenta,ProformaResponse} from '../../types/ventas';import {VentaForm} from './VentaForm';
import { fechaDocumento, importeDocumento, nombreMoneda } from '../../components/comercial/formatoDocumento';
import { estadosDelDominio, presentacionEstado } from '../../components/data/estados';
import { StatusBadge } from '../../components/data/StatusBadge';
const date=(x:DocumentoVenta)=>esVenta(x)?x.fechaVenta:x.fechaProforma;
const total=importeListado;
const vencimiento=(x:DocumentoVenta)=>esProforma(x)?x.fechaVencimiento:null;const plural=(t:TipoVenta)=>t==='venta'?'Ventas':'Proformas';const base=(t:TipoVenta)=>`/${plural(t).toLowerCase()}`;
export function DocumentosVentaView({tipo}:{tipo:TipoVenta}){const venta=tipo==='venta',r=useResource<DocumentoVenta[]>(`/api/${tipo}/listarTodo`),nav=useNavigate();const [q,Q]=useState(''),[status,S]=useState(''),[from,F]=useState(''),[to,T]=useState('');const [order,O]=useState('desc'),[client,C]=useState(''),[currency,M]=useState(''),[payment,P]=useState(''),[origin,G]=useState(''),[min,L]=useState(''),[max,H]=useState('');const [actor,AU]=useState(''),[dueFrom,DF]=useState(''),[dueTo,DT]=useState('');const rows=(r.data??[]).filter(x=>{const due=vencimiento(x);return `${x.numeroCompleto} ${esVenta(x)?x.factura?.numeroCompleto??'':''} ${x.clienteRazonSocial}`.toLowerCase().includes(q.toLowerCase())&&(!status||x.estado===status)&&(!actor||x.usuarioNombre===actor)&&(!client||x.clienteRazonSocial===client)&&(!currency||x.moneda===currency)&&(!payment||esVenta(x)&&x.formaPago===payment)&&(!origin||esVenta(x)&&!!x.proformaId===(origin==='proforma'))&&(!min||total(x)>=Number(min))&&(!max||total(x)<=Number(max))&&(!dueFrom||!!due&&due>=dueFrom)&&(!dueTo||!!due&&due<=dueTo)&&(!from||date(x).slice(0,10)>=from)&&(!to||date(x).slice(0,10)<=to)}).sort((a,b)=>order==='asc'?date(a).localeCompare(date(b)):order==='totalAsc'?total(a)-total(b):order==='totalDesc'?total(b)-total(a):order==='numAsc'?a.numeroCompleto.localeCompare(b.numeroCompleto,'es',{numeric:true}):order==='numDesc'?b.numeroCompleto.localeCompare(a.numeroCompleto,'es',{numeric:true}):date(b).localeCompare(date(a)));const states=estadosDelDominio(tipo);return <PageContainer header={<><PageToolbar filters={<FilterBar><SearchInput placeholder="Buscar número o cliente" value={q} onChange={Q}/><Select aria-label="Ordenar" value={order} onChange={e=>O(e.target.value)} options={[{value:'desc',label:'Más recientes'},{value:'asc',label:'Más antiguos'},{value:'numAsc',label:'Número A–Z'},{value:'numDesc',label:'Número Z–A'},{value:'totalAsc',label:'Menor importe nominal'},{value:'totalDesc',label:'Mayor importe nominal'}]}/><Select aria-label="Estado" value={status} onChange={e=>S(e.target.value)} options={[{value:'',label:'Todos'},...states.map(x=>({value:x,label:presentacionEstado(tipo,x).label}))]}/><DateRangeFilter desde={from} hasta={to} onDesde={F} onHasta={T}/><AdvancedFilters count={[actor,dueFrom,dueTo,client,currency,payment,origin,min,max].filter(Boolean).length}><Select label="Cliente" value={client} onChange={e=>C(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.clienteRazonSocial),'Todos')}/><Select label="Registrado por" value={actor} onChange={e=>AU(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.usuarioNombre),'Todos')}/><Select label="Moneda" value={currency} onChange={e=>M(e.target.value)} options={[{value:'',label:'Todas'},...['PEN','USD'].map(value=>({value,label:nombreMoneda(value)}))]}/>{venta&&<><Select label="Forma de pago" value={payment} onChange={e=>P(e.target.value)} options={[{value:'',label:'Todas'},{value:'CONTADO',label:'Contado'},{value:'CREDITO',label:'Crédito'}]}/><Select label="Origen" value={origin} onChange={e=>G(e.target.value)} options={[{value:'',label:'Todos'},{value:'proforma',label:'Desde proforma'},{value:'directa',label:'Directa'}]}/></>}<Input label="Importe mínimo nominal" type="number" min="0" value={min} onChange={e=>L(e.target.value)}/><Input label="Importe máximo nominal" type="number" min="0" value={max} onChange={e=>H(e.target.value)}/>{!venta&&<div className="space-y-2"><p className="text-xs font-medium">Fecha de vencimiento</p><DatePicker label="Desde" value={dueFrom} max={dueTo||undefined} onValueChange={DF}/><DatePicker label="Hasta" value={dueTo} min={dueFrom||undefined} onValueChange={DT}/></div>}</AdvancedFilters><IconButton label="Actualizar listado" onClick={()=>{Q('');S('');F('');T('');O('desc');C('');M('');P('');G('');L('');H('');DF('');DT('');AU('');r.reload()}}><RefreshCw size={16}/></IconButton></FilterBar>}><Button size="sm" onClick={()=>nav(`${base(tipo)}/nuevo`)} ><Plus size={15}/>{venta?'Nueva venta':'Nueva proforma'}</Button></PageToolbar></>}><QueryState {...r}/>{!r.loading && !r.error && (venta ? <DataTable label="Ventas" rows={rows.filter(esVenta)} columns={[
    { key: 'numero', label: 'Número / Factura', render: row => <CellLines main={row.numeroCompleto} secondary={row.factura?.numeroCompleto} nowrap/> },
    { key: 'cliente', label: 'Cliente', render: row => <CellLines main={row.clienteRazonSocial} secondary={fechaDocumento(row.fechaVenta, '—')}/> },
    { key: 'estado', label: 'Estado', render: row => <StatusBadge domain="venta" code={row.estado}/> },
    { key: 'total', label: 'Total vigente', align: 'number', render: row => importeDocumento(importeListado(row), row.moneda) },
    { key: 'acciones', label: 'Acción', align: 'actions', render: row => <TableActions extra={[
      { label: 'Ver venta', onClick: () => nav(`/ventas/${encodeURIComponent(row.id)}`) },
    ]}/> },
  ]}/> : <DataTable label="Proformas" rows={rows.filter(esProforma)} columns={[
    { key: 'numero', label: 'Número', render: row => <CellLines main={row.numeroCompleto} nowrap/> },
    { key: 'cliente', label: 'Cliente', render: row => <CellLines main={row.clienteRazonSocial}/> },
    { key: 'vencimiento', label: 'Vencimiento', render: row => fechaDocumento(row.fechaVencimiento, '—') },
    { key: 'total', label: 'Total', align: 'number', render: row => importeDocumento(importeListado(row), row.moneda) },
    { key: 'estado', label: 'Estado', render: row => <StatusBadge domain="proforma" code={row.estado}/> },
    { key: 'acciones', label: 'Acción', align: 'actions', render: row => <TableActions extra={[
      { label: 'Ver proforma', onClick: () => nav(`/proformas/${encodeURIComponent(row.id)}`) },
    ]}/> },
  ]}/> )}</PageContainer>}

export { DocumentoVentaDetalle } from './DocumentoVentaDetalle';

export function DocumentoVentaNuevo({ tipo }: { tipo: TipoVenta }) {
  const nav = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const [registered, setRegistered] = useState<RegistroDocumento | null>(null);
  const registeredSaleId = tipo === 'venta' && typeof location.state?.registeredSaleId === 'string' ? location.state.registeredSaleId : null;
  const id = tipo === 'venta' ? params.get('proforma') : null;
  const resource = useResource<ProformaResponse>(id && !registered ? `/api/proforma/buscar/${encodeURIComponent(id)}` : null);
  const formPath = `${base(tipo)}/nuevo`;

  const result = registered ?? (registeredSaleId ? { id: registeredSaleId, documento: null } : null);
  if (result) return <DocumentoRegistrado tipo={tipo} registro={result} onRestart={() => {
    setRegistered(null);
    if (registeredSaleId) void nav(formPath, { replace: true, state: null });
    window.scrollTo(0, 0);
  }}/>;

  if (id && (resource.loading || resource.error || !resource.data)) return <PageContainer header={null} scrollable={false}>
    <QueryState {...resource} error={resource.error || (!resource.loading ? 'No se encontró la proforma de origen.' : '')}/>
  </PageContainer>;
  if (id && resource.data?.estado !== 'VIGENTE') return <PageContainer header={null} scrollable={false}>
    <Alert type="error" message="La proforma ya no está vigente."/>
    <Button type="button" variant="outline" onClick={() => nav(`/proformas/${encodeURIComponent(id)}`)}>Ver proforma</Button>
  </PageContainer>;

  return <VentaForm key={`${tipo}-${id ?? 'directa'}`} tipo={tipo} origin={id ? resource.data ?? undefined : undefined}
    onRegistered={document => {
      const receipt = registroDocumento(document, tipo);
      setRegistered(receipt);
      void nav(formPath, { replace: true, state: tipo === 'venta' && receipt.id ? { registeredSaleId: receipt.id } : null });
    }}/>;
}
