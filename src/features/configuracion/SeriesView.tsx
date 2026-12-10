import { useState } from 'react';
import { Plus } from 'lucide-react';
import { DataTable } from '../../components/data/DataTable';
import { EstadoConfirmDialog } from '../../components/data/EstadoConfirmDialog';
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
import { QueryState } from '../../components/ui/QueryState';
import { Select } from '../../components/ui/Select';
import { useAuth } from '../../context/AuthContext';
import { useEstadoRegistro } from '../../hooks/useEstadoRegistro';
import { useListFilters } from '../../hooks/useListFilters';
import { useResource } from '../../hooks/useResource';
import { listarSeriesEmpresa, serieService } from '../../services/configuracionService';
import { sucursalesActivasUrl, sucursalesEmpresaUrl } from '../../services/rutasAdministrativas';
import { tiposDocumento, type CrearSerieRequest, type Serie, type Sucursal } from '../../types/configuracion';
import { deSucursal, opcionesSucursales } from './sucursales';

const labelTipo = (tipo: string) => tiposDocumento.find(item => item.value === tipo)?.label ?? tipo;

function SerieForm({ series, anterior, sucursales, onClose, onSaved }: {
  series: readonly Serie[];
  anterior: Serie | null;
  sucursales: readonly Sucursal[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const { usuario } = useAuth();
  const [initial] = useState<CrearSerieRequest>(() => ({
    sucursalId: anterior?.sucursalId ?? (sucursales.some(s => s.id === usuario?.sucursalId) ? usuario?.sucursalId ?? '' : ''),
    tipoDocumento: anterior?.tipoDocumento ?? '',
    serie: '',
  }));
  const [draft, setDraft] = useState(initial);
  const [confirmada, setConfirmada] = useState(false);
  const activa = anterior ?? series.find(item => item.sucursalId === draft.sucursalId && item.estado && item.tipoDocumento === draft.tipoDocumento);
  const codigo = draft.serie.trim().toUpperCase();
  function change(key: keyof CrearSerieRequest, value: string) {
    setConfirmada(false);
    setDraft(current => ({ ...current, [key]: value }));
  }

  async function save() {
    if (!sucursales.some(sucursal => sucursal.id === draft.sucursalId)) throw new Error('Selecciona una sucursal activa.');
    if (!tiposDocumento.some(tipo => tipo.value === draft.tipoDocumento) || !/^[A-Z0-9]{1,12}$/.test(codigo)) {
      throw new Error('Selecciona un documento e ingresa una serie alfanumérica de hasta 12 caracteres.');
    }
    if (activa && !confirmada) throw new Error('Confirma expresamente la sustitución de la serie activa.');
    const data = { ...draft, serie: codigo };
    return activa ? serieService.sustituir(activa.id, { ...data, sucursalId: activa.sucursalId }) : serieService.crear(data);
  }

  return <RecordFormDialog title={anterior ? 'Sustituir serie' : 'Nueva serie'} compact
    submitText={activa ? 'Confirmar cambio' : 'Registrar serie'} dirty={confirmada || JSON.stringify(draft) !== JSON.stringify(initial)}
    onClose={onClose} onSaved={onSaved} onSave={save}>
    <ModalFormSection title="Datos de emisión" columns={2} compact>
      {anterior ? <UnderlineInput label="Sucursal" value={anterior.sucursalNombre} readOnly/>
        : <UnderlineSelect label="Sucursal" required searchable value={draft.sucursalId}
          options={opcionesSucursales(sucursales, 'Seleccionar sucursal')} onChange={e => change('sucursalId', e.target.value)}/>}
      {anterior ? <UnderlineInput label="Tipo de documento" value={labelTipo(anterior.tipoDocumento)} readOnly/>
        : <UnderlineSelect label="Tipo de documento" required value={draft.tipoDocumento}
          options={[{ value: '', label: 'Seleccionar documento' }, ...tiposDocumento]} onChange={e => change('tipoDocumento', e.target.value)}/>}
      <UnderlineInput id="serie-codigo" label="Serie" required maxLength={12} value={draft.serie}
        onChange={e => change('serie', e.target.value.toUpperCase())}/>
    </ModalFormSection>
    <div className="rounded-xl bg-[#F4F6FC] p-3">
      <p className="text-xs text-slate-500">Primer documento de la nueva serie</p>
      <p className="text-lg font-semibold tabular-nums">{codigo || '—'}-000001</p>
    </div>
    {activa && <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
      <p>La serie {activa.serie} de {activa.sucursalNombre} está activa. Los documentos anteriores conservarán su numeración.</p>
      <label className="flex items-start gap-2">
        <input type="checkbox" checked={confirmada} onChange={e => setConfirmada(e.target.checked)}/>
        Confirmo desactivar {activa.serie} y utilizar la nueva serie.
      </label>
    </div>}
  </RecordFormDialog>;
}

export function SeriesView() {
  const sucursales = useResource<Sucursal[]>(sucursalesEmpresaUrl);
  const activas = useResource<Sucursal[]>(sucursalesActivasUrl);
  const branchKey = sucursales.data?.map(sucursal => sucursal.id).sort().join(',') || null;
  const series = useResource(branchKey, listarSeriesEmpresa);
  const [form, setForm] = useState<{ anterior: Serie | null } | null>(null);
  const [tipo, setTipo] = useState('');
  const [sucursalId, setSucursalId] = useState('');
  const branches = activas.data?.filter(sucursal => sucursal.estado) ?? [];
  const { filtered, ...filters } = useListFilters(deSucursal(series.data ?? [], sucursalId).filter(row => !tipo || row.tipoDocumento === tipo),
    row => [row.serie, row.tipoDocumento, labelTipo(row.tipoDocumento), row.sucursalNombre].join(' '), row => row.serie);
  const estado = useEstadoRegistro<Serie>(serieService.cambiarEstado, series.reload);

  return <PageContainer header={<>
    <PageToolbar>
      <Button disabled={!branches.length || series.loading || !!series.error || sucursales.loading || !!sucursales.error}
        onClick={() => setForm({ anterior: null })}><Plus size={16}/>Nueva serie</Button>
    </PageToolbar>
    <ListFilters {...filters} onReload={() => {
      setTipo('');
      setSucursalId('');
      sucursales.reload();
      activas.reload();
      series.reload();
    }}>
      <Select aria-label="Tipo de documento" value={tipo} options={[{ value: '', label: 'Todos los documentos' }, ...tiposDocumento]}
        onChange={e => setTipo(e.target.value)}/>
      <Select aria-label="Sucursal" value={sucursalId} searchable
        options={opcionesSucursales(sucursales.data ?? [], 'Todas las sucursales')} onChange={e => setSucursalId(e.target.value)}/>
    </ListFilters>
  </>}>
    <QueryState {...sucursales}/>
    <QueryState {...activas}/>
    {series.loading || series.error ? <QueryState {...series}/> : !sucursales.loading && !sucursales.error &&
      <DataTable rows={filtered} columns={[
        { key: 'serie', label: 'Serie', render: row => row.serie },
        { key: 'tipo', label: 'Documento', render: row => labelTipo(row.tipoDocumento) },
        { key: 'sucursal', label: 'Sucursal', render: row => row.sucursalNombre },
        { key: 'correlativo', label: 'Correlativo', align: 'number', render: row => String(row.ultimoCorrelativo).padStart(6, '0') },
        { key: 'estado', label: 'Estado', render: row => <StatusBadge active={row.estado}/> },
        { key: 'acciones', label: '', render: row => <TableActions active={row.estado} onToggle={() => estado.setTarget(row)}
          extra={row.estado && branches.some(branch => branch.id === row.sucursalId)
            ? [{ label: 'Sustituir serie', onClick: () => setForm({ anterior: row }) }] : []}/> },
      ]}/>}
    {form && <SerieForm anterior={form.anterior} series={series.data ?? []} sucursales={branches}
      onClose={() => setForm(null)} onSaved={series.reload}/>}
    <EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={() => estado.setTarget(null)} onConfirm={estado.confirm}/>
  </PageContainer>;
}
