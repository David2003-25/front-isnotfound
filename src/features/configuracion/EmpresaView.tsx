import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { BackLink } from '../../components/layout/BackLink';
import { useState, type FormEvent } from 'react';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { QueryState } from '../../components/ui/QueryState';
import { DetailField } from '../../components/data/DetailField';
import { FormSection } from '../../components/forms/FormSection';
import { FormActions } from '../../components/forms/FormActions';
import { useResource } from '../../hooks/useResource';
import { useToast } from '../../hooks/useToast';
import { empresaService } from '../../services/empresaService';
import { resolveAssetUrl } from '../../services/httpClient';
import type { Empresa, ActualizarEmpresa } from '../../types/empresa';
const fields=[['razonSocial','Razón social'],['nombreComercial','Nombre comercial'],['direccionFiscal','Dirección fiscal'],['ubigeo','Ubigeo'],['departamento','Departamento'],['provincia','Provincia'],['distrito','Distrito'],['telefono','Teléfono'],['email','Correo electrónico']] as const;
function EmpresaForm({empresa,onSaved,editing,setEditing}:{empresa:Empresa;onSaved:()=>void;editing:boolean;setEditing:(value:boolean)=>void}) {const [draft,setDraft]=useState<ActualizarEmpresa>(empresa);const [busy,setBusy]=useState(false);const [error,setError]=useState('');const toast=useToast();const reset=()=>{setDraft(empresa);setEditing(false);setError('')};async function submit(e:FormEvent){e.preventDefault();setBusy(true);setError('');try{const payload=Object.fromEntries(fields.map(([key])=>[key,draft[key]])) as unknown as ActualizarEmpresa;await empresaService.actualizar(payload);toast.success('Empresa actualizada correctamente.');setEditing(false);onSaved()}catch(e){setError(e instanceof Error?e.message:'No se pudo actualizar')}finally{setBusy(false)}}return <form onSubmit={submit} className="space-y-3">{error&&<Alert type="error" message={error}/>}<FormSection title="Información general"><DetailField label="RUC" value={empresa.ruc}/>{fields.slice(0,3).map(([key,label])=>!editing?<DetailField key={key} label={label} value={empresa[key]}/>:<Input key={key} id={`empresa-${key}`} label={label} value={draft[key]??''} disabled={!editing||busy} required={key==='razonSocial'} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/>)}</FormSection><FormSection title="Ubicación geográfica">{fields.slice(3,7).map(([key,label])=>!editing?<DetailField key={key} label={label} value={empresa[key]}/>:<Input key={key} id={`empresa-${key}`} label={label} value={draft[key]??''} disabled={!editing||busy} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/>)}</FormSection><FormSection title="Información de contacto">{fields.slice(7).map(([key,label])=>!editing?<DetailField key={key} label={label} value={empresa[key]}/>:<Input key={key} id={`empresa-${key}`} label={label} type={key==='email'?'email':'text'} value={draft[key]??''} disabled={!editing||busy} onChange={e=>setDraft(d=>({...d,[key]:e.target.value}))}/>)}</FormSection>{editing&&<FormActions busy={busy} onCancel={reset}/>}</form>}
function LogoPanel({empresa,onSaved}:{empresa:Empresa;onSaved:()=>void}) {const [busy,setBusy]=useState(false);const [error,setError]=useState('');const toast=useToast();const logoUrl=resolveAssetUrl(empresa.logo);return <section className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"><h2 className="text-sm font-semibold">Logo de empresa</h2>{logoUrl?<img src={logoUrl} alt="Logo actual" className="h-20 max-w-48 object-contain"/>:<p className="text-xs text-slate-500">Sin logo registrado.</p>}{error&&<Alert type="error" message={error}/>}<Input id="empresa-logo" label="Seleccionar imagen" type="file" accept="image/png,image/jpeg,image/webp" disabled={busy} onChange={async e=>{const file=e.target.files?.[0];if(!file)return;setBusy(true);setError('');try{await empresaService.subirLogo(file);toast.success('Logo actualizado.');onSaved()}catch(e){setError(e instanceof Error?e.message:'No se pudo subir el logo')}finally{setBusy(false)}}}/></section>}
export function EmpresaView() {
  const r = useResource<Empresa>('/api/empresa');
  const [editing, setEditing] = useState(false);
  return (
    <PageContainer header={
      <PageToolbar backLink={<BackLink to="/configuracion" label="Volver a Configuración"/>}>
        {!editing && <Button type="button" disabled={r.loading || !!r.error || !r.data} onClick={() => setEditing(true)}>Editar empresa</Button>}
      </PageToolbar>
    }>
      {r.loading || r.error || !r.data ? <QueryState {...r}/> : <>
        <EmpresaForm empresa={r.data} onSaved={r.reload} editing={editing} setEditing={setEditing}/>
        <LogoPanel empresa={r.data} onSaved={r.reload}/>
      </>}
    </PageContainer>
  );
}
