import { useState } from 'react';
import { Plus } from 'lucide-react';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
import { RecordCards } from '../../components/data/RecordCards';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { ListFilters } from '../../components/layout/ListFilters';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { QueryState } from '../../components/ui/QueryState';
import { Select } from '../../components/ui/Select';
import { useAuth } from '../../context/AuthContext';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { useListFilters } from '../../hooks/useListFilters';
import { useResource } from '../../hooks/useResource';
import { almacenService } from '../../services/configuracionService';
import { HttpError } from '../../services/httpClient';
import { almacenAdministracionUrl, almacenesAdministracionUrl, sucursalesActivasUrl, sucursalesEmpresaUrl, usuariosPorSucursalUrl } from '../../services/rutasAdministrativas';
import type { Almacen, CrearAlmacen, Sucursal } from '../../types/configuracion';
import type { Usuario } from '../../types/seguridad';
import { camposModificados, codigoComercial } from '../../utils/identificadores';
import { deSucursal, opcionesSucursales, responsablesActivos } from './sucursales';

interface FormProps {
  onClose: () => void;
  onSaved: () => void;
}

const ubicacion = [
  ['ubicacion', 'Ubicación', 'Av., calle, número', 255],
  ['departamento', 'Departamento', 'Ej. Lima', 50],
  ['provincia', 'Provincia', 'Ej. Lima', 50],
  ['distrito', 'Distrito', 'Ej. Ate', 50],
  ['ubigeo', 'Ubigeo', '6 dígitos', 6],
] as const;

