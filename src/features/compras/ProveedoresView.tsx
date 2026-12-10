import { AdvancedFilters, optionsFrom } from '../../components/layout/AdvancedFilters';
import { Select } from '../../components/ui/Select';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { identificadorInput } from '../../components/forms/identificadorInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { useState } from 'react';
import { Plus, Mail, Phone, MapPin, UserRound, } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { ListFilters } from '../../components/layout/ListFilters';
import { EmptyRecords } from '../../components/data/EmptyRecords';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { DetailField } from '../../components/data/DetailField';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { Dialog } from '../../components/ui/Dialog';
import { Button } from '../../components/ui/Button';
import { QueryState } from '../../components/ui/QueryState';
import { useResource } from '../../hooks/useResource';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { comprasService } from '../../services/comprasService';
import { HttpError } from '../../services/httpClient';
import { camposModificados, soloDigitos } from '../../utils/identificadores';
import type { Proveedor } from '../../types/compras';
import { esTipoDocumentoProveedor, esTipoRuc, tiposDocumentoProveedor, validarDocumentoProveedor } from './documentoProveedor';
const fields = [['tipoDocumento', 'Tipo de documento', 20], ['numeroDocumento', 'Número de documento', 20], ['razonSocial', 'Razón social', 255], ['nombreComercial', 'Nombre comercial', 255], ['correoElectronico', 'Correo electrónico', 255], ['telefono', 'Teléfono', 20], ['pais', 'País', 50], ['direccion', 'Dirección', 255], ['contacto', 'Contacto', 100]] as const;
type FieldKey = (typeof fields)[number][0];
function ProveedorForm({
    record,
    onClose,
    onSaved,
}: {
    record: Proveedor | null;
    onClose: () => void;
    onSaved: () => void;
}) {
    const [initialValues] = useState(() => Object.fromEntries(
        fields.map(([key]) => [
            key,
            record ? (record[key] ?? '') : (key === 'tipoDocumento' ? tiposDocumentoProveedor[0].value : ''),
        ])
    ) as Record<FieldKey, string>);

    const [values, setValues] = useState(initialValues);
    const [documentoDuplicado, setDocumentoDuplicado] = useState(false);
    const cambiaDocumento = values.numeroDocumento !== initialValues.numeroDocumento;
    const legadoSinTipo = !!record && !record.tipoDocumento?.trim();

    const dirty = fields.some(
        ([key]) => values[key] !== initialValues[key]
    );

    function renderField(
        key: FieldKey,
        placeholder: string,
        className = ''
    ) {
        const field = fields.find(([k]) => k === key)!;
        const [, label, maxLength] = field;

        const documento = key === 'numeroDocumento';
        const validarNumero = documento && (!record || cambiaDocumento);
        const ruc = documento && esTipoRuc(values.tipoDocumento);
        const required = key === 'razonSocial' || validarNumero;
        const change = (value: string) => {
            if (documento) setDocumentoDuplicado(false);
            setValues(previous => ({ ...previous, [key]: value }));
        };

        return (
            <div className={`min-w-0 ${className}`}>
                <UnderlineInput
                    id={`proveedor-${key}`}
                    label={key === 'contacto' ? 'Persona de contacto' : label}
                    placeholder={placeholder}
                    maxLength={maxLength}
                    required={required}
                    readOnly={documento && legadoSinTipo}
                    title={ruc && validarNumero ? 'Debe contener 11 dígitos' : undefined}
                    aria-invalid={documento && documentoDuplicado || undefined}
                    type={
                        key === 'correoElectronico'
                            ? 'email'
                            : key === 'telefono'
                                ? 'tel'
                                : 'text'
                    }
                    value={values[key]}
                    onChange={e => change(e.target.value)}
                    {...(ruc ? identificadorInput(11, change, validarNumero ? 11 : null) : {})}
                />
                {documento && record && cambiaDocumento && <button type="button"
                    className="mt-1 text-xs font-medium text-primary hover:underline" onClick={() => {
                        setDocumentoDuplicado(false);
                        setValues(previous => ({ ...previous, numeroDocumento: initialValues.numeroDocumento }));
                    }}>Restablecer documento original</button>}
            </div>
        );
    }

    async function save() {
        const { tipoDocumento, numeroDocumento, ...data } = Object.fromEntries(
            fields.map(([key]) => [key, values[key].trim()])
        ) as Record<FieldKey, string>;
        if (!data.razonSocial) throw new Error('La razón social es obligatoria.');
        if (!record && !esTipoDocumentoProveedor(tipoDocumento)) {
            throw new Error('Selecciona un tipo de documento válido.');
        }
        const documento = !record || cambiaDocumento ? validarDocumentoProveedor(record ? record.tipoDocumento : tipoDocumento, numeroDocumento) : undefined;
        try {
            if (record) await comprasService.actualizarProveedor({ ...camposModificados(initialValues, data), id: record.id, numeroDocumento: documento });
            else await comprasService.crearProveedor({ ...data, tipoDocumento, numeroDocumento: documento ?? '' });
        } catch (error) {
            if (error instanceof HttpError && error.status === 409) setDocumentoDuplicado(true);
            throw error;
        }
    }

    return (
        <RecordFormDialog
            title={record ? 'Editar proveedor' : 'Nuevo proveedor'}
            submitText={record ? 'Guardar cambios' : 'Registrar proveedor'}
            maxWidth="3xl"
            compact
            dirty={dirty}
            onClose={onClose}
            onSaved={onSaved}
            onSave={save}
        >
            <ModalFormSection
                title="Datos comerciales"
                columns={3}
                compact
            >
                {/* Primera fila */}
                <UnderlineSelect
                    id="proveedor-tipoDocumento"
                    label="Tipo de documento"
                    required={!record}
                    disabled={!!record}
                    value={values.tipoDocumento}
                    options={record ? [{ value: values.tipoDocumento, label: values.tipoDocumento || 'Sin tipo registrado' }] : tiposDocumentoProveedor}
                    onChange={e => {
                        setDocumentoDuplicado(false);
                        const tipo = e.target.value;
                        setValues(previous => ({ ...previous, tipoDocumento: tipo,
                            numeroDocumento: esTipoRuc(tipo) ? soloDigitos(previous.numeroDocumento, 11) : previous.numeroDocumento,
                        }));
                    }}
                />
                {renderField('numeroDocumento', 'Ingresar documento')}
                {renderField('pais', 'Ej. Perú, China')}
                {legadoSinTipo && <p className="text-xs text-slate-500 sm:col-span-3">
                    Se necesita un tipo de documento registrado para corregir el número.
                </p>}

                {/* Segunda fila */}
                <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:col-span-3 sm:grid-cols-2">
                    {renderField('razonSocial', 'Nombre de la empresa')}
                    {renderField('nombreComercial', 'Nombre comercial')}
                </div>

                {/* Tercera fila */}
                {renderField(
                    'direccion',
                    'Av., calle, número',
                    'sm:col-span-3'
                )}
            </ModalFormSection>

            <ModalFormSection
                title="Información de contacto"
                columns={3}
                compact
            >
                {/* Cuarta fila */}
                {renderField('contacto', 'Nombres y apellidos')}
                {renderField('telefono', 'Código de país y número')}
                {renderField('correoElectronico', 'correo@empresa.com')}
            </ModalFormSection>
        </RecordFormDialog>
    );
}
function ProveedorDetail({
    proveedor,
    onClose,
}: {
    proveedor: Proveedor;
    onClose: () => void;
}) {
    const format = (value?: string | null) =>
        value?.trim() || 'No registrado';

    return (
        <Dialog
            isOpen
            onClose={onClose}
            title="Detalle del proveedor"
            maxWidth="3xl"
            compact
            flushBody
        >
            <div className="min-h-0 space-y-4 overflow-y-auto px-6 py-4">

                {/* Identidad comercial */}
                <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0 space-y-1.5">
                        <p className="text-xs font-medium tracking-wide text-slate-500">
                            RAZÓN SOCIAL
                        </p>

                        <h3 className="break-words text-xl font-semibold tracking-tight text-slate-900">
                            {proveedor.razonSocial}
                        </h3>

                        <p className="break-words text-sm text-slate-500">
                            {format(proveedor.nombreComercial)}
                        </p>

                        <span className="inline-flex rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                            {proveedor.tipoDocumento}&nbsp;
                            {proveedor.numeroDocumento}
                        </span>
                    </div>

                    <div className="shrink-0">
                        <StatusBadge active={proveedor.estado} />
                    </div>
                </div>

                {/* Información de contacto */}
                <section className="space-y-3 border-t border-slate-200 pt-3">
                    <h4 className="text-sm font-semibold text-slate-800">
                        Información de contacto
                    </h4>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">

                        <div className="flex min-w-0 items-center gap-2.5">
                            <UserRound
                                size={18}
                                className="shrink-0 text-slate-500"
                            />

                            <DetailField
                                label="Persona de contacto"
                                value={format(proveedor.contacto)}
                            />
                        </div>

                        <div className="flex min-w-0 items-center gap-2.5">
                            <Phone
                                size={18}
                                className="shrink-0 text-slate-500"
                            />

                            <DetailField
                                label="Teléfono"
                                value={format(proveedor.telefono)}
                            />
                        </div>

                        <div className="flex min-w-0 items-center gap-2.5">
                            <Mail
                                size={18}
                                className="shrink-0 text-slate-500"
                            />

                            <DetailField
                                label="Correo electrónico"
                                value={format(proveedor.correoElectronico)}
                            />
                        </div>

                    </div>
                </section>

                {/* Ubicación */}
                <section className="space-y-3 border-t border-slate-200 pt-3">
                    <div className="flex items-center gap-2">
                        <MapPin
                            size={16}
                            className="text-slate-500"
                        />

                        <h4 className="text-sm font-semibold text-slate-800">
                            Ubicación
                        </h4>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="min-w-0 sm:col-span-2">
                            <DetailField
                                label="Dirección"
                                value={format(proveedor.direccion)}
                            />
                        </div>

                        <DetailField
                            label="País"
                            value={format(proveedor.pais)}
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
function ProveedorCard({
    proveedor,
    onDetail,
    onEdit,
    onToggle,
}: {
    proveedor: Proveedor;
    onDetail: () => void;
    onEdit: () => void;
    onToggle: () => void;
}) {
    return (
        <article className="rounded-xl border border-slate-200 bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-3 sm:flex-nowrap">

                {/* Información del proveedor */}
                <div className="min-w-0 flex-1 space-y-1">
                    <h3 className="break-words text-sm font-semibold text-slate-900">
                        {proveedor.razonSocial}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">

                        <span>
                            {proveedor.tipoDocumento} {proveedor.numeroDocumento}
                        </span>

                        {proveedor.pais && (
                            <>
                                <span className="text-slate-300" aria-hidden="true">
                                    ·
                                </span>
                                <span>{proveedor.pais}</span>
                            </>
                        )}

                        {proveedor.telefono && (
                            <>
                                <span className="text-slate-300" aria-hidden="true">
                                    ·
                                </span>
                                <span>{proveedor.telefono}</span>
                            </>
                        )}

                    </div>
                </div>

                {/* Estado y acciones */}
                <div className="ml-auto flex shrink-0 items-center gap-3">

                    <StatusBadge active={proveedor.estado} />

                    <Button
                        type="button"
                        variant="outlinePrimary"
                        size="sm"
                        onClick={onDetail}
                    >
                        Ver proveedor
                    </Button>

                    <TableActions
                        active={proveedor.estado}
                        onEdit={onEdit}
                        onToggle={onToggle}
                    />

                </div>
            </div>
        </article>
    );
}
export function ProveedoresView() {
    const r = useResource<Proveedor[]>('/api/proveedor/listarTodo'); const [search, setSearch] = useState(''), [status, setStatus] = useState('todos'), [order, setOrder] = useState('asc'); const [pais, set_pais] = useState(''), [tipoDocumento, set_tipoDocumento] = useState(''); const [form, setForm] = useState<{ record: Proveedor | null } | null>(null); const [detail, setDetail] = useState<Proveedor | null>(null); const estado = useEstadoRegistro<Proveedor>(comprasService.estadoProveedor, r.reload); const rows = (r.data ?? []).filter(x => [x.razonSocial, x.numeroDocumento, x.nombreComercial, x.contacto].join(' ').toLowerCase().includes(search.toLowerCase()) && (!pais || x.pais === pais) && (!tipoDocumento || x.tipoDocumento === tipoDocumento) && (status === 'todos' || x.estado === (status === 'activo'))).sort((a, b) => (order === 'asc' ? 1 : -1) * a.razonSocial.localeCompare(b.razonSocial)); return <PageContainer header={<><PageToolbar filters={<ListFilters search={search} onSearch={setSearch} status={status} onStatus={setStatus} order={order} onOrder={setOrder} onReload={() => { setSearch(''); setStatus('todos'); setOrder('asc'); set_pais(''); set_tipoDocumento(''); r.reload() }}><AdvancedFilters count={[pais, tipoDocumento].filter(Boolean).length}><Select label="País" value={pais} onChange={e => set_pais(e.target.value)} options={optionsFrom((r.data ?? []).map(x => x.pais), 'Todos')} /><Select label="Tipo de documento" value={tipoDocumento} onChange={e => set_tipoDocumento(e.target.value)} options={optionsFrom((r.data ?? []).map(x => x.tipoDocumento), 'Todos')} /></AdvancedFilters></ListFilters>}><Button size="sm" onClick={() => setForm({ record: null })}><Plus size={15} />Nuevo proveedor</Button></PageToolbar></>}><QueryState {...r} />{!r.loading && !r.error && (
        rows.length > 0 ? (
            <div className="space-y-2">
                {rows.map(proveedor => (
                    <ProveedorCard
                        key={proveedor.id}
                        proveedor={proveedor}
                        onDetail={() => setDetail(proveedor)}
                        onEdit={() => setForm({ record: proveedor })}
                        onToggle={() => estado.setTarget(proveedor)}
                    />
                ))}
            </div>
        ) : (
            <EmptyRecords />
        )
    )} {form && <ProveedorForm record={form.record} onClose={() => setForm(null)} onSaved={r.reload} />}{detail && (
        <ProveedorDetail
            proveedor={detail}
            onClose={() => setDetail(null)}
        />
    )}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={() => estado.setTarget(null)} onConfirm={estado.confirm} /></PageContainer>
}
