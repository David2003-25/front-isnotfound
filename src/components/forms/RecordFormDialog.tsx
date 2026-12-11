import { useEffect, useRef, useState, type ReactNode, type FormEvent } from 'react';
import { Dialog } from '../ui/Dialog';
import { Alert } from '../ui/Alert';
import { DiscardChangesDialog } from './DiscardChangesDialog';
import { ModalFormActions } from './ModalFormActions';
import { useToast } from '../../hooks/useToast';
import { useFormNavigationGuard } from '../../hooks/useFormNavigationGuard';
import type { DialogProps } from '../../types/ui.types';

export function RecordFormDialog<T>({title, description, submitText, onClose, onSave, onSaved, children, compact = false, maxWidth = 'xl', dirty,
  guardNavigation = false, showRequiredLegend, canSubmit = true, dialogClassName}: {
  title: string; description?: string; submitText?: string; onClose: () => void;
  onSave: () => Promise<T>; onSaved: (result: T) => void; children: ReactNode;
  compact?: boolean; maxWidth?: DialogProps['maxWidth']; dirty: boolean;
  guardNavigation?: boolean; showRequiredLegend?: boolean; canSubmit?: boolean; dialogClassName?: string;
}) {
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [error, setError] = useState('');
  const toast = useToast();
  const errorRegion = useRef<HTMLDivElement>(null);
  const navigation = useFormNavigationGuard(dirty, saving, guardNavigation);

  useEffect(() => {
    if (error) errorRegion.current?.focus();
  }, [error]);

  useEffect(() => {
    if (busy && navigation.blocked) navigation.keepEditing();
  }, [busy, navigation]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving.current || confirmDiscard || navigation.blocked || !canSubmit) return;

    saving.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await onSave();
      toast.success('Registro guardado correctamente.');
      onSaved(result);
      close();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo guardar.');
    } finally {
      saving.current = false;
      setBusy(false);
    }
  }

  function requestClose() {
    if (saving.current || confirmDiscard) return;
    if (dirty) setConfirmDiscard(true);
    else close();
  }

  function close() {
    if (guardNavigation) navigation.allowNavigation(onClose);
    else onClose();
  }

  function discard() {
    setConfirmDiscard(false);
    close();
  }

  return <>
    <Dialog isOpen title={title} description={description} maxWidth={maxWidth} compact={compact} flushBody className={dialogClassName}
      onClose={requestClose} closeDisabled={busy}>
      <form onSubmit={submit} onChange={() => { if (error) setError(''); }} className="flex min-h-0 flex-1 flex-col">
        <div className={`min-h-0 overflow-y-auto px-6 ${compact ? 'space-y-3 py-3' : 'space-y-4 py-5'}`}>
          {error && <div ref={errorRegion} tabIndex={-1}><Alert type="error" message={error}/></div>}
          <fieldset disabled={busy} className={`min-w-0 ${compact ? 'space-y-3' : 'space-y-4'}`}>{children}</fieldset>
        </div>
        <ModalFormActions busy={busy} onCancel={requestClose} compact={compact} showRequiredLegend={showRequiredLegend}
          canSubmit={canSubmit} submitText={submitText ?? 'Guardar cambios'}/>
      </form>
    </Dialog>
    <DiscardChangesDialog isOpen={confirmDiscard} onClose={() => setConfirmDiscard(false)} onDiscard={discard}/>
    <DiscardChangesDialog isOpen={navigation.blocked && !busy && !confirmDiscard}
      onClose={navigation.keepEditing} onDiscard={navigation.discardAndLeave}/>
  </>;
}
