export interface AccionFila {
  label: string;
  onClick: () => void;
  kind?: 'edit' | 'toggle';
}

export interface AccionesFilaProps {
  active?: boolean;
  onEdit?: () => void;
  onToggle?: () => void;
  extra?: readonly AccionFila[];
}

export function accionesFila({ active, onEdit, onToggle, extra = [] }: AccionesFilaProps): AccionFila[] {
  return [
    ...extra,
    ...(onEdit ? [{ label: 'Editar', kind: 'edit' as const, onClick: onEdit }] : []),
    ...(onToggle ? [{ label: active ? 'Desactivar' : 'Reactivar', kind: 'toggle' as const, onClick: onToggle }] : []),
  ];
}
