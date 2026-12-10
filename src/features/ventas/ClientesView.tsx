import { useState } from 'react';
import { Plus, Mail, Phone, MapPin } from 'lucide-react';
import { DetailField } from '../../components/data/DetailField';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
import { EmptyRecords } from '../../components/data/EmptyRecords';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { identificadorInput } from '../../components/forms/identificadorInput';
import { AdvancedFilters, optionsFrom } from '../../components/layout/AdvancedFilters';
import { ListFilters } from '../../components/layout/ListFilters';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { QueryState } from '../../components/ui/QueryState';
import { Select } from '../../components/ui/Select';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { useResource } from '../../hooks/useResource';
import { ventasService } from '../../services/ventasService';
import { HttpError } from '../../services/httpClient';
import type { Cliente } from '../../types/ventas';
import { camposModificados, esRucValido, esUbigeoValido } from '../../utils/identificadores';

const fields = [
  ['ruc', 'RUC', 11, '11 dígitos'],
  ['razonSocial', 'Razón social', 255, 'Nombre de la empresa'],
  ['correoElectronico', 'Correo electrónico', 255, 'correo@empresa.pe'],
  ['telefono', 'Teléfono', 20, '999 999 999'],
  ['direccion', 'Dirección', 255, 'Av., calle, número'],
  ['ubigeo', 'Ubigeo', 6, '6 dígitos'],
  ['departamento', 'Departamento', 50, 'Ej. Lima'],
  ['provincia', 'Provincia', 50, 'Ej. Lima'],
  ['distrito', 'Distrito', 50, 'Ej. Ate'],
] as const;

type FieldKey = typeof fields[number][0];
const fieldByKey = Object.fromEntries(fields.map(([key, ...configuration]) => [key, configuration]));

