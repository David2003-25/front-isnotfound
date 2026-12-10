import { useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Building2, Camera, Mail, MapPin, Pencil, Phone, Upload } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { QueryState } from '../../components/ui/QueryState';
import { Dialog } from '../../components/ui/Dialog';
import { DiscardChangesDialog } from '../../components/forms/DiscardChangesDialog';
import { identificadorInput } from '../../components/forms/identificadorInput';
import { useResource } from '../../hooks/useResource';
import { useToast } from '../../hooks/useToast';
import { empresaService } from '../../services/empresaService';
import { resolveAssetUrl } from '../../services/httpClient';
import type { Empresa, ActualizarEmpresa } from '../../types/empresa';
import { esRucValido, esUbigeoValido } from '../../utils/identificadores';

function toDraft(e: Empresa): ActualizarEmpresa {
  const { ruc, razonSocial, nombreComercial, direccionFiscal, departamento, provincia, distrito, ubigeo, telefono, email } = e;
  return { ruc, razonSocial, nombreComercial, direccionFiscal, departamento, provincia, distrito, ubigeo, telefono, email };
}

function Value({ label, children }: { label: string; children: ReactNode }) {
  return <dl className="min-w-0"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1.5 break-words text-sm font-medium text-slate-800">{children || 'No registrado'}</dd></dl>;
}

function CompanyLogo({ url }: { url?: string | null }) {
  return url ? <img src={url} alt="Logo de empresa" className="h-full w-full rounded-xl object-contain" /> : <Building2 size={40} className="text-blue-600" aria-hidden="true" />;
}

function LogoEditor({ empresa, onSaved }: { empresa: Empresa; onSaved: (empresa: Empresa) => void }) {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const picker = useRef<HTMLInputElement>(null);
  const toast = useToast();
  const current = resolveAssetUrl(empresa.logo);
  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  function close() {
    setConfirmDiscard(false);
    setOpen(false);
    setFile(null);
    setError('');
  }
  function requestClose() {
    if (saving.current || confirmDiscard) return;
    if (file) setConfirmDiscard(true);
    else close();
  }
  async function save() {
    if (!file || saving.current || confirmDiscard) return;
    saving.current = true;
    setBusy(true); setError('');
    try {
      const updated = await empresaService.subirLogo(file);
      toast.success('Logo actualizado.');
      close();
      onSaved(updated);
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo subir el logo'); }
    finally { saving.current = false; setBusy(false); }
  }
  return <>
    <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 p-2 sm:h-32 sm:w-32">
      <CompanyLogo url={current}/>
      <button type="button" title="Cambiar logo de empresa" aria-label="Cambiar logo de empresa" onClick={() => setOpen(true)} className="absolute -bottom-1 -right-1 flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border-[3px] border-white bg-slate-200 text-slate-700 hover:bg-slate-300 focus-visible:outline-2 focus-visible:outline-blue-600"><Camera size={19}/></button>
    </div>
    <Dialog isOpen={open} onClose={requestClose} closeDisabled={busy} title="Actualizar logo" maxWidth="md">
      <div className="space-y-4">
        <div className="mx-auto flex h-28 w-28 items-center justify-center rounded-xl border border-blue-100 bg-blue-50 p-2"><CompanyLogo url={preview ?? current}/></div>
        <p className="text-center text-xs text-slate-500">Vista previa del logo</p>
        <input ref={picker} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" disabled={busy} onChange={e => {
          const selected = e.target.files?.[0]; e.target.value = '';
          if (!selected) return;
          if (!['image/png','image/jpeg','image/webp'].includes(selected.type)) { setError('Selecciona una imagen PNG, JPG o WEBP.'); return; }
          setError(''); setFile(selected);
        }}/>
        <button type="button" disabled={busy} onClick={() => picker.current?.click()} className="flex w-full cursor-pointer flex-col items-center gap-1 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-blue-700 hover:bg-blue-50 focus-visible:outline-2 focus-visible:outline-blue-600"><Upload size={20}/><span>{file ? 'Seleccionar otra imagen' : 'Seleccionar imagen'}</span><span className="max-w-full break-all text-xs text-slate-500">{file?.name ?? 'PNG, JPG o WEBP'}</span></button>
        {error && <Alert type="error" message={error}/>}
        <div className="flex justify-end gap-2 border-t border-slate-200 pt-4"><Button type="button" variant="outline" disabled={busy} onClick={requestClose}>Cancelar</Button><Button type="button" disabled={!file} isLoading={busy} onClick={save}>Guardar logo</Button></div>
      </div>
    </Dialog>
    <DiscardChangesDialog isOpen={confirmDiscard} onClose={() => setConfirmDiscard(false)} onDiscard={close}/>
  </>;
}

