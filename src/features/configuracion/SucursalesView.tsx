import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {Select} from '../../components/ui/Select';
import { useState } from 'react';
import { Plus } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { ListFilters } from '../../components/layout/ListFilters';
import { Button } from '../../components/ui/Button';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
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
import { sucursalService } from '../../services/configuracionService';
import { HttpError } from '../../services/httpClient';
import { sucursalesEmpresaUrl } from '../../services/rutasAdministrativas';
import { camposModificados, validarIdentificador } from '../../utils/identificadores';
import type { Sucursal, CrearSucursal } from '../../types/configuracion';
import type { Empresa } from '../../types/empresa';
function SucursalForm({
  row,
  empresaId,
  onClose,
  onSaved,
}: {
  row: Sucursal | null;
  empresaId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initialValues: CrearSucursal = {
    empresaId,
    codigoEstablecimiento: row?.codigoEstablecimiento ?? '',
    nombre: row?.nombre ?? '',
    direccion: row?.direccion ?? '',
    ubigeo: row?.ubigeo ?? '',
    departamento: row?.departamento ?? '',
    provincia: row?.provincia ?? '',
    distrito: row?.distrito ?? '',
    telefono: row?.telefono ?? '',
    email: row?.email ?? '',
  };

  const [draft, setDraft] = useState<CrearSucursal>(
    initialValues
  );
  const [codigoDuplicado, setCodigoDuplicado] = useState(false);

  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initialValues);

  const set = (key: keyof CrearSucursal, value: string) =>
    setDraft(d => ({
      ...d,
      [key]: value,
    }));

  async function save() {
    const {
      empresaId,
      codigoEstablecimiento,
      ...fields
    } = draft;

    const data = {
      ...fields,
      nombre: fields.nombre.trim(),
    };

    if (!data.nombre) {
      throw new Error('Completa el código y nombre.');
    }

    if (draft.ubigeo && !/^\d{6}$/.test(draft.ubigeo)) {
      throw new Error('El ubigeo debe contener 6 dígitos.');
    }

    try {
      if (row) {
        const codigo = codigoEstablecimiento !== row.codigoEstablecimiento
          ? validarIdentificador(codigoEstablecimiento, 12, 'El código de establecimiento') : undefined;
        await sucursalService.actualizar({ ...camposModificados(initialValues, data), id: row.id, codigoEstablecimiento: codigo });
      } else {
        const codigo = validarIdentificador(codigoEstablecimiento.trim(), 12, 'El código de establecimiento');
        await sucursalService.crear({ ...data, empresaId, codigoEstablecimiento: codigo });
      }
    } catch (error) {
      if (error instanceof HttpError && error.status === 409) setCodigoDuplicado(true);
      throw error;
    }
  }

  return (
    <RecordFormDialog
      title={row ? 'Editar sucursal' : 'Nueva sucursal'}
      submitText={
        row ? 'Guardar cambios' : 'Registrar sucursal'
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
          id="sucursal-codigo"
          label="Código de establecimiento"
          placeholder="Ej. 0001"
          value={draft.codigoEstablecimiento}
          aria-invalid={codigoDuplicado || undefined}
          required
          maxLength={12}
          onChange={e => {
            setCodigoDuplicado(false);
            set('codigoEstablecimiento', e.target.value);
          }}
        />

        <div className="min-w-0 sm:col-span-2">
          <UnderlineInput
            id="sucursal-nombre"
            label="Nombre"
            placeholder="Nombre de la sucursal"
            required
            maxLength={100}
            value={draft.nombre}
            onChange={e =>
              set('nombre', e.target.value)
            }
          />
        </div>
      </ModalFormSection>

      <ModalFormSection
        title="Ubicación geográfica"
        columns={3}
        compact
      >
        <div className="min-w-0 sm:col-span-2">
          <UnderlineInput
            id="sucursal-direccion"
            label="Dirección"
            placeholder="Av., calle, número"
            maxLength={255}
            value={draft.direccion ?? ''}
            onChange={e =>
              set('direccion', e.target.value)
            }
          />
        </div>

        <UnderlineInput
          id="sucursal-departamento"
          label="Departamento"
          placeholder="Ej. Lima"
          value={draft.departamento ?? ''}
          onChange={e =>
            set('departamento', e.target.value)
          }
        />

        <UnderlineInput
          id="sucursal-provincia"
          label="Provincia"
          placeholder="Ej. Lima"
          value={draft.provincia ?? ''}
          onChange={e =>
            set('provincia', e.target.value)
          }
        />

        <UnderlineInput
          id="sucursal-distrito"
          label="Distrito"
          placeholder="Ej. Ate"
          value={draft.distrito ?? ''}
          onChange={e =>
            set('distrito', e.target.value)
          }
        />

        <UnderlineInput
          id="sucursal-ubigeo"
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

      <ModalFormSection
        title="Información de contacto"
        columns={3}
        compact
      >
        <UnderlineInput
          id="sucursal-telefono"
          label="Teléfono"
          placeholder="999 999 999"
          type="tel"
          maxLength={20}
          value={draft.telefono ?? ''}
          onChange={e =>
            set('telefono', e.target.value)
          }
        />

        <div className="min-w-0 sm:col-span-2">
          <UnderlineInput
            id="sucursal-email"
            label="Correo electrónico"
            placeholder="correo@empresa.pe"
            type="email"
            maxLength={255}
            value={draft.email ?? ''}
            onChange={e =>
              set('email', e.target.value)
            }
          />
        </div>
      </ModalFormSection>
    </RecordFormDialog>
  );
}
export function SucursalesView(){const r=useResource<Sucursal[]>(sucursalesEmpresaUrl);const empresa=useResource<Empresa>('/api/empresa');const [form,setForm]=useState<{row:Sucursal|null}|null>(null);const [department,D]=useState(''),[province,P]=useState(''),[district,T]=useState('');const {filtered,...filters}=useListFilters((r.data??[]).filter(x=>(!department||x.departamento===department)&&(!province||x.provincia===province)&&(!district||x.distrito===district)),x=>[x.codigoEstablecimiento,x.nombre,x.direccion,x.distrito,x.departamento].join(' '),x=>x.nombre);const estado=useEstadoRegistro<Sucursal>(sucursalService.cambiarEstado,r.reload);return <PageContainer header={<><PageToolbar><Button disabled={!empresa.data} onClick={()=>setForm({row:null})}><Plus size={16}/>Nueva sucursal</Button></PageToolbar><ListFilters {...filters} onReload={()=>{D('');P('');T('');r.reload();empresa.reload()}}><AdvancedFilters count={[department,province,district].filter(Boolean).length}><Select label="Departamento" value={department} onChange={e=>D(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.departamento),'Todos')}/><Select label="Provincia" value={province} onChange={e=>P(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.provincia),'Todas')}/><Select label="Distrito" value={district} onChange={e=>T(e.target.value)} options={optionsFrom((r.data??[]).map(x=>x.distrito),'Todos')}/></AdvancedFilters></ListFilters></>}><QueryState {...empresa}/>{r.loading||r.error?<QueryState {...r}/>:<RecordCards primary="nombre" rows={filtered} columns={[{key:'codigo',label:'Código',render:x=>x.codigoEstablecimiento},{key:'nombre',label:'Nombre',render:x=>x.nombre},{key:'ubicacion',label:'Ubicación',render:x=>[x.distrito,x.provincia,x.departamento].filter(Boolean).join(', ')||x.direccion||'—'},{key:'estado',label:'Estado',render:x=><StatusBadge active={x.estado}/>},{key:'acciones',label:'',render:x=><TableActions active={x.estado} onEdit={()=>setForm({row:x})} onToggle={()=>estado.setTarget(x)}/>} ]}/>}{form&&<SucursalForm row={form.row} empresaId={form.row?.empresaId??empresa.data?.id??''} onClose={()=>setForm(null)} onSaved={r.reload}/>}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/></PageContainer>}