function AlmacenForm({ row, sucursales, onClose, onSaved }: FormProps & {
  row: Almacen | null;
  sucursales: readonly Sucursal[];
}) {
  const { hasModule, usuario } = useAuth();
  const canAssign = hasModule('USUARIOS');
  const [initial] = useState<CrearAlmacen>(() => ({
    sucursalId: row?.sucursalId ?? (sucursales.some(s => s.id === usuario?.sucursalId) ? usuario?.sucursalId ?? '' : ''),
    codigo: row?.codigo ?? '',
    responsableId: row?.responsableId ?? null,
    ubicacion: row?.ubicacion ?? '',
    ubigeo: row?.ubigeo ?? '',
    departamento: row?.departamento ?? '',
    provincia: row?.provincia ?? '',
    distrito: row?.distrito ?? '',
  }));
  const [draft, setDraft] = useState(initial);
  const [duplicado, setDuplicado] = useState(false);
  const users = useResource<Usuario[]>(canAssign && draft.sucursalId ? usuariosPorSucursalUrl(draft.sucursalId) : null);
  const asignables = responsablesActivos(users.data ?? [], draft.sucursalId);
  const opcionesResponsable = asignables.map(user => ({ value: user.id, label: `${user.nombre} ${user.apellido}` }));
  if (!row?.responsableId) opcionesResponsable.unshift({ value: '', label: 'Sin asignar' });
  else if (!asignables.some(user => user.id === row.responsableId)) {
    opcionesResponsable.unshift({ value: row.responsableId, label: row.responsableNombreCompleto ?? 'Responsable actual' });
  }

  async function save() {
    const { sucursalId, codigo, responsableId, ...fields } = draft;
    if (!row && !sucursales.some(sucursal => sucursal.id === sucursalId)) {
      throw new Error('Selecciona una sucursal activa.');
    }
    if (draft.ubigeo && !/^[0-9]{6}$/.test(draft.ubigeo)) throw new Error('El ubigeo debe contener 6 dígitos.');
    const responsableNuevo = canAssign && responsableId && responsableId !== row?.responsableId ? responsableId : null;
    if (responsableNuevo && (users.loading || users.error || !asignables.some(user => user.id === responsableNuevo))) {
      throw new Error('Selecciona un responsable activo de esta sucursal.');
    }
    try {
      if (row) {
        await almacenService.actualizar({
          ...camposModificados(initial, fields), id: row.id, codigo: codigo === row.codigo ? undefined : codigoComercial(codigo),
          responsableId: responsableNuevo ?? undefined,
        });
      } else {
        await almacenService.crear({ ...fields, sucursalId, codigo: codigoComercial(codigo), responsableId: responsableNuevo });
      }
    } catch (error) {
      if (error instanceof HttpError && error.status === 409) setDuplicado(true);
      throw error;
    }
  }

  return <RecordFormDialog title={row ? 'Editar almacén' : 'Nuevo almacén'}
    submitText={row ? 'Guardar cambios' : 'Registrar almacén'} maxWidth="3xl" compact
    dirty={JSON.stringify(draft) !== JSON.stringify(initial)} onClose={onClose} onSaved={onSaved} onSave={save}>
    <ModalFormSection title="Información general" columns={3} compact>
      <UnderlineInput id="almacen-codigo" label="Código" placeholder="Ej. ALM001" required maxLength={8}
        value={draft.codigo} aria-invalid={duplicado || undefined} onChange={e => {
          setDuplicado(false);
          setDraft(current => ({ ...current, codigo: e.target.value }));
        }}/>
      {row ? <UnderlineInput label="Sucursal" value={row.sucursalNombre} readOnly/>
        : <UnderlineSelect id="almacen-sucursal" label="Sucursal" required searchable value={draft.sucursalId}
          options={opcionesSucursales(sucursales, 'Seleccionar sucursal')} onChange={e => {
            setDuplicado(false);
            setDraft(current => ({ ...current, sucursalId: e.target.value, responsableId: null }));
          }}/>}
      {canAssign ? <UnderlineSelect id="almacen-responsable" label="Responsable" searchable
        disabled={!draft.sucursalId || users.loading || !!users.error} value={draft.responsableId ?? ''}
        options={opcionesResponsable} onChange={e => setDraft(current => ({ ...current, responsableId: e.target.value || null }))}/>
        : <UnderlineInput id="almacen-responsable" label="Responsable" readOnly value={row?.responsableNombreCompleto ?? 'Sin asignar'}/>}
      {!canAssign && <p className="text-xs text-slate-500 sm:col-span-3">La selección de responsables requiere el módulo USUARIOS.</p>}
      {canAssign && draft.sucursalId && (users.loading || users.error) && <div className="sm:col-span-3"><QueryState {...users}/></div>}
    </ModalFormSection>
    <ModalFormSection title="Ubicación geográfica" columns={3} compact>
      {ubicacion.map(([key, label, placeholder, maxLength]) => <div key={key} className={key === 'ubicacion' ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
        <UnderlineInput id={`almacen-${key}`} label={label} placeholder={placeholder} maxLength={maxLength}
          inputMode={key === 'ubigeo' ? 'numeric' : undefined} pattern={key === 'ubigeo' ? '[0-9]{6}' : undefined}
          value={draft[key] ?? ''} onChange={e => {
            const value = key === 'ubigeo' ? e.target.value.replace(/\D/g, '') : e.target.value;
            setDraft(current => ({ ...current, [key]: value }));
          }}/>
      </div>)}
    </ModalFormSection>
  </RecordFormDialog>;
}

function EditarAlmacen({ id, onClose, onSaved }: FormProps & { id: string }) {
  const almacen = useResource<Almacen>(almacenAdministracionUrl(id));
  if (almacen.loading || almacen.error || !almacen.data) {
    return <Dialog isOpen title="Editar almacén" compact maxWidth="3xl" onClose={onClose}><QueryState {...almacen}/></Dialog>;
  }
  return <AlmacenForm row={almacen.data} sucursales={[]} onClose={onClose} onSaved={onSaved}/>;
}

export function AlmacenesView() {
  const almacenes = useResource<Almacen[]>(almacenesAdministracionUrl);
  const sucursales = useResource<Sucursal[]>(sucursalesEmpresaUrl);
  const activas = useResource<Sucursal[]>(sucursalesActivasUrl);
  const [form, setForm] = useState<{ id: string | null } | null>(null);
  const [sucursalId, setSucursalId] = useState('');
  const { filtered, ...filters } = useListFilters(deSucursal(almacenes.data ?? [], sucursalId),
    row => [row.codigo, row.sucursalNombre, row.ubicacion, row.responsableNombreCompleto].join(' '), row => row.codigo);
  const estado = useEstadoRegistro<Almacen>(almacenService.cambiarEstado, almacenes.reload);
  const close = () => setForm(null);
  const branches = activas.data?.filter(sucursal => sucursal.estado) ?? [];

  return <PageContainer header={<>
    <PageToolbar>
      <Button disabled={!branches.length} onClick={() => setForm({ id: null })}><Plus size={16}/>Nuevo almacén</Button>
    </PageToolbar>
    <ListFilters {...filters} onReload={() => {
      setSucursalId('');
      almacenes.reload();
      sucursales.reload();
      activas.reload();
    }}>
      <Select aria-label="Sucursal" value={sucursalId} searchable onChange={e => setSucursalId(e.target.value)}
        options={opcionesSucursales(sucursales.data ?? [], 'Todas las sucursales')}/>
    </ListFilters>
  </>}>
    <QueryState {...sucursales}/>
    <QueryState {...activas}/>
    {almacenes.loading || almacenes.error ? <QueryState {...almacenes}/> : <RecordCards rows={filtered} columns={[
      { key: 'codigo', label: 'Código', render: row => row.codigo },
      { key: 'sucursal', label: 'Sucursal', render: row => row.sucursalNombre },
      { key: 'ubicacion', label: 'Ubicación', render: row => row.ubicacion || '—' },
      { key: 'responsable', label: 'Responsable', render: row => row.responsableNombreCompleto || 'Sin asignar' },
      { key: 'estado', label: 'Estado', render: row => <StatusBadge active={row.estado}/> },
      { key: 'acciones', label: '', render: row => <TableActions active={row.estado}
        onEdit={() => setForm({ id: row.id })} onToggle={() => estado.setTarget(row)}/> },
    ]}/>}
    {form?.id ? <EditarAlmacen key={form.id} id={form.id} onClose={close} onSaved={almacenes.reload}/>
      : form && <AlmacenForm row={null} sucursales={branches} onClose={close} onSaved={almacenes.reload}/>}
    <EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={() => estado.setTarget(null)} onConfirm={estado.confirm}/>
  </PageContainer>;
}
