import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { ListFilters } from '../../components/layout/ListFilters';
import { Button } from '../../components/ui/Button';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { QueryState } from '../../components/ui/QueryState';
import { RecordCards } from '../../components/data/RecordCards';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { useResource } from '../../hooks/useResource';
import { useListFilters } from '../../hooks/useListFilters';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { useAuth } from '../../context/AuthContext';
import { almacenService } from '../../services/configuracionService';
import type { Almacen, CrearAlmacen, Responsable } from '../../types/configuracion';
function AlmacenForm({
  row,
  onClose,
  onSaved,
}: {
  row: Almacen | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { hasModule, usuario } = useAuth();

  const canAssign = hasModule('USUARIOS');

  const users = useResource<Responsable[]>(
    canAssign ? '/api/usuario/listarActivos' : null
  );

  const initialValues: CrearAlmacen = {
    sucursalId: usuario?.sucursalId ?? '',
    codigo: row?.codigo ?? '',
    responsableId: row?.responsableId ?? null,
    ubicacion: row?.ubicacion ?? '',
    ubigeo: row?.ubigeo ?? '',
    departamento: row?.departamento ?? '',
    provincia: row?.provincia ?? '',
    distrito: row?.distrito ?? '',
  };

  const [draft, setDraft] = useState<CrearAlmacen>(
    initialValues
  );

  const [responsable, setResponsable] = useState('');

  const set = (key: keyof CrearAlmacen, value: string) =>
    setDraft(d => ({
      ...d,
      [key]: value,
    }));

  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initialValues) ||
    responsable !== '';

  const options = [
    {
      value: '',
      label: row
        ? row.responsableNombreCompleto || 'Sin asignar'
        : 'Sin asignar',
    },
    ...(users.data ?? [])
      .filter(u => u.estado && u.id !== row?.responsableId)
      .map(u => ({
        value: u.id,
        label: `${u.nombre} ${u.apellido}`,
      })),
  ];

  async function save() {
    const { sucursalId, codigo, ...fields } = draft;

    if (!row && (!sucursalId || !codigo.trim())) {
      throw new Error('Completa la sucursal y el código.');
    }

    if (draft.ubigeo && !/^\d{6}$/.test(draft.ubigeo)) {
      throw new Error('El ubigeo debe contener 6 dígitos.');
    }

    const data = {
      ...fields,
      responsableId:
        canAssign && responsable
          ? responsable
          : row?.responsableId ?? null,
    };

    return row
      ? almacenService.actualizar({
          ...data,
          id: row.id,
        })
      : almacenService.crear({
          ...data,
          sucursalId,
          codigo: codigo.trim().toUpperCase(),
        });
  }

  return (
    <RecordFormDialog
      title={row ? 'Editar almacén' : 'Nuevo almacén'}
      submitText={
        row ? 'Guardar cambios' : 'Registrar almacén'
      }
      maxWidth="3xl"
      compact
      dirty={dirty}
      onClose={onClose}
      onSaved={onSaved}
      onSave={save}
    >
      <ModalFormSection
        title="Información general"
        columns={3}
        compact
      >
        <UnderlineInput
          id="almacen-codigo"
          label="Código"
          required
          disabled={!!row}
          maxLength={10}
          placeholder="Ej. ALM001"
          value={draft.codigo}
          onChange={e =>
            set('codigo', e.target.value.toUpperCase())
          }
        />

        <div className="min-w-0 sm:col-span-2">
          {canAssign ? (
            <UnderlineSelect
              id="almacen-responsable"
              label="Responsable"
              disabled={users.loading || !!users.error}
              value={responsable}
              options={options}
              onChange={e =>
                setResponsable(e.target.value)
              }
            />
          ) : (
            <UnderlineInput
              id="almacen-responsable"
              label="Responsable"
              disabled
              value={
                row?.responsableNombreCompleto ||
                'Sin asignar'
              }
            />
          )}
        </div>

        {!canAssign && (
          <p className="text-xs text-slate-500 sm:col-span-3">
            La selección de responsables requiere el módulo
            USUARIOS.
          </p>
        )}

        {canAssign && (users.loading || users.error) && (
          <div className="sm:col-span-3">
            <QueryState {...users} />
          </div>
        )}
      </ModalFormSection>

      <ModalFormSection
        title="Ubicación geográfica"
        columns={3}
        compact
      >
        <div className="min-w-0 sm:col-span-2">
          <UnderlineInput
            id="almacen-ubicacion"
            label="Ubicación"
            placeholder="Av., calle, número"
            maxLength={255}
            value={draft.ubicacion ?? ''}
            onChange={e =>
              set('ubicacion', e.target.value)
            }
          />
        </div>

        <UnderlineInput
          id="almacen-departamento"
          label="Departamento"
          placeholder="Ej. Lima"
          maxLength={50}
          value={draft.departamento ?? ''}
          onChange={e =>
            set('departamento', e.target.value)
          }
        />

        <UnderlineInput
          id="almacen-provincia"
          label="Provincia"
          placeholder="Ej. Lima"
          maxLength={50}
          value={draft.provincia ?? ''}
          onChange={e =>
            set('provincia', e.target.value)
          }
        />

        <UnderlineInput
          id="almacen-distrito"
          label="Distrito"
          placeholder="Ej. Ate"
          maxLength={50}
          value={draft.distrito ?? ''}
          onChange={e =>
            set('distrito', e.target.value)
          }
        />

        <UnderlineInput
          id="almacen-ubigeo"
          label="Ubigeo"
          placeholder="6 dígitos"
          inputMode="numeric"
          maxLength={6}
          pattern="[0-9]{6}"
          value={draft.ubigeo ?? ''}
          onChange={e =>
            set(
              'ubigeo',
              e.target.value.replace(/\D/g, '').slice(0, 6)
            )
          }
        />
      </ModalFormSection>
    </RecordFormDialog>
  );
}
export function AlmacenesView(){const r=useResource<Almacen[]>('/api/almacen/listarTodo');const {usuario}=useAuth();const [form,setForm]=useState<{row:Almacen|null}|null>(null);const {filtered,...filters}=useListFilters(r.data??[],x=>[x.codigo,x.sucursalNombre,x.ubicacion,x.responsableNombreCompleto].join(' '),x=>x.codigo);const estado=useEstadoRegistro<Almacen>(almacenService.cambiarEstado,r.reload);return <PageContainer header={<><PageToolbar><Button disabled={!usuario?.sucursalId} onClick={()=>setForm({row:null})}><Plus size={16}/>Nuevo almacén</Button></PageToolbar><ListFilters {...filters} onReload={()=>{r.reload();}}></ListFilters></>}>{r.loading||r.error?<QueryState {...r}/>:<RecordCards rows={filtered} columns={[{key:'codigo',label:'Código',render:x=>x.codigo},{key:'sucursal',label:'Sucursal',render:x=>x.sucursalNombre},{key:'ubicacion',label:'Ubicación',render:x=>x.ubicacion||'—'},{key:'responsable',label:'Responsable',render:x=>x.responsableNombreCompleto||'Sin asignar'},{key:'estado',label:'Estado',render:x=><StatusBadge active={x.estado}/>},{key:'acciones',label:'',render:x=><TableActions active={x.estado} onEdit={()=>setForm({row:x})} onToggle={()=>estado.setTarget(x)}/>} ]}/>}{form&&<AlmacenForm row={form.row} onClose={()=>setForm(null)} onSaved={r.reload}/>}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/></PageContainer>}
