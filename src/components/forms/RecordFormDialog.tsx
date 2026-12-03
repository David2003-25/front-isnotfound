import { useState, type ReactNode, type FormEvent } from 'react';
import { Dialog } from '../ui/Dialog';
import { Alert } from '../ui/Alert';
import { ModalFormActions } from './ModalFormActions';
import { useToast } from '../../hooks/useToast';

export function RecordFormDialog({title, description, submitText, onClose, onSave, onSaved, children}: {
  title: string; description?: string; submitText?: string; onClose: () => void;
  onSave: () => Promise<unknown>; onSaved: () => void; children: ReactNode;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  async function submit(e: FormEvent) {
    e.preventDefault(); if (busy) return; setBusy(true); setError('');
    try { await onSave(); toast.success('Registro guardado correctamente.'); onSaved(); onClose(); }
    catch (e) { setError(e instanceof Error ? e.message : 'No se pudo guardar.'); }
    finally { setBusy(false); }
  }
  return <Dialog isOpen title={title} description={description} maxWidth="xl" flushBody onClose={() => { if (!busy) onClose(); }}>
    <form onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 overflow-y-auto px-6 py-5 space-y-4">
        {error && <Alert type="error" message={error}/>}
        <fieldset disabled={busy} className="min-w-0 space-y-4">{children}</fieldset>
      </div>
      <ModalFormActions busy={busy} onCancel={onClose} submitText={submitText ?? 'Guardar cambios'}/>
    </form>
  </Dialog>;
}
