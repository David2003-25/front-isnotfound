import { useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Alert } from '../../components/ui/Alert';
import { Button } from '../../components/ui/Button';
import { useToast } from '../../hooks/useToast';

export interface ProductoPanelActions {
  requestAction: (action: () => void) => void;
  onDirtyChange: (dirty: boolean) => void;
  onBusyChange: (busy: boolean) => void;
}

export function InlineProductoForm({ title, submitText = 'Guardar cambios', onCancel, onSave, onSaved, onBusyChange, children }: {
  title: string;
  submitText?: string;
  onCancel: () => void;
  onSave: () => Promise<unknown>;
  onSaved: () => void;
  onBusyChange: ProductoPanelActions['onBusyChange'];
  children: ReactNode;
}) {
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current) return;

    saving.current = true;
    setBusy(true);
    onBusyChange(true);
    setError('');
    try {
      await onSave();
      toast.success('Registro guardado correctamente.');
      onSaved();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'No se pudo guardar.');
    } finally {
      saving.current = false;
      setBusy(false);
      onBusyChange(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      {error && <Alert type="error" message={error} />}
      <fieldset disabled={busy} className="min-w-0 space-y-4">{children}</fieldset>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button>
        <Button type="submit" isLoading={busy}>{submitText}</Button>
      </div>
    </form>
  );
}

export function InlineEstadoRegistro({ active, busy, onCancel, onConfirm, onBusyChange }: {
  active: boolean;
  busy: boolean;
  onCancel: () => void;
  onConfirm: () => Promise<void>;
  onBusyChange: ProductoPanelActions['onBusyChange'];
}) {
  const saving = useRef(false);

  async function confirm() {
    if (saving.current) return;
    saving.current = true;
    onBusyChange(true);
    try {
      await onConfirm();
    } finally {
      saving.current = false;
      onBusyChange(false);
    }
  }

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-slate-900">{active ? 'Desactivar registro' : 'Reactivar registro'}</h3>
      <p className="text-sm text-slate-600">
        {active ? '¿Deseas desactivar este registro? El historial se conservará.' : '¿Deseas volver a activar este registro?'}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button>
        <Button type="button" variant={active ? 'danger' : 'primary'} isLoading={busy} onClick={() => void confirm()}>
          {active ? 'Desactivar' : 'Reactivar'}
        </Button>
      </div>
    </div>
  );
}
