import { useState } from 'react';
import { Eye, RefreshCw } from 'lucide-react';
import { FilterBar } from '../../components/layout/FilterBar';
import { AdvancedFilters, optionsFrom } from '../../components/layout/AdvancedFilters';
import { PageContainer } from '../../components/layout/PageContainer';
import { DateRangeFilter } from '../../components/layout/DateRangeFilter';
import { Select } from '../../components/ui/Select';
import { IconButton } from '../../components/ui/IconButton';
import { Button } from '../../components/ui/Button';
import { QueryState } from '../../components/ui/QueryState';
import { Dialog } from '../../components/ui/Dialog';
import { RecordCards } from '../../components/data/RecordCards';
import { DetailField } from '../../components/data/DetailField';
import { Pagination } from '../../components/data/Pagination';
import { FormSection } from '../../components/forms/FormSection';
import { useResource } from '../../hooks/useResource';
import type { AuditoriaEvento, Page, Usuario, Modulo } from '../../types/seguridad';

const initial = { usuarioId: '', modulo: '', accion: '', entidad: '', entidadId: '', desde: '', hasta: '' };
const dateLabel = (value: string) => value.replace('T', ' ').split('.')[0];

function FiltrosAdicionales({ draft, setDraft }: {
  draft: typeof initial;
  setDraft: React.Dispatch<React.SetStateAction<typeof initial>>;
}) {
  const [page, setPage] = useState<number | null>(null);
  const [previousEvents, setPreviousEvents] = useState<AuditoriaEvento[]>([]);
  const options = useResource<Page<AuditoriaEvento>>(page === null ? null : `/api/auditoria/listar?page=${page}&size=100`);
  const currentPage = options.data?.number === page ? options.data : null;
  const events = [...previousEvents, ...(currentPage?.content ?? [])];
  const entityEvents = draft.entidad ? events.filter(event => event.entidad === draft.entidad) : events;

  return (
    <AdvancedFilters
      count={[draft.accion, draft.entidad, draft.entidadId].filter(Boolean).length}
      onOpen={() => setPage(current => current ?? 0)}
    >
      <Select label="Acción" value={draft.accion}
        onChange={event => {
          const accion = event.target.value;
          setDraft(current => ({ ...current, accion }));
        }}
        options={optionsFrom(events.map(event => event.accion), 'Todas las acciones')}
      />
      <Select label="Entidad" value={draft.entidad}
        onChange={event => {
          const entidad = event.target.value;
          setDraft(current => ({ ...current, entidad, entidadId: '' }));
        }}
        options={optionsFrom(events.map(event => event.entidad), 'Todas las entidades')}
      />
      <Select label="ID de entidad" value={draft.entidadId}
        onChange={event => {
          const entidadId = event.target.value;
          setDraft(current => ({ ...current, entidadId }));
        }}
        options={optionsFrom(entityEvents.map(event => event.entidadId), 'Todos los ID')}
      />
      {options.loading && <p role="status" className="text-xs text-slate-500">Cargando opciones…</p>}
      {options.error && (
        <div className="space-y-2">
          <p role="alert" className="text-xs text-rose-700">{options.error}</p>
          <Button type="button" variant="outline" size="sm" onClick={options.reload}>Reintentar</Button>
        </div>
      )}
      {currentPage && currentPage.number + 1 < currentPage.totalPages && (
        <Button type="button" variant="outline" size="sm" onClick={() => {
          setPreviousEvents(events);
          setPage(currentPage.number + 1);
        }}>
          Cargar más opciones
        </Button>
      )}
    </AdvancedFilters>
  );
}

export function AuditoriaView() {
  const [draft, setDraft] = useState(initial);
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(0);
  const [detail, setDetail] = useState<AuditoriaEvento | null>(null);
  const users = useResource<Usuario[]>('/api/usuario/listarTodo');
  const modules = useResource<Modulo[]>('/api/rol/modulos');
  const params = new URLSearchParams({ page: String(page), size: '20' });

  for (const [key, value] of Object.entries(filters)) {
    if (value) params.set(key, key === 'desde' ? `${value}T00:00:00` : key === 'hasta' ? `${value}T23:59:59.999999` : value);
  }

  const records = useResource<Page<AuditoriaEvento>>(`/api/auditoria/listar?${params}`);
  const set = (key: keyof typeof initial, value: string) => setDraft(current => ({ ...current, [key]: value }));

  return (
    <PageContainer header={(
      <form onSubmit={event => {
        event.preventDefault();
        setPage(0);
        setFilters(draft);
        records.reload();
      }}>
        <FilterBar align="right">
          <Select aria-label="Usuario" value={draft.usuarioId} onChange={event => set('usuarioId', event.target.value)}
            options={[{ value: '', label: 'Todos los usuarios' }, ...(users.data ?? []).map(user => ({ value: user.id, label: `${user.nombre} ${user.apellido}` }))]}
          />
          <Select aria-label="Módulo" value={draft.modulo} onChange={event => set('modulo', event.target.value)}
            options={[{ value: '', label: 'Todos los módulos' }, ...(modules.data ?? []).map(module => ({ value: module.codigo, label: module.codigo }))]}
          />
          <DateRangeFilter desde={draft.desde} hasta={draft.hasta} onDesde={value => set('desde', value)} onHasta={value => set('hasta', value)} />
          <FiltrosAdicionales draft={draft} setDraft={setDraft} />
          <Button type="submit">Aplicar</Button>
          <Button type="button" variant="outline" onClick={() => {
            setDraft(initial);
            setFilters(initial);
            setPage(0);
          }}>Limpiar</Button>
          <IconButton type="button" label="Actualizar listado" onClick={records.reload}><RefreshCw size={16} /></IconButton>
        </FilterBar>
      </form>
    )}>
      <QueryState {...users} />
      <QueryState {...modules} />
      <QueryState {...records} />
      {!records.loading && !records.error && records.data && (
        <>
          <RecordCards primary="accion" variant="audit" rows={records.data.content} columns={[
            { key: 'fecha', label: 'Fecha y hora', render: row => dateLabel(row.fecha) },
            { key: 'usuario', label: 'Usuario', render: row => row.usuarioNombre },
            { key: 'modulo', label: 'Módulo', render: row => row.modulo },
            { key: 'accion', label: 'Acción', render: row => row.accion },
            { key: 'entidad', label: 'Entidad', render: row => row.entidad },
            { key: 'detalle', label: '', render: row => <IconButton label="Ver detalle" onClick={() => setDetail(row)}><Eye size={16} /></IconButton> },
          ]} />
          <Pagination page={records.data.number} totalPages={records.data.totalPages} totalElements={records.data.totalElements} onChange={setPage} />
        </>
      )}
      {detail && (
        <Dialog isOpen title="Detalle de auditoría" maxWidth="xl" onClose={() => setDetail(null)}>
          <FormSection title="Evento">
            <DetailField label="Usuario" value={detail.usuarioNombre} />
            <DetailField label="Fecha y hora" value={dateLabel(detail.fecha)} />
            <DetailField label="Módulo" value={detail.modulo} />
            <DetailField label="Acción" value={detail.accion} />
            <DetailField label="Entidad" value={detail.entidad} />
            <DetailField label="ID de entidad" value={detail.entidadId} />
          </FormSection>
          <div className="mt-3"><DetailField label="Descripción" value={detail.descripcion} /></div>
        </Dialog>
      )}
    </PageContainer>
  );
}
