import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {useAuth} from '../../context/AuthContext';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { ListFilters } from '../../components/layout/ListFilters';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { QueryState } from '../../components/ui/QueryState';
import { Dialog } from '../../components/ui/Dialog';
import { RecordCards } from '../../components/data/RecordCards';
import { DetailField } from '../../components/data/DetailField';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { useResource } from '../../hooks/useResource';
import { useListFilters } from '../../hooks/useListFilters';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { usuarioService } from '../../services/seguridadService';
import type { Usuario, UsuarioDatos, Rol } from '../../types/seguridad';

function PasswordFields({password,confirm,setPassword,setConfirm}:{password:string;confirm:string;setPassword:(v:string)=>void;setConfirm:(v:string)=>void}) {return <><Input id="new-password" label="Contraseña" type="password" autoComplete="new-password" required minLength={6} maxLength={72} value={password} onChange={e=>setPassword(e.target.value)}/><Input id="confirm-password" label="Confirmar contraseña" type="password" autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)} error={confirm&&confirm!==password?'Las contraseñas no coinciden.':undefined}/></>}
function validarPassword(password:string,confirm:string){if(password!==confirm)throw new Error('Las contraseñas no coinciden.');if(password.length<6||new TextEncoder().encode(password).length>72)throw new Error('La contraseña debe tener al menos 6 caracteres y como máximo 72 bytes.');}
function UsuarioForm({row,roles,onClose,onSaved}:{row:Usuario|null;roles:Rol[];onClose:()=>void;onSaved:()=>void}){
 const {usuario}=useAuth();
 const [draft,setDraft]=useState<UsuarioDatos>({nombre:row?.nombre??'',apellido:row?.apellido??'',correo:row?.correo??'',rolId:row?.rolId??'',sucursalId:usuario?.sucursalId??''});
 const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');
 const set=(key:keyof UsuarioDatos,value:string)=>setDraft(d=>({...d,[key]:value}));
 return <RecordFormDialog submitText={row?'Guardar cambios':'Registrar usuario'} title={row?'Editar usuario':'Nuevo usuario'} onClose={onClose} onSaved={onSaved} onSave={()=>{const data={...draft,nombre:draft.nombre.trim(),apellido:draft.apellido.trim(),correo:draft.correo.trim()};if(!data.nombre||!data.apellido||!data.correo||!data.rolId||!data.sucursalId)throw new Error('Completa todos los campos obligatorios.');if(row)return usuarioService.actualizar({...data,usuarioId:row.id,...(data.sucursalId===row.sucursalId?{sucursalId:undefined}:{})});validarPassword(password,confirm);return usuarioService.crear({...data,passwordPlana:password});}}>
 <ModalFormSection title="Información personal"><Input id="usuario-nombre" label="Nombres" required value={draft.nombre} onChange={e=>set('nombre',e.target.value)}/><Input id="usuario-apellido" label="Apellidos" required value={draft.apellido} onChange={e=>set('apellido',e.target.value)}/><Input id="usuario-correo" label="Correo electrónico" type="email" required value={draft.correo} onChange={e=>set('correo',e.target.value)}/></ModalFormSection>
 <ModalFormSection title="Acceso al sistema"><DetailField label="Sucursal asignada" value={usuario?.sucursalNombre}/><Select label="Rol" required value={draft.rolId} onChange={e=>set('rolId',e.target.value)} options={[{value:'',label:'Seleccionar rol'},...roles.map(r=>({value:r.id,label:r.nombre}))]}/>{!row&&<PasswordFields {...{password,confirm,setPassword,setConfirm}}/>}</ModalFormSection></RecordFormDialog>
}
function PasswordDialog({row,onClose,onSaved}:{row:Usuario;onClose:()=>void;onSaved:()=>void}){const [password,setPassword]=useState('');const [confirm,setConfirm]=useState('');return <RecordFormDialog submitText="Cambiar contraseña" title="Cambiar contraseña" onClose={onClose} onSaved={onSaved} onSave={()=>{validarPassword(password,confirm);return usuarioService.cambiarPassword(row.id,password)}}><DetailField label="Usuario" value={`${row.nombre} ${row.apellido}`}/><ModalFormSection title="Nueva contraseña"><PasswordFields {...{password,confirm,setPassword,setConfirm}}/></ModalFormSection></RecordFormDialog>}
export function UsuariosView(){
 const r=useResource<Usuario[]>('/api/usuario/listarTodo');const roles=useResource<Rol[]>('/api/rol/listarTodo');const {usuario}=useAuth();
 const [form,setForm]=useState<{row:Usuario|null}|null>(null);const [details,setDetails]=useState<Usuario|null>(null);const [password,setPassword]=useState<Usuario|null>(null);
 const [role,setRole]=useState('');const {filtered,...filters}=useListFilters((r.data??[]).filter(u=>!role||u.rolNombre===role),u=>[u.nombre,u.apellido,u.correo,u.rolNombre,u.sucursalNombre].join(' '),u=>`${u.nombre} ${u.apellido}`);
 const estado=useEstadoRegistro<Usuario>(usuarioService.cambiarEstado,r.reload);const ready=!!roles.data&&!!usuario?.sucursalId;
 return <PageContainer header={<><PageToolbar filters={<ListFilters {...filters} onReload={()=>{r.reload();roles.reload();setRole('')}}><AdvancedFilters count={role?1:0}><Select label="Rol" value={role} onChange={e=>setRole(e.target.value)} options={optionsFrom((roles.data??[]).map(r=>r.nombre),'Todos')}/></AdvancedFilters></ListFilters>}><Button disabled={!ready} onClick={()=>setForm({row:null})}><Plus size={16}/>Nuevo usuario</Button></PageToolbar></>}>
 <QueryState {...roles}/>{r.loading||r.error?<QueryState {...r}/>:<RecordCards<Usuario> onDetail={setDetails} detailLabel="Ver usuario" avatar={u=><span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E9EDFA] text-sm font-medium text-slate-600">{u.nombre.charAt(0)}{u.apellido.charAt(0)}</span>} rows={filtered} columns={[{key:'usuario',label:'Usuario',render:u=><div><p className="font-medium">{u.nombre} {u.apellido}</p><p className="text-xs text-slate-500">{u.correo}</p></div>},{key:'rol',label:'Rol',render:u=>u.rolNombre},{key:'estado',label:'Estado',render:u=><StatusBadge active={u.estado}/>},{key:'acciones',label:'',render:u=><TableActions active={u.estado} onEdit={ready?()=>setForm({row:u}):undefined} onToggle={()=>estado.setTarget(u)} extra={[{label:'Cambiar contraseña',onClick:()=>setPassword(u)}]}/>} ]}/>}
 {form&&ready&&<UsuarioForm row={form.row} roles={roles.data??[]} onClose={()=>setForm(null)} onSaved={r.reload}/>}
 {details&&<Dialog isOpen title="Detalle de usuario" onClose={()=>setDetails(null)}><ModalFormSection title="Información"><DetailField label="Nombre completo" value={`${details.nombre} ${details.apellido}`}/><DetailField label="Correo" value={details.correo}/><DetailField label="Rol" value={details.rolNombre}/><DetailField label="Sucursal" value={details.sucursalNombre}/><DetailField label="Estado" value={details.estado?'Activo':'Inactivo'}/></ModalFormSection></Dialog>}
 {password&&<PasswordDialog row={password} onClose={()=>setPassword(null)} onSaved={r.reload}/>}
 <EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/></PageContainer>
}
