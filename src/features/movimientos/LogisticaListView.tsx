import { useState } from 'react';
import { Download, Plus, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { cantidadDocumento, fechaHoraDocumento } from '../../components/comercial/formatoDocumento';
import { CellLines, DataTable, DateCell, type Column } from '../../components/data/DataTable';
import { DetailField } from '../../components/data/DetailField';
import { estadosDelDominio, etiquetaMotivoGre, etiquetaTransporte, presentacionEstado } from '../../components/data/estados';
import { StatusBadge } from '../../components/data/StatusBadge';
import { TableActions } from '../../components/data/TableActions';
import { DatePicker } from '../../components/forms/DatePicker';
import { AdvancedFilters, optionsFrom } from '../../components/layout/AdvancedFilters';
import { DateRangeFilter } from '../../components/layout/DateRangeFilter';
import { FilterBar } from '../../components/layout/FilterBar';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageToolbar } from '../../components/layout/PageToolbar';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import { IconButton } from '../../components/ui/IconButton';
import { Input } from '../../components/ui/Input';
import { QueryState } from '../../components/ui/QueryState';
import { SearchInput } from '../../components/ui/SearchInput';
import { Select } from '../../components/ui/Select';
import { useResource } from '../../hooks/useResource';
import type { OpcionAlmacen } from '../../types/compras';
import type { Devolucion, Gre, Traslado } from '../../types/logistica';
import { useDocumentPdf } from '../ventas/useDocumentPdf';
import { EvaluacionForm } from './LogisticaForms';
import { movementCreationPaths } from './rutasMovimientos';

type RecordType = Gre | Traslado | Devolucion;
type Kind = keyof typeof movementCreationPaths;
const config = {
  gre: { create: 'Nueva GRE', detail: 'Ver guía', title: 'Guías de remisión' },
  traslado: { create: 'Nuevo traslado', detail: 'Ver traslado', title: 'Traslados' },
  devolucion: { create: 'Nueva devolución', detail: 'Ver devolución', title: 'Devoluciones' },
};
const initial = { q: '', filter: '', from: '', to: '', order: 'desc', loc: '', extra: '', product: '', start: '', end: '' };

const fecha = (row: RecordType) => 'fechaEmision' in row ? row.fechaEmision : row.fechaRegistro;
const motivoOEstado = (row: RecordType) => 'estadoEvaluacion' in row ? row.estadoEvaluacion : 'motivoTraslado' in row ? row.motivoTraslado : '';
const ubicacion = (row: RecordType) => 'almacenOrigenCodigo' in row ? row.almacenOrigenCodigo : 'almacenCodigo' in row ? row.almacenCodigo : row.almacenOrigenId;
const adicional = (row: RecordType) => 'almacenDestinoCodigo' in row ? row.almacenDestinoCodigo : 'modalidadTransporte' in row ? row.modalidadTransporte : row.motivo;

function fields(row: RecordType): [string, string | null][] {
  if ('motivoTraslado' in row) return [
    ['Motivo', etiquetaMotivoGre(row.motivoTraslado)], ['Fecha', fechaHoraDocumento(row.fechaEmision)],
    ['Destinatario', row.destinatarioRazonSocial], ['RUC', row.destinatarioRuc],
    ['Partida', row.direccionPartida], ['Llegada', row.direccionLlegada],
    ['Transporte', etiquetaTransporte(row.modalidadTransporte)], ['Observaciones', row.observaciones],
  ];
  if ('estadoEvaluacion' in row) return [
    ['Almacén', row.almacenCodigo], ['Fecha', fechaHoraDocumento(row.fechaRegistro)],
    ['Motivo', row.motivo], ['Estado', presentacionEstado('devolucion', row.estadoEvaluacion).label],
    ['Observaciones', row.observaciones],
  ];
  return [
    ['Origen', row.almacenOrigenCodigo], ['Destino', row.almacenDestinoCodigo],
    ['Fecha', fechaHoraDocumento(row.fechaRegistro)], ['GRE', row.guiaRemision?.numeroCompleto ?? null],
    ['Observaciones', row.observaciones],
  ];
}

