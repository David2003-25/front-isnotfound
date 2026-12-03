import { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import type { DialogProps } from '../../types/ui.types';

export const Dialog = ({isOpen, onClose, title, description, children, maxWidth = 'md', flushBody = false}: DialogProps) => {
  const titleId = useId();
  const descriptionId = useId();
  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    const handleKeyDown = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);
  if (!isOpen) return null;
  const widths = {sm:'max-w-sm', md:'max-w-md', lg:'max-w-lg', xl:'max-w-xl'};
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
    <div className="absolute inset-0 bg-black/35" onClick={onClose} aria-hidden="true"/>
    <div role="dialog" aria-modal="true" aria-labelledby={title ? titleId : undefined} aria-label={!title ? 'Ventana de diálogo' : undefined} aria-describedby={description ? descriptionId : undefined}
      className={`relative z-10 flex max-h-[calc(100dvh-32px)] w-full ${widths[maxWidth]} flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl`}>
      {(title || description) ? <header className="flex shrink-0 items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div className="min-w-0">
          {title && <h2 id={titleId} className="text-[22px] font-semibold tracking-[-0.5px] leading-tight text-slate-900">{title}</h2>}
          {description && <p id={descriptionId} className="mt-1 text-[13px] leading-relaxed text-slate-500">{description}</p>}
        </div>
        <button type="button" onClick={onClose} aria-label="Cerrar ventana" className="shrink-0 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={20}/></button>
      </header> : <button type="button" onClick={onClose} aria-label="Cerrar ventana" className="absolute right-4 top-4 z-10 cursor-pointer rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={20}/></button>}
      <div className={flushBody ? 'flex min-h-0 flex-1 flex-col' : 'min-h-0 overflow-y-auto p-6'}>{children}</div>
    </div>
  </div>;
};
