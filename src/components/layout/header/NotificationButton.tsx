import { useEffect, useRef, useState } from 'react';
import { Bell } from 'lucide-react';
import { useNotifications } from '../../../hooks/useNotifications';
import { NotificationPanel } from './NotificationPanel';

export function NotificationButton() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const state = useNotifications();
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const keyboard = (event: KeyboardEvent) => { if (event.key === 'Escape') { setOpen(false); button.current?.focus(); } };
    document.addEventListener('pointerdown', outside); document.addEventListener('keydown', keyboard);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', keyboard); };
  }, [open]);
  return <div ref={root} className="relative">
    <button ref={button} type="button" aria-label={`Notificaciones: ${state.unread} sin leer`} aria-expanded={open} aria-controls={open?'notification-panel':undefined} onClick={() => { if (!open) void state.refresh(); setOpen(v => !v); }} className={`relative grid size-8 place-items-center rounded-full transition-colors cursor-pointer ${open?'bg-transparent text-[#32658C]':'bg-transparent text-[#65676B] hover:text-[#32658C]'}`}>
      <Bell size={18} strokeWidth={1.75}/>
      {state.unread > 0 && <span className="absolute -right-1 -top-1 min-w-[18px] rounded-full bg-[#D93643] px-1 text-center text-[11px] font-semibold leading-[18px] text-white ring-2 ring-white">{state.unread>99?'99+':state.unread}</span>}
    </button>
    {open && <NotificationPanel state={state}/>}
  </div>;
}