function LogisticaDetalle({ selected, kind, onClose, onSaved }: {
  selected: RecordType; kind: Kind; onClose: () => void; onSaved: () => void;
}) {
  const detail = useResource<RecordType>(`/api/${kind}/buscar/${encodeURIComponent(selected.id)}`);
  const [evaluate, setEvaluate] = useState(false);
  const { activeId, download } = useDocumentPdf();
  const data = detail.data;
  const guia = data && ('motivoTraslado' in data ? data : 'guiaRemision' in data ? data.guiaRemision : null);
  const devolucion = data && 'estadoEvaluacion' in data ? data : null;

  return <>
    <Dialog isOpen onClose={onClose} title={selected.numeroCompleto} maxWidth="xl">
      <QueryState {...detail}/>
      {data && <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {fields(data).map(([label, value]) => <DetailField key={label} label={label} value={value}/>)}
        </div>
        <DataTable label="Productos" rows={data.detalles} columns={[
          { key: 'producto', label: 'Producto', render: row => <CellLines main={row.nombreProducto} secondary={row.codigoProducto}/> },
          { key: 'cantidad', label: 'Cantidad', align: 'number', render: row => cantidadDocumento(row.cantidad ?? row.cantidadRecibida) },
          { key: 'apta', label: 'Apta', align: 'number', render: row => cantidadDocumento(row.cantidadApta) },
          { key: 'baja', label: 'Baja', align: 'number', render: row => cantidadDocumento(row.cantidadBaja) },
        ]}/>
        {guia && <div className="flex justify-end"><Button type="button" variant="outline" size="sm"
          isLoading={activeId === guia.id} onClick={() => void download(guia, 'gre')}>
          <Download size={15} aria-hidden="true"/>Descargar GRE
        </Button></div>}
        {devolucion && devolucion.estadoEvaluacion !== 'EVALUADA' && <div className="flex justify-end">
          <Button type="button" size="sm" onClick={() => setEvaluate(true)}>Evaluar devolución</Button>
        </div>}
      </div>}
    </Dialog>
    {evaluate && devolucion && <EvaluacionForm record={devolucion} onClose={() => setEvaluate(false)} onSaved={() => {
      detail.reload();
      onSaved();
    }}/>}
  </>;
}

