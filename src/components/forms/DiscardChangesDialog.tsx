import { ConfirmDialog } from '../ui/ConfirmDialog';

export function DiscardChangesDialog({ isOpen, onClose, onDiscard }: {
  isOpen: boolean;
  onClose: () => void;
  onDiscard: () => void;
}) {
  return <ConfirmDialog isOpen={isOpen} onClose={onClose} onConfirm={onDiscard} variant="danger"
    title="¿Descartar los cambios?"
    message="Los cambios que realizaste todavía no se han guardado. Si cierras esta ventana, se perderán."
    cancelText="Seguir editando"
    confirmText="Descartar cambios"/>;
}
