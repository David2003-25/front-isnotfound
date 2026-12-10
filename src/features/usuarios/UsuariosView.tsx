import { AdvancedFilters } from '../../components/layout/AdvancedFilters';
import {useAuth} from '../../context/AuthContext';
import { useState } from 'react';
import { Bell, Eye, EyeOff, LayoutGrid, Plus } from 'lucide-react';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { ListFilters } from '../../components/layout/ListFilters';
import { Button } from '../../components/ui/Button';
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
import { NAVIGATION_ITEMS } from '../../config/navigation';
import { useResource } from '../../hooks/useResource';
import { useListFilters } from '../../hooks/useListFilters';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { usuarioService } from '../../services/seguridadService';
import { sucursalesActivasUrl, sucursalesEmpresaUrl } from '../../services/rutasAdministrativas';
import { puedeDelegar } from '../../utils/delegacion';
import { deSucursal, opcionesSucursales } from '../configuracion/sucursales';
import { actualizarUsuarioPayload, inicializarUsuario } from './usuarioFormulario';
import type { Sucursal } from '../../types/configuracion';
import type { Usuario, UsuarioDatos, Rol, Modulo } from '../../types/seguridad';

function PasswordFields({
  password,
  confirm,
  setPassword,
  setConfirm,
}: {
  password: string;
  confirm: string;
  setPassword: (v: string) => void;
  setConfirm: (v: string) => void;
}) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const mismatch = confirm !== '' && confirm !== password;

  return (
    <>
      <div className="relative min-w-0">
        <UnderlineInput
          id="new-password"
          label="Contraseña"
          placeholder="Mínimo 6 caracteres"
          type={showPassword ? 'text' : 'password'}
          autoComplete="new-password"
          required
          minLength={6}
          maxLength={72}
          value={password}
          className="pr-8"
          onChange={e => setPassword(e.target.value)}
        />

        <button
          type="button"
          aria-label={
            showPassword
              ? 'Ocultar contraseña'
              : 'Mostrar contraseña'
          }
          aria-pressed={showPassword}
          onClick={() => setShowPassword(v => !v)}
          className="absolute right-0 top-4 flex h-8 w-7 items-center justify-center text-slate-500 hover:text-blue-600"
        >
          {showPassword
            ? <EyeOff size={16} />
            : <Eye size={16} />}
        </button>
      </div>

      <div className="min-w-0">
        <div className="relative">
          <UnderlineInput
            id="confirm-password"
            label="Confirmar contraseña"
            placeholder="Repetir contraseña"
            type={showConfirm ? 'text' : 'password'}
            autoComplete="new-password"
            required
            maxLength={72}
            value={confirm}
            aria-invalid={mismatch}
            aria-describedby={
              mismatch ? 'password-mismatch' : undefined
            }
            className={`pr-8 ${
              mismatch
                ? '!border-rose-500 focus:!border-rose-500 focus:!shadow-[0_1px_0_#f43f5e]'
                : ''
            }`}
            onChange={e => setConfirm(e.target.value)}
          />

          <button
            type="button"
            aria-label={
              showConfirm
                ? 'Ocultar confirmación'
                : 'Mostrar confirmación'
            }
            aria-pressed={showConfirm}
            onClick={() => setShowConfirm(v => !v)}
            className="absolute right-0 top-4 flex h-8 w-7 items-center justify-center text-slate-500 hover:text-blue-600"
          >
            {showConfirm
              ? <EyeOff size={16} />
              : <Eye size={16} />}
          </button>
        </div>

        {mismatch && (
          <p
            id="password-mismatch"
            className="mt-1 text-xs text-rose-600"
          >
            Las contraseñas no coinciden.
          </p>
        )}
      </div>
    </>
  );
}
function validarPassword(password:string,confirm:string){if(password!==confirm)throw new Error('Las contraseñas no coinciden.');if(password.length<6||new TextEncoder().encode(password).length>72)throw new Error('La contraseña debe tener al menos 6 caracteres y como máximo 72 bytes.');}
function UsuarioForm({
  row,
  roles,
  sucursales,
  onClose,
  onSaved,
}: {
  row: Usuario | null;
  roles: Rol[];
  sucursales: readonly Sucursal[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { usuario } = useAuth();

  const [initialValues] = useState(() => inicializarUsuario(row,
    sucursales.some(sucursal => sucursal.id === usuario?.sucursalId) ? (usuario?.sucursalId ?? '') : ''));

  const [draft, setDraft] =
    useState<UsuarioDatos>(initialValues);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const dirty =
    JSON.stringify(draft) !== JSON.stringify(initialValues) ||
    password !== '' ||
    confirm !== '';

  const set = (key: keyof UsuarioDatos, value: string) =>
    setDraft(d => ({
      ...d,
      [key]: value,
    }));
  const cambiaSucursal = row && draft.sucursalId !== row.sucursalId;
  const sucursalOptions = opcionesSucursales(sucursales, 'Seleccionar sucursal');
  if (row && !sucursales.some(sucursal => sucursal.id === row.sucursalId)) {
    sucursalOptions.push({ value: row.sucursalId, label: `${row.sucursalNombre} (actual)` });
  }
  const asignables = roles.filter(role => Array.isArray(role.modulos) && puedeDelegar(usuario?.modulos ?? [], role.modulos));
  const roleOptions = [{ value: '', label: 'Seleccionar rol' }, ...asignables.map(role => ({ value: role.id, label: role.nombre }))];
  if (row && !asignables.some(role => role.id === row.rolId)) {
    roleOptions.push({ value: row.rolId, label: row.rolNombre });
  }

  async function save() {
    const data = {
      ...draft,
      nombre: draft.nombre.trim(),
      apellido: draft.apellido.trim(),
      correo: draft.correo.trim(),
    };

    if (
      !data.nombre ||
      !data.apellido ||
      !data.correo ||
      !data.rolId ||
      !data.sucursalId
    ) {
      throw new Error(
        'Completa todos los campos obligatorios.'
      );
    }

    if ((!row || cambiaSucursal) && !sucursales.some(sucursal => sucursal.id === data.sucursalId)) {
      throw new Error('Selecciona una sucursal activa.');
    }
    if ((!row || data.rolId !== row.rolId) && !asignables.some(role => role.id === data.rolId)) {
      throw new Error('Selecciona un rol cuyos módulos puedas delegar.');
    }
    if (row) return usuarioService.actualizar(actualizarUsuarioPayload(row, data));
    validarPassword(password, confirm);

    return usuarioService.crear({
      ...data,
      passwordPlana: password,
    });
  }

  return (
    <RecordFormDialog
      title={row ? 'Editar usuario' : 'Nuevo usuario'}
      submitText={
        row ? 'Guardar cambios' : 'Registrar usuario'
      }
      maxWidth="3xl"
      compact
      dirty={dirty}
      onClose={onClose}
      onSaved={onSaved}
      onSave={save}
    >
      <ModalFormSection
        title="Datos del usuario"
        columns={2}
        compact
      >
        <UnderlineInput
          id="usuario-nombre"
          label="Nombres"
          placeholder="Ingresar nombres"
          required
          value={draft.nombre}
          onChange={e => set('nombre', e.target.value)}
        />

        <UnderlineInput
          id="usuario-apellido"
          label="Apellidos"
          placeholder="Ingresar apellidos"
          required
          value={draft.apellido}
          onChange={e => set('apellido', e.target.value)}
        />

        <UnderlineInput
          id="usuario-correo"
          label="Correo electrónico"
          placeholder="correo@empresa.pe"
          type="email"
          required
          value={draft.correo}
          onChange={e => set('correo', e.target.value)}
        />

        <UnderlineSelect
          id="usuario-rol"
          label="Rol"
          required
          searchable
          value={draft.rolId}
          onChange={e => set('rolId', e.target.value)}
          options={roleOptions}
        />
        <UnderlineSelect id="usuario-sucursal" label="Sucursal" required searchable value={draft.sucursalId}
          options={sucursalOptions} onChange={e => set('sucursalId', e.target.value)}/>
        {cambiaSucursal && <p role="status" className="self-end text-xs text-amber-800">
          Cambiar de sucursal cerrará las sesiones activas de este usuario.
        </p>}
      </ModalFormSection>

      {!row && (
        <ModalFormSection
          title="Credenciales de acceso"
          columns={2}
          compact
        >
          <PasswordFields
            password={password}
            confirm={confirm}
            setPassword={setPassword}
            setConfirm={setConfirm}
          />
        </ModalFormSection>
      )}
    </RecordFormDialog>
  );
}
function PasswordDialog({
  row,
  onClose,
  onSaved,
}: {
  row: Usuario;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');

  const dirty = password !== '' || confirm !== '';

  async function save() {
    validarPassword(password, confirm);

    return usuarioService.cambiarPassword(
      row.id,
      password
    );
  }

  return (
    <RecordFormDialog
      title="Cambiar contraseña"
      submitText="Cambiar contraseña"
      maxWidth="lg"
      compact
      dirty={dirty}
      onClose={onClose}
      onSaved={onSaved}
      onSave={save}
    >
      <div className="flex items-center gap-3 border-b border-slate-200 pb-3">
        <span
          className="
            grid h-10 w-10 shrink-0
            place-items-center rounded-full
            bg-[#E9EDFA] text-sm font-medium
            text-slate-600
          "
        >
          {row.nombre.charAt(0)}
          {row.apellido.charAt(0)}
        </span>

        <div className="min-w-0">
          <p className="text-sm font-medium text-slate-900">
            {row.nombre} {row.apellido}
          </p>

          <p className="break-all text-xs text-slate-500">
            {row.correo}
          </p>
        </div>
      </div>

      <ModalFormSection columns={1} compact>
        <PasswordFields
          password={password}
          confirm={confirm}
          setPassword={setPassword}
          setConfirm={setConfirm}
        />
      </ModalFormSection>
    </RecordFormDialog>
  );
}
function esModulo(value: unknown): value is Modulo {
  return !!value && typeof value === 'object' && 'id' in value && typeof value.id === 'string' && !!value.id.trim()
    && 'codigo' in value && typeof value.codigo === 'string' && !!value.codigo.trim()
    && 'nombre' in value && typeof value.nombre === 'string' && !!value.nombre.trim();
}

function ModulosUsuario({ user, roles, loading, error, onRetry }: {
  user: Usuario;
  roles: Rol[] | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
}) {
  if (loading) return <p role="status" className="text-sm text-slate-500">Cargando módulos autorizados…</p>;
  if (error) return <div className="space-y-2">
    <p role="alert" className="text-sm text-rose-700">No se pudieron consultar los roles. {error}</p>
    <Button type="button" size="sm" variant="outline" onClick={onRetry}>Reintentar</Button>
  </div>;
  if (!roles) return <p role="status" className="text-sm text-slate-600">La lista de roles recibida es inválida.</p>;
  const role = roles.find(item => item.id === user.rolId);
  if (!role) return <p role="status" className="text-sm text-slate-600">El rol asignado no está disponible.</p>;
  const modules = role.modulos;
  if (!Array.isArray(modules) || !modules.every(esModulo)) {
    return <p role="status" className="text-sm text-slate-600">La lista de módulos del rol es inválida.</p>;
  }
  if (!modules.length) return <p className="text-sm text-slate-500">Sin módulos asignados</p>;

  return <ul className="grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
    {modules.map(module => {
      const nav = NAVIGATION_ITEMS.find(item => item.module === module.codigo)
        ?? NAVIGATION_ITEMS.find(item => item.anyModules?.some(code => code === module.codigo));
      const Icon = module.codigo === 'NOTIFICACIONES' ? Bell : nav?.icon ?? LayoutGrid;
      return <li key={module.id} className="flex min-w-0 items-start gap-2">
        <Icon size={16} className="mt-0.5 shrink-0 text-slate-500" aria-hidden="true"/>
        <div className="min-w-0 wrap-break-word">
          <p className="text-sm font-medium text-slate-800">{module.nombre}</p>
          <p className="text-xs text-slate-500">{module.codigo}</p>
        </div>
      </li>;
    })}
  </ul>;
}

export function UsuariosView() {
  const r = useResource<Usuario[]>('/api/usuario/listarTodo');
  const roles = useResource<Rol[]>('/api/rol/listarTodo');
  const sucursales = useResource<Sucursal[]>(sucursalesEmpresaUrl);
  const activas = useResource<Sucursal[]>(sucursalesActivasUrl);

  const { usuario, refreshPermissions } = useAuth();

  const [form, setForm] = useState<{
    row: Usuario | null;
  } | null>(null);

  const [details, setDetails] = useState<Usuario | null>(null);
  const [password, setPassword] = useState<Usuario | null>(null);
  const [role, setRole] = useState('');
  const [sucursalId, setSucursalId] = useState('');

  const { filtered, ...filters } = useListFilters(
    deSucursal(r.data ?? [], sucursalId).filter(u => !role || u.rolId === role),
    u =>
      [
        u.nombre,
        u.apellido,
        u.correo,
        u.rolNombre,
        u.sucursalNombre,
      ].join(' '),
    u => `${u.nombre} ${u.apellido}`
  );

  const estado = useEstadoRegistro<Usuario>(
    async (id, active) => {
      await usuarioService.cambiarEstado(id, active);
      if (id === usuario?.id) refreshPermissions(true);
    },
    r.reload
  );

  const roleList = Array.isArray(roles.data) && roles.data.every(role =>
    role && typeof role.id === 'string' && !!role.id.trim() && typeof role.nombre === 'string'
  ) ? roles.data : null;
  const branches = activas.data?.filter(sucursal => sucursal.estado);
  const ready = !!roleList && !!branches && !!usuario?.sucursalId;
  function reloadUsuarios() {
    r.reload();
    refreshPermissions(true);
  }

  return (
    <PageContainer
      header={
        <PageToolbar
          filters={
            <ListFilters
              {...filters}
              onReload={() => {
                r.reload();
                roles.reload();
                sucursales.reload();
                activas.reload();
                setRole('');
                setSucursalId('');
              }}
            >
              <AdvancedFilters count={Number(!!role) + Number(!!sucursalId)}>
                <Select
                  label="Rol"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  options={[{ value: '', label: 'Todos' }, ...(roleList ?? []).map(rol => ({ value: rol.id, label: rol.nombre }))]}
                />
                <Select label="Sucursal" searchable value={sucursalId} onChange={e => setSucursalId(e.target.value)}
                  options={opcionesSucursales(sucursales.data ?? [], 'Todas las sucursales')}/>
              </AdvancedFilters>
            </ListFilters>
          }
        >
          <Button
            disabled={!ready}
            onClick={() => setForm({ row: null })}
          >
            <Plus size={16} />
            Nuevo usuario
          </Button>
        </PageToolbar>
      }
    >
      <QueryState {...roles} />
      <QueryState {...sucursales} />
      <QueryState {...activas} />

      {r.loading || r.error ? (
        <QueryState {...r} />
      ) : (
        <RecordCards<Usuario>
          rows={filtered}
          avatar={u => (
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#E9EDFA] text-sm font-medium text-slate-600">
              {u.nombre.charAt(0)}
              {u.apellido.charAt(0)}
            </span>
          )}
          columns={[
            {
              key: 'usuario',
              label: 'Usuario',
              render: u => (
                <div className="space-y-1">
                  {/* Nombre completo */}
                  <p className="break-words text-sm font-semibold text-slate-900">
                    {u.nombre} {u.apellido}
                  </p>

                  {/* Correo y rol */}
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-normal text-slate-500">
                    <span className="break-all">
                      {u.correo}
                    </span>

                    {u.rolNombre && (
                      <>
                        <span
                          className="text-slate-300"
                          aria-hidden="true"
                        >
                          ·
                        </span>

                        <span>{u.rolNombre}</span>
                      </>
                    )}
                  </div>
                </div>
              ),
            },
            {
              key: 'sucursal',
              label: 'Sucursal',
              render: u => u.sucursalNombre,
            },
            {
              key: 'estado',
              label: 'Estado',
              render: u => (
                <StatusBadge active={u.estado} />
              ),
            },
            {
              key: 'detalle',
              label: '',
              render: u => (
                <Button
                  type="button"
                  variant="outlinePrimary"
                  size="sm"
                  onClick={() => setDetails(u)}
                >
                  Ver usuario
                </Button>
              ),
            },
            {
              key: 'acciones',
              label: '',
              render: u => (
                <TableActions
                  active={u.estado}
                  onEdit={
                    ready
                      ? () => setForm({ row: u })
                      : undefined
                  }
                  onToggle={() => estado.setTarget(u)}
                  extra={[
                    {
                      label: 'Cambiar contraseña',
                      onClick: () => setPassword(u),
                    },
                  ]}
                />
              ),
            },
          ]}
        />
      )}

      {/* Registro y edición */}
      {form && ready && (
        <UsuarioForm
          row={form.row}
          roles={roleList ?? []}
          sucursales={branches ?? []}
          onClose={() => setForm(null)}
          onSaved={reloadUsuarios}
        />
      )}

      {/* Información del usuario */}
      {details && (
        <Dialog
          isOpen
          title="Detalle de usuario"
          maxWidth="xl"
          compact
          onClose={() => setDetails(null)}
        >
          <div className="flex items-center gap-3 border-b border-slate-200 pb-4">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-blue-50 text-sm font-semibold text-primary">
              {details.nombre.charAt(0)}{details.apellido.charAt(0)}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="wrap-break-word text-base font-semibold text-slate-900">{details.nombre} {details.apellido}</h3>
              <p className="wrap-break-word text-sm text-slate-500">{details.rolNombre}</p>
            </div>
            <StatusBadge active={details.estado}/>
          </div>
          <section className="space-y-2 border-b border-slate-200 py-4">
            <h4 className="text-sm font-semibold text-slate-900">Datos personales</h4>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <DetailField label="Nombres" value={details.nombre}/>
              <DetailField label="Apellidos" value={details.apellido}/>
              <DetailField label="Correo" value={details.correo}/>
            </div>
          </section>
          <section className="space-y-2 border-b border-slate-200 py-4">
            <h4 className="text-sm font-semibold text-slate-900">Acceso al sistema</h4>
            <div className="grid grid-cols-2 gap-3">
              <DetailField label="Rol" value={details.rolNombre}/>
              <DetailField label="Sucursal" value={details.sucursalNombre}/>
            </div>
          </section>
          <section className="space-y-2 pt-4">
            <h4 className="text-sm font-semibold text-slate-900">Módulos autorizados</h4>
            <ModulosUsuario user={details} roles={roleList} loading={roles.loading} error={roles.error} onRetry={roles.reload}/>
          </section>
        </Dialog>
      )}

      {/* Cambio de contraseña */}
      {password && (
        <PasswordDialog
          row={password}
          onClose={() => setPassword(null)}
          onSaved={reloadUsuarios}
        />
      )}

      {/* Confirmación de cambio de estado */}
      <EstadoConfirmDialog
        target={estado.target}
        busy={estado.busy}
        onClose={() => estado.setTarget(null)}
        onConfirm={estado.confirm}
      />
    </PageContainer>
  );
}