export function LogisticaListView({ kind }: { kind: Kind }) {
  const navigate = useNavigate();
  const resource = useResource<RecordType[]>(`/api/${kind}/listarTodo`);
  const almacenes = useResource<OpcionAlmacen[]>(kind === 'gre' ? '/api/almacen/listarTodo' : null);
  const [filters, setFilters] = useState(initial);
  const [selected, setSelected] = useState<RecordType | null>(null);
  const { q, filter, from, to, order, loc, extra, product, start, end } = filters;
  const set = (key: keyof typeof initial, value: string) => setFilters(current => ({ ...current, [key]: value }));
  const cfg = config[kind];
  const rows = (resource.data ?? []).filter(row =>
    [row.numeroCompleto, fecha(row), motivoOEstado(row), adicional(row), ...fields(row).map(field => field[1])].join(' ').toLowerCase().includes(q.toLowerCase())
    && (!filter || motivoOEstado(row) === filter) && (!loc || ubicacion(row) === loc) && (!extra || adicional(row) === extra)
    && (!product || row.detalles?.some(item => `${item.codigoProducto} ${item.nombreProducto}`.toLowerCase().includes(product.trim().toLowerCase())))
    && (!start || 'fechaInicioTraslado' in row && row.fechaInicioTraslado >= start)
    && (!end || 'fechaInicioTraslado' in row && row.fechaInicioTraslado <= end)
    && (!from || fecha(row).slice(0, 10) >= from) && (!to || fecha(row).slice(0, 10) <= to)
  ).sort((a, b) => fecha(a).localeCompare(fecha(b)) * (order === 'asc' ? 1 : -1));

  const columns: Column<RecordType>[] = [
    { key: 'numero', label: 'Número', render: row => <CellLines main={row.numeroCompleto} nowrap/> },
    { key: 'fecha', label: 'Fecha', render: row => <DateCell value={fecha(row)}/> },
    ...(kind === 'gre' ? [
      { key: 'destino', label: 'Destinatario', render: (row: RecordType) => <CellLines main={'destinatarioRazonSocial' in row ? row.destinatarioRazonSocial : '—'}/> },
      { key: 'motivo', label: 'Motivo', render: (row: RecordType) => etiquetaMotivoGre(motivoOEstado(row)) },
    ] : kind === 'traslado' ? [
      { key: 'origen', label: 'Origen', render: ubicacion },
      { key: 'destino', label: 'Destino', render: adicional },
    ] : [
      { key: 'almacen', label: 'Almacén', render: ubicacion },
      { key: 'estado', label: 'Estado', render: (row: RecordType) => <StatusBadge domain="devolucion" code={motivoOEstado(row)}/> },
    ]),
    { key: 'acciones', label: 'Acción', align: 'actions', render: row => <TableActions extra={[
      { label: cfg.detail, onClick: () => setSelected(row) },
    ]}/> },
  ];
  const estados = kind === 'devolucion'
    ? estadosDelDominio('devolucion').map(value => ({ value, label: presentacionEstado('devolucion', value).label }))
    : ['VENTA', 'TRASLADO_INTERNO'].map(value => ({ value, label: etiquetaMotivoGre(value) }));
  const opcionesAdicionales = kind === 'gre'
    ? [{ value: '', label: 'Todos' }, ...['PUBLICO', 'PRIVADO'].map(value => ({ value, label: etiquetaTransporte(value) }))]
    : optionsFrom((resource.data ?? []).map(adicional), 'Todos');

  return <PageContainer header={<>
    <PageToolbar><Button onClick={() => void navigate(movementCreationPaths[kind], { state: { returnToPrevious: true } })}>
      <Plus size={16}/>{cfg.create}
    </Button></PageToolbar>
    <FilterBar>
      <SearchInput value={q} onChange={value => set('q', value)}/>
      <Select aria-label="Ordenar" value={order} onChange={e => set('order', e.target.value)}
        options={[{ value: 'desc', label: 'Más recientes' }, { value: 'asc', label: 'Más antiguos' }]}/>
      {kind !== 'traslado' && <Select aria-label={kind === 'devolucion' ? 'Estado de evaluación' : 'Motivo de traslado'} value={filter}
        options={[{ value: '', label: 'Todos' }, ...estados]} onChange={e => set('filter', e.target.value)}/>}
      <DateRangeFilter desde={from} hasta={to} onDesde={value => set('from', value)} onHasta={value => set('to', value)}/>
      <AdvancedFilters count={[loc, extra, product, start, end].filter(Boolean).length}>
        <Select label={kind === 'devolucion' ? 'Almacén receptor' : 'Almacén de origen'} value={loc} onChange={e => set('loc', e.target.value)}
          options={kind === 'gre' ? [{ value: '', label: 'Todos' }, ...(almacenes.data ?? []).map(row => ({ value: row.id, label: row.codigo }))]
            : optionsFrom((resource.data ?? []).map(ubicacion), 'Todos')}/>
        <Select label={kind === 'traslado' ? 'Destino' : kind === 'gre' ? 'Transporte' : 'Motivo'} value={extra}
          onChange={e => set('extra', e.target.value)} options={opcionesAdicionales}/>
        <Input label="Producto o código" value={product} onChange={e => set('product', e.target.value)}/>
        {kind === 'gre' && <>
          <DatePicker label="Inicio de traslado desde" value={start} max={end || undefined} onValueChange={value => set('start', value)}/>
          <DatePicker label="Inicio de traslado hasta" value={end} min={start || undefined} onValueChange={value => set('end', value)}/>
        </>}
      </AdvancedFilters>
      <IconButton label="Actualizar listado" onClick={() => { setFilters(initial); almacenes.reload(); resource.reload(); }}><RefreshCw size={16}/></IconButton>
    </FilterBar>
  </>}>
    <QueryState {...almacenes}/><QueryState {...resource}/>
    {resource.data && <DataTable label={cfg.title} rows={rows} columns={columns}/>}
    {selected && <LogisticaDetalle selected={selected} kind={kind} onClose={() => setSelected(null)} onSaved={resource.reload}/>}
  </PageContainer>;
}
