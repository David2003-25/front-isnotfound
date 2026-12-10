import {useState} from 'react';
import {Plus} from 'lucide-react';
import {PageContainer} from '../../components/layout/PageContainer';
import {PageToolbar} from '../../components/layout/PageToolbar';
import {ListFilters} from '../../components/layout/ListFilters';
import {RecordCards} from '../../components/data/RecordCards';
import {StatusBadge} from '../../components/data/StatusBadge';
import {TableActions} from '../../components/data/TableActions';
import {EstadoConfirmDialog} from '../../components/data/EstadoConfirmDialog';
import {RecordFormDialog} from '../../components/forms/RecordFormDialog';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import {Button} from '../../components/ui/Button';
import {QueryState} from '../../components/ui/QueryState';
import {useResource} from '../../hooks/useResource';
import {useListFilters} from '../../hooks/useListFilters';
import {useEstadoRegistro} from '../../hooks/useEstadoRegistro';
import {catalogoService} from '../../services/catalogoService';
import type {MaestroCatalogo} from '../../types/catalogo';
function MaestroForm({
  unidad,
  base,
  row,
  onClose,
  onSaved,
}: {
  unidad: boolean;
  base: string;
  row: MaestroCatalogo | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const initialNombre = row?.nombre ?? '';
  const initialExtra =
    (unidad ? row?.codigo : row?.descripcion) ?? '';

  const [nombre, setNombre] = useState(initialNombre);
  const [extra, setExtra] = useState(initialExtra);

  const dirty =
    nombre !== initialNombre ||
    extra !== initialExtra;

  async function save() {
    if (!nombre.trim() || (unidad && !extra.trim())) {
      throw new Error('Completa los campos obligatorios.');
    }

    return catalogoService.guardar(
      base,
      {
        ...(row ? { id: row.id } : {}),
        nombre: nombre.trim(),
        ...(unidad
          ? { codigo: extra.trim() }
          : { descripcion: extra.trim() }),
      },
      row?.id
    );
  }

  return (
    <RecordFormDialog
      title={
        row
          ? unidad
            ? 'Editar unidad de medida'
            : 'Editar categoría'
          : unidad
            ? 'Nueva unidad de medida'
            : 'Nueva categoría'
      }
      submitText={
        row
          ? 'Guardar cambios'
          : unidad
            ? 'Registrar unidad'
            : 'Registrar categoría'
      }
      maxWidth="lg"
      compact
      dirty={dirty}
      onClose={onClose}
      onSaved={onSaved}
      onSave={save}
    >
      {unidad ? (
        <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-3">
          <div className="min-w-0 sm:col-span-2">
            <UnderlineInput
              id="unidad-nombre"
              label="Nombre"
              placeholder="Ej. Kilogramo"
              required
              maxLength={50}
              value={nombre}
              onChange={e => setNombre(e.target.value)}
            />
          </div>

          <UnderlineInput
            id="unidad-codigo"
            label="Código / abreviatura"
            placeholder="Ej. KG"
            required
            maxLength={10}
            value={extra}
            onChange={e => setExtra(e.target.value)}
          />
        </div>
      ) : (
        <div className="space-y-3">
          <UnderlineInput
            id="categoria-nombre"
            label="Nombre"
            placeholder="Ej. Riego por goteo"
            required
            maxLength={25}
            value={nombre}
            onChange={e => setNombre(e.target.value)}
          />

          <div className="min-w-0">
            <label
              htmlFor="categoria-descripcion"
              className="block text-xs font-medium leading-4 text-slate-600"
            >
              Descripción
            </label>

            <textarea
              id="categoria-descripcion"
              rows={2}
              maxLength={255}
              placeholder="Descripción de la categoría"
              value={extra}
              onChange={e => setExtra(e.target.value)}
              className="
                block w-full min-w-0 resize-none
                rounded-none border-0 border-b
                border-slate-300 bg-transparent
                px-0 py-1 text-[13px] leading-5
                text-slate-900
                placeholder:text-slate-400
                focus:border-blue-600
                focus:outline-none focus:ring-0
                focus:shadow-[0_1px_0_#2563eb]
              "
            />
          </div>
        </div>
      )}
    </RecordFormDialog>
  );
}
export function MaestroCatalogoView({unidad=false}:{unidad?:boolean}){const base=unidad?'/api/unidad-medida':'/api/categoria';const resource=useResource<MaestroCatalogo[]>(base+'/listarTodo');const filters=useListFilters(resource.data??[],r=>`${r.nombre} ${r.codigo??''} ${r.descripcion??''}`,r=>r.nombre);const [form,setForm]=useState<MaestroCatalogo|null|undefined>(undefined);const estado=useEstadoRegistro((id,activo)=>catalogoService.estado(base,id,activo),resource.reload);return <PageContainer header={<><PageToolbar><Button onClick={()=>setForm(null)}><Plus size={16}/>{unidad?'Nueva unidad':'Nueva categoría'}</Button></PageToolbar><ListFilters {...filters} onReload={resource.reload}/></>}><QueryState {...resource}/>{!resource.loading&&!resource.error&&<RecordCards rows={filters.filtered} columns={[{key:'nombre',label:'Nombre',render:r=>r.nombre},{key:'extra',label:unidad?'Código':'Descripción',render:r=>(unidad?r.codigo:r.descripcion)||'—'},{key:'estado',label:'Estado',render:r=><StatusBadge active={r.estado}/>},{key:'actions',label:'',render:r=><TableActions active={r.estado} onEdit={()=>setForm(r)} onToggle={()=>estado.setTarget({id:String(r.id),estado:r.estado})}/>}]}/>} {form!==undefined&&<MaestroForm unidad={unidad} base={base} row={form} onClose={()=>setForm(undefined)} onSaved={resource.reload}/>}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/></PageContainer>}
