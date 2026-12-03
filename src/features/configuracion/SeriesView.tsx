import {useAuth} from '../../context/AuthContext';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { BackLink } from '../../components/layout/BackLink';
import { ListFilters } from '../../components/layout/ListFilters';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { QueryState } from '../../components/ui/QueryState';
import { DataTable } from '../../components/data/DataTable';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { useResource } from '../../hooks/useResource';
import { useListFilters } from '../../hooks/useListFilters';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { serieService } from '../../services/configuracionService';
import { tiposDocumento, type Serie, type CrearSerie } from '../../types/configuracion';
const labelTipo=(tipo:string)=>tiposDocumento.find(t=>t.value===tipo)?.label??tipo;
function SerieForm({series,onClose,onSaved}:{series:Serie[];onClose:()=>void;onSaved:()=>void}) {
  const [draft,setDraft]=useState<CrearSerie>({tipoDocumento:'',serie:''});
  const [confirmada,setConfirmada]=useState(false);
  const activa=series.find(s=>s.estado&&s.tipoDocumento===draft.tipoDocumento);
  const codigo=draft.serie.trim().toUpperCase();
  return <RecordFormDialog title="Nueva serie" description="Configura la numeración documental de tu sucursal." submitText={activa?'Confirmar cambio':'Registrar serie'} onClose={onClose} onSaved={onSaved} onSave={()=>{
    if(!draft.tipoDocumento||! /^[A-Z0-9]{1,12}$/.test(codigo))throw new Error('Selecciona un documento e ingresa una serie alfanumérica de hasta 12 caracteres.');
    if(activa&&!confirmada)throw new Error('Confirma expresamente la sustitución de la serie activa.');
    const data={...draft,serie:codigo};
    return activa?serieService.sustituir(activa.id,data):serieService.crear(data);
  }}>
    <ModalFormSection title="Datos de emisión">
      <Select label="Tipo de documento" required value={draft.tipoDocumento} options={[{value:'',label:'Selecciona un documento'},...tiposDocumento]} onChange={e=>{setConfirmada(false);setDraft(d=>({...d,tipoDocumento:e.target.value}))}}/>
      <Input id="serie-codigo" label="Serie" required maxLength={12} value={draft.serie} onChange={e=>{setConfirmada(false);setDraft(d=>({...d,serie:e.target.value.toUpperCase()}))}}/>
    </ModalFormSection>
    <div className="rounded-xl bg-[#F4F6FC] p-3"><p className="text-xs text-slate-500">Primer documento de la nueva serie</p><p className="text-lg font-semibold tabular-nums">{codigo||'—'}-000001</p></div>
    {activa&&<div className="rounded-lg border border-amber-200 bg-amber-50 p-3 space-y-2 text-sm text-amber-900"><p>La serie {activa.serie} está activa. Los documentos anteriores conservarán su numeración.</p><label className="flex items-start gap-2"><input type="checkbox" checked={confirmada} onChange={e=>setConfirmada(e.target.checked)}/>Confirmo desactivar {activa.serie} y utilizar la nueva serie.</label></div>}
  </RecordFormDialog>;
}
export function SeriesView(){const {usuario}=useAuth();const sucursalId=usuario?.sucursalId??'';return <SeriesList key={sucursalId} sucursalId={sucursalId} sucursalNombre={usuario?.sucursalNombre??''}/>}
function SeriesList({sucursalId,sucursalNombre}:{sucursalId:string;sucursalNombre:string}){const r=useResource<Serie[]>(sucursalId?`/api/serie/listarPorSucursal/${sucursalId}`:null);const [form,setForm]=useState(false);const [tipo,setTipo]=useState('');const {filtered,...filters}=useListFilters((r.data??[]).filter(x=>!tipo||x.tipoDocumento===tipo),x=>[x.serie,x.tipoDocumento,labelTipo(x.tipoDocumento),x.sucursalNombre].join(' '),x=>x.serie);const estado=useEstadoRegistro<Serie>(serieService.cambiarEstado,r.reload);return <PageContainer header={<><PageToolbar backLink={<BackLink to="/configuracion" label="Volver a Configuración"/>}><Button disabled={!sucursalId||r.loading||!!r.error} onClick={()=>setForm(true)}><Plus size={16}/>Nueva serie</Button></PageToolbar><div className="rounded-xl border border-slate-200 bg-white px-4 py-3"><p className="text-sm font-semibold">{sucursalNombre||'Sucursal actual'}</p><p className="text-xs text-slate-500">Configuración de numeración documental</p></div><ListFilters {...filters} onReload={()=>{r.reload();setTipo('')}}><Select aria-label="Tipo de documento" value={tipo} options={[{value:'',label:'Todos los documentos'},...tiposDocumento]} onChange={e=>setTipo(e.target.value)}/></ListFilters></>}>{r.loading||r.error?<QueryState {...r}/>:<DataTable rows={filtered} columns={[{key:'serie',label:'Serie',render:x=>x.serie},{key:'tipo',label:'Documento',render:x=>labelTipo(x.tipoDocumento)},{key:'sucursal',label:'Sucursal',render:x=>x.sucursalNombre},{key:'correlativo',label:'Correlativo',render:x=>String(x.ultimoCorrelativo).padStart(6,'0')},{key:'estado',label:'Estado',render:x=><StatusBadge active={x.estado}/>},{key:'acciones',label:'',render:x=><TableActions active={x.estado} onToggle={()=>estado.setTarget(x)}/>} ]}/>}{form&&<SerieForm series={r.data??[]} onClose={()=>setForm(false)} onSaved={()=>r.reload()}/>}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/></PageContainer>}
