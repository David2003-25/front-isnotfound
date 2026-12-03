import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';
import type { ToastItem } from '../../types/ui.types';

interface ToastProps {
  toast: ToastItem;
  onClose: (id: string) => void;
}

export const Toast = ({ toast, onClose }: ToastProps) => {
  const icons = {
    success: <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />,
    error: <AlertCircle className="w-5 h-5 text-rose-500 shrink-0" />,
    warning: <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />,
    info: <Info className="w-5 h-5 text-blue-500 shrink-0" />,
  };

  const borders = {
    success: 'border-l-4 border-l-emerald-500',
    error: 'border-l-4 border-l-rose-500',
    warning: 'border-l-4 border-l-amber-500',
    info: 'border-l-4 border-l-blue-500',
  };

  return (
    <div
      className={`pointer-events-auto flex items-start gap-3 w-full max-w-sm p-4 bg-white rounded-lg shadow-lg border border-slate-100 ${borders[toast.type]} transition-all transform animate-in slide-in-from-top-2 duration-200`}
      role="alert"
    >
      {icons[toast.type]}

      <div className="flex-1 min-w-0 pt-0.5">
        {toast.title && (
          <h4 className="text-xs font-semibold text-slate-900 mb-0.5 leading-snug">
            {toast.title}
          </h4>
        )}
        <p className="text-xs text-slate-600 leading-relaxed break-words">
          {toast.message}
        </p>
      </div>

      <button
        onClick={() => onClose(toast.id)}
        aria-label="Cerrar notificación"
        className="text-slate-400 hover:text-slate-600 p-1 rounded-md transition-colors cursor-pointer shrink-0"
      >
        <X className="w-4 h-4" />
      </button>
    </div>
  );
};
