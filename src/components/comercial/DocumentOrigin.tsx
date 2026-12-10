import { Link } from 'react-router-dom';
import { useResource } from '../../hooks/useResource';
import { DetailField } from '../data/DetailField';

export function DocumentOrigin({ kind, id, allowed }: { kind: 'pedido' | 'proforma'; id: string; allowed: boolean }) {
  const resource = useResource<{ numeroCompleto: string }>(allowed ? `/api/${kind}/buscar/${encodeURIComponent(id)}` : null);
  const base = kind === 'pedido' ? '/pedidos' : '/proformas';
  const label = kind === 'pedido' ? 'Pedido de origen' : 'Proforma de origen';
  const number = resource.data?.numeroCompleto;
  return <DetailField label={label} value={allowed && number
    ? <Link to={`${base}/${encodeURIComponent(id)}`} className="text-primary underline">{number}</Link>
    : allowed && resource.loading ? 'Consultando…' : 'Número no disponible'}/>;
}
