import { Button } from '../ui/Button';
export function ModalFormActions({busy, onCancel, submitText, compact = false, showRequiredLegend = compact, canSubmit = true}: {
  busy: boolean; onCancel: () => void; submitText: string; compact?: boolean; showRequiredLegend?: boolean; canSubmit?: boolean;
}) {
  const size = compact ? 'sm' : 'md';
  return <div className={`flex shrink-0 justify-end gap-2 border-t border-slate-200 px-6 ${compact ? 'flex-wrap items-center py-3' : 'py-4'}`}>
    {showRequiredLegend && <span className="mr-auto text-xs text-slate-500">* Campos obligatorios</span>}
    <Button size={size} type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button>
    <Button size={size} type="submit" disabled={!canSubmit} isLoading={busy}>{submitText}</Button>
  </div>;
}
