import { Button } from '../ui/Button';
export function ModalFormActions({busy, onCancel, submitText}: {
  busy: boolean; onCancel: () => void; submitText: string;
}) {
  return <div className="flex shrink-0 justify-end gap-2 border-t border-slate-200 px-6 py-4">
    <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button>
    <Button type="submit" isLoading={busy}>{submitText}</Button>
  </div>;
}