const panel = 'min-w-0 rounded-xl border border-slate-200 bg-white';
function Section({ title, icon, children }: { title: string; icon: ReactNode; children: ReactNode }) {
  return <section className={panel}><h2 className="flex items-center gap-2 border-b border-slate-100 px-5 py-4 text-sm font-semibold text-slate-800">{icon}{title}</h2><div className="p-5">{children}</div></section>;
}

function EmpresaProfile({ empresa: initial }: { empresa: Empresa }) {
  const [empresa, setEmpresa] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(() => toDraft(empresa));
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(false);
  const editButton = useRef<HTMLButtonElement>(null);
  const restoreEditFocus = useRef(false);
  const toast = useToast();
  const visibleValues = (values: ActualizarEmpresa) => JSON.stringify(values, (_, value: unknown) => value ?? '');
  const dirty = visibleValues(draft) !== visibleValues(toDraft(empresa));
  const validRuc = esRucValido(draft.ruc);
  useLayoutEffect(() => {
    if (!editing && restoreEditFocus.current) {
      editButton.current?.focus({ preventScroll: true });
      restoreEditFocus.current = false;
    }
  }, [editing]);

  function finishEditing(original: Empresa) {
    restoreEditFocus.current = true;
    setConfirmDiscard(false);
    setEditing(false);
    setError('');
    setDraft(toDraft(original));
  }
  function cancel() {
    if (saving.current || confirmDiscard) return;
    if (dirty) setConfirmDiscard(true);
    else finishEditing(empresa);
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (saving.current || confirmDiscard || !dirty || !validRuc || !draft.razonSocial.trim()) return;
    if (draft.ubigeo && !esUbigeoValido(draft.ubigeo)) {
      setError('El ubigeo debe contener 6 dígitos.');
      return;
    }
    saving.current = true;
    setBusy(true); setError('');
    try {
      const updated = await empresaService.actualizar({ ...draft, razonSocial: draft.razonSocial.trim() });
      setEmpresa(updated);
      finishEditing(updated);
      toast.success('Empresa actualizada correctamente.');
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo actualizar'); }
    finally { saving.current = false; setBusy(false); }
  }
  // Local inputs: same typography and line height as the read-only values.
  function lineInput(key: keyof ActualizarEmpresa, label: string, className = '', placeholder = '') {
    const isRuc = key === 'ruc';
    const isUbigeo = key === 'ubigeo';
    const invalid = isRuc && !validRuc;
    const change = (value: string) => setDraft(current => ({ ...current, [key]: value }));
    return <input id={`empresa-${key}`} aria-label={label} aria-invalid={invalid || undefined}
      title={invalid ? 'El RUC debe contener 11 dígitos.' : undefined}
      value={draft[key] ?? ''} disabled={busy} required={isRuc || key === 'razonSocial'}
      type={key === 'email' ? 'email' : key === 'telefono' ? 'tel' : 'text'}
      placeholder={placeholder}
      className={`block w-full min-w-0 rounded-none border-0 border-b bg-transparent p-0 outline-none transition-colors placeholder:font-normal placeholder:text-slate-400 focus:ring-0 disabled:opacity-60 ${invalid ? 'border-rose-500 focus:border-rose-600' : 'border-slate-400 hover:border-slate-500 focus:border-blue-600'} ${className}`}
      onChange={event => change(event.target.value)}
      {...(isRuc || isUbigeo ? identificadorInput(isRuc ? 11 : 6, change) : {})}/>;
  }
  function field(key: keyof ActualizarEmpresa, label: string, placeholder = 'Ingresar') {
    if (!editing) return <Value label={label}>{empresa[key]}</Value>;
    return <div className="min-w-0"><label htmlFor={`empresa-${key}`} className="block text-xs text-slate-500">{label}</label>
      <div className="mt-1.5">{lineInput(key, label, 'h-5 text-sm font-medium leading-5 text-slate-800', placeholder)}</div>
    </div>;
  }

  return <PageContainer header={<PageToolbar>{editing ? <><Button className="focus:ring-0 focus:ring-offset-0 focus-visible:ring-2 focus-visible:ring-offset-1" type="button" variant="outline" disabled={busy} onClick={cancel}>Cancelar</Button><Button className="focus:ring-0 focus:ring-offset-0 focus-visible:ring-2 focus-visible:ring-offset-1" type="submit" form="empresa-form" isLoading={busy} disabled={!dirty || !validRuc || !draft.razonSocial.trim()}>Guardar cambios</Button></> : <Button ref={editButton} className="focus:ring-0 focus:ring-offset-0 focus-visible:ring-2 focus-visible:ring-offset-1" type="button" onClick={() => { setDraft(toDraft(empresa)); setEditing(true); }}><Pencil size={16}/>Editar empresa</Button>}</PageToolbar>}>
    <form id="empresa-form" onSubmit={submit} className="space-y-4">
      <section className={`${panel} flex flex-col items-start gap-5 p-5 sm:flex-row sm:items-center sm:p-6`}>
        <LogoEditor empresa={empresa} onSaved={updated => setEmpresa(previous => ({ ...previous, logo: updated.logo }))}/>
        <div className="min-w-0 flex-1">
          {editing ? (
            <div className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-2">
              <div className="min-w-0 sm:col-start-1 sm:row-start-1">
                <label htmlFor="empresa-razonSocial" className="block text-xs font-medium text-slate-500">Razón social *</label>
                <div className="mt-1.5">{lineInput('razonSocial', 'Razón social', 'h-7 text-sm font-medium leading-7 text-slate-800', 'Razón social')}</div>
              </div>
              <div className="min-w-0">
                <label htmlFor="empresa-nombreComercial" className="block text-xs font-medium text-slate-500">Nombre comercial</label>
                <div className="mt-1.5">{lineInput('nombreComercial', 'Nombre comercial', 'h-7 text-sm font-medium leading-7 text-slate-800', 'Ingresar nombre comercial')}</div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <label htmlFor="empresa-ruc" className="text-xs font-medium text-slate-500">RUC *</label>
                  <span className={`text-xs tabular-nums ${validRuc ? 'text-slate-500' : 'text-rose-600'}`} aria-live="polite">{draft.ruc.length}/11</span>
                </div>
                <div className="mt-1.5">{lineInput('ruc', 'RUC', 'h-7 text-sm font-medium leading-7 tabular-nums text-slate-800', '11 dígitos')}</div>
                {!validRuc && <span className="sr-only">Debe contener 11 dígitos.</span>}
              </div>
            </div>
          ) : (
            <>
              <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Razón social</p>
              <h1 className="mt-1 break-words text-2xl font-semibold tracking-tight text-slate-900">{empresa.razonSocial}</h1>
              <p className="mt-1 break-words text-sm text-slate-500">{empresa.nombreComercial || 'Nombre comercial no registrado'}</p>
              <p className="mt-3 inline-flex rounded-md bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700">RUC&nbsp; {empresa.ruc}</p>
            </>
          )}
        </div>
      </section>
      <div className="grid items-stretch gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <Section title="Domicilio fiscal" icon={<MapPin size={17} className="text-slate-500"/>}>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3"><div className="sm:col-span-2">{field('direccionFiscal','Dirección fiscal','Av., calle, número')}</div>{field('departamento','Departamento','Ej. Lima')}</div>
          <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-3">{field('provincia','Provincia','Ej. Lima')}{field('distrito','Distrito','Ej. Ate')}{field('ubigeo','Ubigeo','6 dígitos')}</div>
        </Section>
        <Section title="Contacto" icon={null}>
          <div className="space-y-4"><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center text-slate-500"><Mail size={17}/></span><div className="min-w-0 flex-1">{field('email','Correo electrónico')}</div></div><div className="flex items-start gap-3"><span className="flex h-9 w-9 shrink-0 items-center justify-center text-slate-500"><Phone size={17}/></span><div className="min-w-0 flex-1">{field('telefono','Teléfono')}</div></div></div>
        </Section>
      </div>
      {editing && draft.ruc !== empresa.ruc && validRuc && <Alert type="info" message="El nuevo RUC se utilizará en los próximos documentos emitidos por la empresa."/>}
      {error && <Alert type="error" message={error}/>}
    </form>
    <DiscardChangesDialog isOpen={confirmDiscard} onClose={() => setConfirmDiscard(false)} onDiscard={() => finishEditing(empresa)}/>
  </PageContainer>;
}

export function EmpresaView() {
  const r = useResource<Empresa>('/api/empresa');
  if (r.loading || r.error || !r.data) return <PageContainer header={null}><QueryState {...r}/></PageContainer>;
  return <EmpresaProfile empresa={r.data}/>;
}