function ClienteForm({ record, onClose, onSaved }: { record: Cliente | null; onClose: () => void; onSaved: () => void }) {
  const [initial] = useState(() => Object.fromEntries(fields.map(([key]) => [key, record?.[key] ?? ''])) as Record<FieldKey, string>);
  const [values, setValues] = useState(initial);
  const [rucDuplicado, setRucDuplicado] = useState(false);
  const dirty = fields.some(([key]) => values[key] !== initial[key]);
  const cambiaRuc = values.ruc !== initial.ruc;

  function field(key: FieldKey, wide = false) {
    const [label, limit, placeholder] = fieldByKey[key];
    const isRuc = key === 'ruc';
    const numeric = isRuc || key === 'ubigeo';
    const validateLength = numeric && (!record || values[key] !== initial[key]);
    const change = (value: string) => {
      if (isRuc) setRucDuplicado(false);
      setValues(current => ({ ...current, [key]: value }));
    };

    return (
      <div className={wide ? 'min-w-0 sm:col-span-2' : 'min-w-0'}>
        <UnderlineInput
          id={`cliente-${key}`}
          label={label}
          counter={isRuc ? limit : undefined}
          maxLength={limit}
          required={(isRuc && (!record || cambiaRuc)) || key === 'razonSocial'}
          aria-invalid={isRuc && rucDuplicado || undefined}
          type={key === 'correoElectronico' ? 'email' : key === 'telefono' ? 'tel' : 'text'}
          title={validateLength ? `Debe contener ${limit} dígitos` : undefined}
          placeholder={placeholder}
          value={values[key]}
          onChange={event => change(event.currentTarget.value)}
          {...(numeric ? identificadorInput(limit, change, validateLength ? limit : null) : {})}
        />
        {isRuc && record && cambiaRuc && <button type="button"
          className="mt-1 text-xs font-medium text-primary hover:underline" onClick={() => {
            setRucDuplicado(false);
            setValues(current => ({ ...current, ruc: initial.ruc }));
          }}>Restablecer RUC original</button>}
      </div>
    );
  }

  async function save() {
    if (!values.razonSocial.trim()) throw new Error('La razón social es obligatoria.');
    const { ruc, ...data } = Object.fromEntries(fields.map(([key]) => [key, values[key].trim()])) as Record<FieldKey, string>;
    if ((!record || cambiaRuc) && !esRucValido(ruc)) throw new Error('El RUC debe contener exactamente 11 dígitos.');
    if (data.ubigeo && data.ubigeo !== initial.ubigeo && !esUbigeoValido(data.ubigeo)) throw new Error('El ubigeo debe contener 6 dígitos.');
    try {
      if (record) await ventasService.actualizarCliente({ ...camposModificados(initial, data), id: record.id, ruc: cambiaRuc ? ruc : undefined });
      else await ventasService.crearCliente({ ...data, ruc });
    } catch (error) {
      if (error instanceof HttpError && error.status === 409) setRucDuplicado(true);
      throw error;
    }
  }

  return (
    <RecordFormDialog
      title={record ? 'Editar cliente' : 'Nuevo cliente'}
      submitText={record ? 'Guardar cambios' : 'Registrar cliente'}
      compact
      maxWidth="3xl"
      dirty={dirty}
      onClose={onClose}
      onSaved={onSaved}
      onSave={save}
    >
      <ModalFormSection title="Datos del cliente" columns={3} compact>
        {field('ruc')}{field('razonSocial', true)}
        {field('telefono')}{field('correoElectronico', true)}
      </ModalFormSection>
      <ModalFormSection title="Domicilio fiscal" columns={3} compact>
        {field('direccion', true)}{field('departamento')}
        {field('provincia')}{field('distrito')}{field('ubigeo')}
      </ModalFormSection>
    </RecordFormDialog>
  );
}
function ClienteDetail({
  cliente,
  onClose,
}: {
  cliente: Cliente;
  onClose: () => void;
}) {
  const format = (value?: string | null) =>
    value?.trim() || 'No registrado';

  return (
    <Dialog
      isOpen
      onClose={onClose}
      title="Detalle del cliente"
      maxWidth="3xl"
      compact
      flushBody
    >
      <div className="min-h-0 overflow-y-auto px-6 py-4 space-y-4">

        {/* Identidad comercial */}
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-medium tracking-wide text-slate-500">
              RAZÓN SOCIAL
            </p>

            <h3 className="break-words text-xl font-semibold tracking-tight text-slate-900">
              {cliente.razonSocial}
            </h3>

            <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              RUC&nbsp; {cliente.ruc}
            </span>
          </div>

          <div className="shrink-0">
            <StatusBadge active={cliente.estado} />
          </div>
        </div>

        {/* Información de contacto */}
        <section className="space-y-3 border-t border-slate-200 pt-3">
          <h4 className="text-sm font-semibold text-slate-800">
            Información de contacto
          </h4>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">

            <div className="flex min-w-0 items-center gap-3 sm:col-span-2">
              <Mail
                size={18}
                className="shrink-0 text-slate-500"
              />

              <DetailField
                label="Correo electrónico"
                value={format(cliente.correoElectronico)}
              />
            </div>

            <div className="flex min-w-0 items-center gap-3">
              <Phone
                size={18}
                className="shrink-0 text-slate-500"
              />

              <DetailField
                label="Teléfono"
                value={format(cliente.telefono)}
              />
            </div>
          </div>
        </section>

        {/* Domicilio fiscal */}
        <section className="space-y-3 border-t border-slate-200 pt-3">
          <div className="flex items-center gap-2">
            <MapPin size={16} className="text-slate-500" />

            <h4 className="text-sm font-semibold text-slate-800">
              Domicilio fiscal
            </h4>
          </div>

          <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:grid-cols-3">
            <div className="min-w-0 sm:col-span-2">
              <DetailField
                label="Dirección"
                value={format(cliente.direccion)}
              />
            </div>

            <DetailField
              label="Departamento"
              value={format(cliente.departamento)}
            />

            <DetailField
              label="Provincia"
              value={format(cliente.provincia)}
            />

            <DetailField
              label="Distrito"
              value={format(cliente.distrito)}
            />

            <DetailField
              label="Ubigeo"
              value={format(cliente.ubigeo)}
            />
          </div>
        </section>
      </div>

      {/* Pie del modal */}
      <div className="flex shrink-0 justify-end border-t border-slate-200 px-6 py-3">
        <button
          type="button"
          onClick={onClose}
          className="
            rounded-lg border border-slate-300
            bg-white px-4 py-2 text-xs font-medium
            text-slate-700 transition-colors
            hover:bg-slate-50
            focus-visible:outline-none
            focus-visible:ring-2
            focus-visible:ring-blue-500
          "
        >
          Cerrar
        </button>
      </div>
    </Dialog>
  );
}
function ClienteCard({
  cliente,
  onDetail,
  onEdit,
  onToggle,
}: {
  cliente: Cliente;
  onDetail: () => void;
  onEdit: () => void;
  onToggle: () => void;
}) {
  return (
    <article className="rounded-xl border border-slate-200 bg-white px-4 py-3">
      <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">

        {/* Información del cliente */}
        <div className="min-w-0 flex-1 space-y-1">

          <h3 className="break-words text-sm font-semibold text-slate-900">
            {cliente.razonSocial}
          </h3>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">

            <span>RUC: {cliente.ruc}</span>
            
            {cliente.telefono && (
              <>
                <span
                  className="text-slate-300"
                  aria-hidden="true"
                >
                  ·
                </span>

                <span>Telefono: </span>
                <span>{cliente.telefono}</span>
              </>
            )}

            {cliente.correoElectronico && (
              <>
                <span
                  className="text-slate-300"
                  aria-hidden="true"
                >
                  ·
                </span>
                <span>Correo Electronico: </span>
                <span className="break-all">
                  {cliente.correoElectronico}
                </span>
              </>
            )}

          </div>
        </div>

        {/* Estado y acciones */}
        <div className="ml-auto flex shrink-0 items-center gap-3">

          <StatusBadge active={cliente.estado} />

          <Button
            type="button"
            variant="outlinePrimary"
            size="sm"
            onClick={onDetail}
          >
            Ver cliente
          </Button>

          <TableActions
            active={cliente.estado}
            onEdit={onEdit}
            onToggle={onToggle}
          />

        </div>
      </div>
    </article>
  );
}
export function ClientesView() {
  const r = useResource<Cliente[]>('/api/cliente/listarTodo');

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('todos');
  const [order, setOrder] = useState('asc');

  const [departamento, set_departamento] = useState('');
  const [provincia, set_provincia] = useState('');
  const [distrito, set_distrito] = useState('');

  const [form, setForm] = useState<{
    record: Cliente | null;
  } | null>(null);

  const [detail, setDetail] = useState<Cliente | null>(null);

  const estado = useEstadoRegistro<Cliente>(
    ventasService.estadoCliente,
    r.reload
  );

  const rows = (r.data ?? [])
    .filter(
      x =>
        [
          x.razonSocial,
          x.ruc,
          x.correoElectronico,
          x.telefono,
        ]
          .join(' ')
          .toLowerCase()
          .includes(search.toLowerCase()) &&
        (!departamento || x.departamento === departamento) &&
        (!provincia || x.provincia === provincia) &&
        (!distrito || x.distrito === distrito) &&
        (status === 'todos' || x.estado === (status === 'activo'))
    )
    .sort(
      (a, b) =>
        (order === 'asc' ? 1 : -1) *
        a.razonSocial.localeCompare(b.razonSocial)
    );

  function handleReload() {
    setSearch('');
    setStatus('todos');
    setOrder('asc');
    set_departamento('');
    set_provincia('');
    set_distrito('');
    r.reload();
  }

  return (
    <PageContainer
      header={
        <PageToolbar
          filters={
            <ListFilters
              search={search}
              onSearch={setSearch}
              status={status}
              onStatus={setStatus}
              order={order}
              onOrder={setOrder}
              onReload={handleReload}
            >
              <AdvancedFilters
                count={
                  [departamento, provincia, distrito]
                    .filter(Boolean).length
                }
              >
                <Select
                  label="Departamento"
                  value={departamento}
                  onChange={e => set_departamento(e.target.value)}
                  options={optionsFrom(
                    (r.data ?? []).map(x => x.departamento),
                    'Todos'
                  )}
                />

                <Select
                  label="Provincia"
                  value={provincia}
                  onChange={e => set_provincia(e.target.value)}
                  options={optionsFrom(
                    (r.data ?? []).map(x => x.provincia),
                    'Todos'
                  )}
                />

                <Select
                  label="Distrito"
                  value={distrito}
                  onChange={e => set_distrito(e.target.value)}
                  options={optionsFrom(
                    (r.data ?? []).map(x => x.distrito),
                    'Todos'
                  )}
                />
              </AdvancedFilters>
            </ListFilters>
          }
        >
          <Button
            size="sm"
            onClick={() => setForm({ record: null })}
          >
            <Plus size={15} />
            Nuevo cliente
          </Button>
        </PageToolbar>
      }
    >
      <QueryState {...r} />

      {/* Listado de clientes */}
      {!r.loading && !r.error && (
        rows.length > 0 ? (
          <div className="space-y-2">
            {rows.map(cliente => (
              <ClienteCard
                key={cliente.id}
                cliente={cliente}
                onDetail={() => setDetail(cliente)}
                onEdit={() => setForm({ record: cliente })}
                onToggle={() => estado.setTarget(cliente)}
              />
            ))}
          </div>
        ) : (
          <EmptyRecords />
        )
      )}

      {/* Registro y edición */}
      {form && (
        <ClienteForm
          record={form.record}
          onClose={() => setForm(null)}
          onSaved={r.reload}
        />
      )}

      {/* Información del cliente */}
      {detail && (
        <ClienteDetail
          cliente={detail}
          onClose={() => setDetail(null)}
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
