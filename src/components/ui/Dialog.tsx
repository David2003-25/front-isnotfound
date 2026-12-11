import { useId, useLayoutEffect, useRef, type MouseEvent } from 'react';
import { X } from 'lucide-react';
import type { DialogProps } from '../../types/ui.types';
import { openModal } from './openModal';

const widths = { sm: 'max-w-sm', md: 'max-w-md', lg: 'max-w-lg', xl: 'max-w-xl', '3xl': 'max-w-[800px]' };

function isBackdrop({ target, currentTarget, clientX, clientY }: MouseEvent<HTMLDialogElement>) {
  if (target !== currentTarget) return false;

  const { left, right, top, bottom } = currentTarget.getBoundingClientRect();
  return clientX < left || clientX >= right || clientY < top || clientY >= bottom;
}

export const Dialog = ({
  isOpen, onClose, title, description, children, className = '', maxWidth = 'md', flushBody = false, compact = false,
  closeDisabled = false, initialFocus, labelledBy, describedBy,
}: DialogProps) => {
  const dialog = useRef<HTMLDialogElement>(null);
  const backdropPressed = useRef(false);
  const titleId = useId();
  const descriptionId = useId();

  useLayoutEffect(() => {
    if (!isOpen || !dialog.current) return;
    const close = openModal(dialog.current);
    initialFocus?.current?.focus({ preventScroll: true });
    return close;
  }, [isOpen, initialFocus]);

  if (!isOpen) return null;

  function requestClose() {
    if (!closeDisabled) onClose();
  }

  const heading = title || description;
  const closeButton = <button type="button" onClick={requestClose} disabled={closeDisabled} aria-label="Cerrar ventana"
    className={`${heading ? 'shrink-0' : 'absolute right-4 top-4 z-10'} cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:cursor-not-allowed disabled:opacity-50`}>
    <X size={20}/>
  </button>;

  return <dialog ref={dialog} role="dialog" aria-modal="true"
    aria-labelledby={title ? titleId : labelledBy}
    aria-label={!title && !labelledBy ? 'Ventana de diálogo' : undefined}
    aria-describedby={description ? descriptionId : describedBy}
    onCancel={event => {
      event.preventDefault();
      event.stopPropagation();
      requestClose();
    }}
    onPointerDown={event => {
      backdropPressed.current = isBackdrop(event);
      if (backdropPressed.current) event.preventDefault();
    }}
    onClick={event => {
      if (backdropPressed.current && isBackdrop(event)) requestClose();
      backdropPressed.current = false;
    }}
    className={`fixed inset-0 m-auto box-border flex max-h-[calc(100dvh-32px)] w-[calc(100%_-_32px)] ${widths[maxWidth]} flex-col overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-inherit shadow-xl backdrop:bg-black/35 ${className}`}>
    {heading ? <header className={`flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-6 ${compact ? 'py-3' : 'py-4'}`}>
      <div className="min-w-0">
        {title && <h2 id={titleId} className={`${compact ? 'text-lg' : 'text-[22px]'} font-semibold tracking-[-0.5px] leading-tight text-slate-900`}>{title}</h2>}
        {description && <p id={descriptionId} className="mt-1 text-[13px] leading-relaxed text-slate-500">{description}</p>}
      </div>
      {closeButton}
    </header> : closeButton}
    <div className={flushBody ? 'flex min-h-0 flex-1 flex-col' : 'min-h-0 overflow-y-auto p-6'}>{children}</div>
  </dialog>;
};
