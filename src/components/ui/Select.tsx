import { ArrowDownUp, ListFilter, Package, Warehouse, UserRound, Layers } from 'lucide-react';
import { useFilterStyle } from '../layout/FilterBar';
import { SingleSelect, type SingleSelectProps } from './SingleSelect';

export function Select(props: SingleSelectProps) {
  const compact = useFilterStyle();
  const hint = (props['aria-label'] ?? props.label ?? props.options[0]?.label ?? '').toLowerCase();
  const icon = /orden|reciente|antiguo/.test(hint) ? ArrowDownUp
    : /producto/.test(hint) ? Package
    : /almac/.test(hint) ? Warehouse
    : /usuario/.test(hint) ? UserRound
    : /módulo|categoria|categoría/.test(hint) ? Layers
    : ListFilter;

  return <SingleSelect {...props} variant={compact ? 'filter' : 'bordered'} icon={compact ? icon : undefined}/>;
}
