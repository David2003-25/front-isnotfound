import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {useAuth} from '../../context/AuthContext';
import { useState } from 'react';
import { Plus, Eye, EyeOff } from 'lucide-react';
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
import { useResource } from '../../hooks/useResource';
import { useListFilters } from '../../hooks/useListFilters';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { usuarioService } from '../../services/seguridadService';
import type { Usuario, UsuarioDatos, Rol } from '../../types/seguridad';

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
  onClose,
  onSaved,
}: {
  row: Usuario | null;
  roles: Rol[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { usuario } = useAuth();

  const initialValues: UsuarioDatos = {
    nombre: row?.nombre ?? '',
    apellido: row?.apellido ?? '',
    correo: row?.correo ?? '',
    rolId: row?.rolId ?? '',
    sucursalId: usuario?.sucursalId ?? '',
  };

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

    if (row) {
      return usuarioService.actualizar({
        ...data,
        usuarioId: row.id,
        ...(data.sucursalId === row.sucursalId
          ? { sucursalId: undefined }
          : {}),
      });
    }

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
          value={draft.rolId}
          onChange={e => set('rolId', e.target.value)}
          options={[
            { value: '', label: 'Seleccionar rol' },
            ...roles.map(r => ({
              value: r.id,
              label: r.nombre,
            })),
          ]}
        />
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
export function UsuariosView() {
  const r = useResource<Usuario[]>('/api/usuario/listarTodo');
  const roles = useResource<Rol[]>('/api/rol/listarTodo');

  const { usuario } = useAuth();

  const [form, setForm] = useState<{
    row: Usuario | null;
  } | null>(null);

  const [details, setDetails] = useState<Usuario | null>(null);
  const [password, setPassword] = useState<Usuario | null>(null);
  const [role, setRole] = useState('');

  const { filtered, ...filters } = useListFilters(
    (r.data ?? []).filter(u => !role || u.rolNombre === role),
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
    usuarioService.cambiarEstado,
    r.reload
  );

  const ready = !!roles.data && !!usuario?.sucursalId;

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
                setRole('');
              }}
            >
              <AdvancedFilters count={role ? 1 : 0}>
                <Select
                  label="Rol"
                  value={role}
                  onChange={e => setRole(e.target.value)}
                  options={optionsFrom(
                    (roles.data ?? []).map(r => r.nombre),
                    'Todos'
                  )}
                />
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
                  variant="outline"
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
          roles={roles.data ?? []}
          onClose={() => setForm(null)}
          onSaved={r.reload}
        />
      )}

      {/* Información del usuario */}
      {details && (
        <Dialog
          isOpen
          title="Detalle de usuario"
          onClose={() => setDetails(null)}
        >
          <ModalFormSection title="Información">
            <DetailField
              label="Nombre completo"
              value={`${details.nombre} ${details.apellido}`}
            />

            <DetailField
              label="Correo"
              value={details.correo}
            />

            <DetailField
              label="Rol"
              value={details.rolNombre}
            />

            <DetailField
              label="Sucursal"
              value={details.sucursalNombre}
            />

            <DetailField
              label="Estado"
              value={details.estado ? 'Activo' : 'Inactivo'}
            />
          </ModalFormSection>
        </Dialog>
      )}

      {/* Cambio de contraseña */}
      {password && (
        <PasswordDialog
          row={password}
          onClose={() => setPassword(null)}
          onSaved={r.reload}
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
