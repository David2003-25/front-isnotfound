import { useId, useRef } from 'react';
import { AlertTriangle, AlertCircle, Info } from 'lucide-react';
import type { ConfirmDialogProps } from '../../types/ui.types';
import { Dialog } from './Dialog';
import { Button } from './Button';

export const ConfirmDialog = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = 'Confirmar',
  cancelText = 'Cancelar',
  variant = 'primary',
  isLoading = false,
}: ConfirmDialogProps) => {
  const titleId = useId();
  const messageId = useId();
  const cancelButton = useRef<HTMLButtonElement>(null);
  const iconConfig = {
    danger: {
      icon: <AlertCircle className="w-6 h-6 text-rose-600" />,
      bg: 'bg-rose-50',
      buttonVariant: 'danger' as const,
    },
    warning: {
      icon: <AlertTriangle className="w-6 h-6 text-amber-600" />,
      bg: 'bg-amber-50',
      buttonVariant: 'primary' as const,
    },
    info: {
      icon: <Info className="w-6 h-6 text-blue-600" />,
      bg: 'bg-blue-50',
      buttonVariant: 'primary' as const,
    },
    primary: {
      icon: <Info className="w-6 h-6 text-blue-600" />,
      bg: 'bg-blue-50',
      buttonVariant: 'primary' as const,
    },
  };

  const { icon, bg, buttonVariant } = iconConfig[variant];

  return (
    <Dialog isOpen={isOpen} onClose={onClose} closeDisabled={isLoading} maxWidth="sm"
      labelledBy={titleId} describedBy={messageId} initialFocus={cancelButton}>
      <div className="flex flex-col items-center text-center">
        <div className={`w-12 h-12 rounded-full ${bg} flex items-center justify-center mb-4`}>
          {icon}
        </div>

        <h3 id={titleId} className="text-base font-semibold text-slate-900 mb-2">
          {title}
        </h3>

        <p id={messageId} className="text-xs text-slate-600 mb-6 leading-relaxed">
          {message}
        </p>

        <div className="flex items-center justify-center gap-3 w-full">
          <Button
            ref={cancelButton}
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isLoading}
            className="flex-1"
          >
            {cancelText}
          </Button>

          <Button
            type="button"
            variant={buttonVariant}
            onClick={onConfirm}
            isLoading={isLoading}
            className="flex-1"
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Dialog>
  );
};
