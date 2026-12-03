import {useState} from 'react';
import {Plus} from 'lucide-react';
import {PageContainer} from '../../components/layout/PageContainer';
import {PageToolbar} from '../../components/layout/PageToolbar';
import {BackLink} from '../../components/layout/BackLink';
import {ListFilters} from '../../components/layout/ListFilters';
import {RecordCards} from '../../components/data/RecordCards';
import {StatusBadge} from '../../components/data/StatusBadge';
import {TableActions} from '../../components/data/TableActions';
import {EstadoConfirmDialog} from '../../components/data/EstadoConfirmDialog';
import {RecordFormDialog} from '../../components/forms/RecordFormDialog';
import {Input} from '../../components/ui/Input';
import {Button} from '../../components/ui/Button';
import {QueryState} from '../../components/ui/QueryState';
import {useResource} from '../../hooks/useResource';
import {useListFilters} from '../../hooks/useListFilters';
import {useEstadoRegistro} from '../../hooks/useEstadoRegistro';
import {catalogoService} from '../../services/catalogoService';
import type {MaestroCatalogo} from '../../types/catalogo';
function MaestroForm({unidad,base,row,onClose,onSaved}:{unidad:boolean;base:string;row:MaestroCatalogo|null;onClose:()=>void;onSaved:()=>void}){const [nombre,setNombre]=useState(row?.nombre??'');const [extra,setExtra]=useState((unidad?row?.codigo:row?.descripcion)??'');return <RecordFormDialog submitText={row?'Guardar cambios':unidad?'Registrar unidad':'Registrar categoría'} title={`${row?'Editar':'Registrar'} ${unidad?'unidad de medida':'categoría'}`} onClose={onClose} onSaved={onSaved} onSave={()=>{if(!nombre.trim()||(unidad&&!extra.trim()))throw new Error('Completa los campos obligatorios.');return catalogoService.guardar(base,{...(row?{id:row.id}:{}),nombre:nombre.trim(),...(unidad?{codigo:extra.trim()}:{descripcion:extra.trim()})},row?.id)}}><Input label="Nombre" required maxLength={unidad?50:25} value={nombre} onChange={e=>setNombre(e.target.value)}/><Input label={unidad?'Código / abreviatura':'Descripción'} required={unidad} maxLength={unidad?10:255} value={extra} onChange={e=>setExtra(e.target.value)}/></RecordFormDialog>}
export function MaestroCatalogoView({unidad=false}:{unidad?:boolean}){const base=unidad?'/api/unidad-medida':'/api/categoria';const resource=useResource<MaestroCatalogo[]>(base+'/listarTodo');const filters=useListFilters(resource.data??[],r=>`${r.nombre} ${r.codigo??''} ${r.descripcion??''}`,r=>r.nombre);const [form,setForm]=useState<MaestroCatalogo|null|undefined>(undefined);const estado=useEstadoRegistro((id,activo)=>catalogoService.estado(base,id,activo),resource.reload);return <PageContainer header={<><PageToolbar backLink={<BackLink to="/configuracion" label="Volver a Configuración"/>}><Button onClick={()=>setForm(null)}><Plus size={16}/>{unidad?'Nueva unidad':'Nueva categoría'}</Button></PageToolbar><ListFilters {...filters} onReload={resource.reload}/></>}><QueryState {...resource}/>{!resource.loading&&!resource.error&&<RecordCards rows={filters.filtered} columns={[{key:'nombre',label:'Nombre',render:r=>r.nombre},{key:'extra',label:unidad?'Código':'Descripción',render:r=>(unidad?r.codigo:r.descripcion)||'—'},{key:'estado',label:'Estado',render:r=><StatusBadge active={r.estado}/>},{key:'actions',label:'',render:r=><TableActions active={r.estado} onEdit={()=>setForm(r)} onToggle={()=>estado.setTarget({id:String(r.id),estado:r.estado})}/>}]}/>} {form!==undefined&&<MaestroForm unidad={unidad} base={base} row={form} onClose={()=>setForm(undefined)} onSaved={resource.reload}/>}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/></PageContainer>}
