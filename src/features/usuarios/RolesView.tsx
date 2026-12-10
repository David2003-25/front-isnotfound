import { AdvancedFilters } from '../../components/layout/AdvancedFilters';
import { useState } from 'react';
import {Plus,RefreshCw,CheckCircle,MinusCircle,} from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { FilterBar } from '../../components/layout/FilterBar';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { IconButton } from '../../components/ui/IconButton';
import { Button } from '../../components/ui/Button';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { QueryState } from '../../components/ui/QueryState';
import { Dialog } from '../../components/ui/Dialog';
import { RecordCards } from '../../components/data/RecordCards';
import { TableActions } from '../../components/data/TableActions';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { useResource } from '../../hooks/useResource';
import { rolService } from '../../services/seguridadService';
import { useAuth } from '../../context/AuthContext';
import { abarcaCatalogo, puedeDelegar } from '../../utils/delegacion';
import type { Rol, Modulo } from '../../types/seguridad';
function RolForm({
    row,
    modulos,
    onClose,
    onSaved,
}: {
    row: Rol | null;
    modulos: Modulo[];
    onClose: () => void;
    onSaved: () => void;
}) {
    const initialNombre = row?.nombre ?? '';
    const initialIds = row?.modulos.map(m => m.id) ?? [];

    const [nombre, setNombre] = useState(initialNombre);
    const [ids, setIds] = useState<string[]>(initialIds);

    const dirty =
        nombre !== initialNombre ||
        ids.length !== initialIds.length ||
        ids.some(id => !initialIds.includes(id));

    const allSelected =
        modulos.length > 0 &&
        modulos.every(m => ids.includes(m.id));

    function toggleAll() {
        setIds(
            allSelected
                ? []
                : modulos.map(m => m.id)
        );
    }

    function toggleModulo(id: string, checked: boolean) {
        setIds(previous =>
            checked
                ? [...new Set([...previous, id])]
                : previous.filter(value => value !== id)
        );
    }

    async function save() {
        if (!nombre.trim() || !ids.length) {
            throw new Error(
                'Ingresa un nombre y selecciona al menos un módulo.'
            );
        }
        if (ids.some(id => !modulos.some(modulo => modulo.id === id))) {
            throw new Error('Los módulos seleccionados superan las autoridades que puedes delegar.');
        }

        const data = {
            nombre: nombre.trim(),
            modulosIds: ids,
        };

        return row
            ? rolService.actualizar({
                ...data,
                id: row.id,
            })
            : rolService.crear(data);
    }

    return (
        <RecordFormDialog
            title={row ? 'Editar rol' : 'Nuevo rol'}
            submitText={
                row ? 'Guardar cambios' : 'Registrar rol'
            }
            maxWidth="xl"
            compact
            dirty={dirty}
            onClose={onClose}
            onSaved={onSaved}
            onSave={save}
        >
            <UnderlineInput
                id="rol-nombre"
                label="Nombre del rol"
                placeholder="Ej. Gestor comercial"
                required
                maxLength={50}
                value={nombre}
                onChange={e => setNombre(e.target.value)}
            />

            <div className="space-y-3 border-t border-slate-200 pt-3">
                <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-slate-800">
                        Módulos autorizados
                    </h4>

                    <button
                        type="button"
                        disabled={!modulos.length}
                        onClick={toggleAll}
                        className="
              text-xs font-medium text-blue-600
              transition-colors hover:text-blue-800
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
                    >
                        {allSelected
                            ? 'Deseleccionar todos'
                            : 'Seleccionar todos'}
                    </button>
                </div>

                <div className="grid grid-cols-1 gap-x-5 gap-y-1 sm:grid-cols-2">
                    {modulos.map(modulo => (
                        <label
                            key={modulo.id}
                            className="
                flex min-h-8 cursor-pointer
                items-center gap-2.5
                rounded-md px-1
                transition-colors hover:bg-slate-50
              "
                        >
                            <input
                                type="checkbox"
                                checked={ids.includes(modulo.id)}
                                onChange={e =>
                                    toggleModulo(
                                        modulo.id,
                                        e.target.checked
                                    )
                                }
                                className="
                                            h-4 w-4 shrink-0 cursor-pointer
                                            appearance-none rounded-full
                                            border border-slate-400 bg-white
                                            checked:border-blue-600
                                            checked:bg-blue-600
                                            checked:shadow-[inset_0_0_0_3px_white]
                                            transition-colors
                                            hover:border-blue-600
                                            focus-visible:outline-none
                                            focus-visible:ring-2
                                            focus-visible:ring-blue-200
                                            focus-visible:ring-offset-2
                                            "
                            />

                            <span className="text-sm text-slate-700">
                                {modulo.nombre}
                            </span>
                        </label>
                    ))}
                </div>

                <p className="text-xs text-slate-500">
                    {ids.length} de {modulos.length} módulos seleccionados
                </p>
            </div>
        </RecordFormDialog>
    );
}
function RolDetail({
  rol,
  modulos,
  onClose,
}: {
  rol: Rol;
  modulos: Modulo[] | null | undefined;
  onClose: () => void;
}) {
  const ids = new Set(rol.modulos.map(m => m.id));
  const disponibles = modulos ?? rol.modulos;

  const totalAutorizados = disponibles.filter(
    m => ids.has(m.id)
  ).length;

  return (
    <Dialog
      isOpen
      title="Permisos del rol"
      onClose={onClose}
      maxWidth="xl"
      compact
      flushBody
    >
      <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-4">

        {/* Identidad del rol */}
        <div className="space-y-1">
          <p className="text-xs font-medium tracking-wide text-slate-500">
            NOMBRE DEL ROL
          </p>

          <h3 className="break-words text-xl font-semibold tracking-tight text-slate-900">
            {rol.nombre}
          </h3>

          <p className="text-sm text-slate-500">
            {modulos
              ? abarcaCatalogo(rol.modulos, modulos) ? 'Acceso a todo el catálogo de módulos'
                : `Acceso a ${totalAutorizados} de ${modulos.length} módulos`
              : `${rol.modulos.length} módulos autorizados`}
          </p>
        </div>

        {/* Permisos */}
        <section className="space-y-3 border-t border-slate-200 pt-3">
          <h4 className="text-sm font-semibold text-slate-800">
            Permisos de acceso
          </h4>

          {!modulos && (
            <p className="text-xs text-amber-700">
              No se pudo consultar el catálogo completo
              de módulos.
            </p>
          )}

          <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-2">
            {disponibles.map(modulo => {
              const autorizado = ids.has(modulo.id);

              return (
                <div
                  key={modulo.id}
                  className="flex items-center gap-2.5"
                >
                  {autorizado ? (
                    <CheckCircle
                      size={18}
                      className="shrink-0 text-green-700"
                      aria-hidden="true"
                    />
                  ) : (
                    <MinusCircle
                      size={18}
                      className="shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                  )}

                  <span
                    className={`text-sm ${
                      autorizado
                        ? 'text-slate-800'
                        : 'text-slate-500'
                    }`}
                  >
                    {modulo.nombre}
                    <span className="sr-only">
                      {autorizado
                        ? ': Con acceso'
                        : ': Sin acceso'}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Leyenda */}
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-200 pt-3">
          <div className="flex items-center gap-1.5">
            <CheckCircle
              size={15}
              className="text-green-700"
            />
            <span className="text-xs text-slate-500">
              Con acceso
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <MinusCircle
              size={15}
              className="text-slate-400"
            />
            <span className="text-xs text-slate-500">
              Sin acceso
            </span>
          </div>
        </div>
      </div>

      {/* Pie del modal */}
      <div className="flex shrink-0 justify-end border-t border-slate-200 px-6 py-3">
        <Button
          type="button"
          variant="outline"
          onClick={onClose}
        >
          Cerrar
        </Button>
      </div>
    </Dialog>
  );
}
export function RolesView() { const { usuario, refreshPermissions } = useAuth(); const r = useResource<Rol[]>('/api/rol/listarTodo'); const modulos = useResource<Modulo[]>('/api/rol/modulos'); const delegables = (modulos.data ?? []).filter(modulo => puedeDelegar(usuario?.modulos ?? [], [modulo])); const [search, setSearch] = useState(''); const [order, setOrder] = useState('asc'); const [module, setModule] = useState(''); const [form, setForm] = useState<{ row: Rol | null } | null>(null); const [details, setDetails] = useState<Rol | null>(null); const rows = (r.data ?? []).filter(x => (!module || x.modulos.some(m => m.codigo === module)) && [x.nombre, ...x.modulos.map(m => m.codigo)].join(' ').toLowerCase().includes(search.toLowerCase())).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') * (order === 'asc' ? 1 : -1)); return <PageContainer header={<><PageToolbar><Button disabled={!delegables.length} onClick={() => setForm({ row: null })}><Plus size={16} />Nuevo rol</Button></PageToolbar><FilterBar><SearchInput value={search} onChange={setSearch} /><Select aria-label="Ordenar por" value={order} onChange={e => setOrder(e.target.value)} options={[{ value: 'asc', label: 'Ordenar: A–Z' }, { value: 'desc', label: 'Ordenar: Z–A' }]} /><AdvancedFilters count={module ? 1 : 0}><Select label="Módulo autorizado" value={module} onChange={e => setModule(e.target.value)} options={[{ value: '', label: 'Todos' }, ...(modulos.data ?? []).map(m => ({ value: m.codigo, label: m.nombre }))]} /></AdvancedFilters><IconButton label="Actualizar listado" onClick={() => { setSearch(''); setOrder('asc'); setModule(''); r.reload(); modulos.reload() }}><RefreshCw size={16} /></IconButton></FilterBar></>}><QueryState {...modulos} />{r.loading || r.error ? <QueryState {...r} /> : <RecordCards rows={rows} columns={[{ key: 'nombre', label: 'Nombre del rol', render: x => <span className="font-medium">{x.nombre}</span> }, { key: 'modulos', label: 'Módulos autorizados', render: x => x.modulos.length }, { key: 'acciones', label: '', render: x => <TableActions onEdit={modulos.data && puedeDelegar(usuario?.modulos ?? [], x.modulos) ? () => setForm({ row: x }) : undefined} extra={[{ label: 'Ver permisos', onClick: () => setDetails(x) }]} /> }]} />}{form && modulos.data && <RolForm row={form.row} modulos={delegables} onClose={() => setForm(null)} onSaved={() => { r.reload(); refreshPermissions(true); }} />} {details && (
  <RolDetail
    rol={details}
    modulos={modulos.data}
    onClose={() => setDetails(null)}
  />
)}</PageContainer> }
