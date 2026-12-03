import { ImagePlaceholder } from '../../ui/ImagePlaceholder';
import type { NotificacionUsuario } from '../../../types/notificacion';

function relativeDate(value: string) {
  // LocalDateTime emitted by the backend in America/Lima (UTC-05).
  const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : `${value}-05:00`);
  if (!Number.isFinite(date.getTime())) return value;
  const minutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60000));
  const format = new Intl.RelativeTimeFormat('es-PE', { numeric: 'auto' });
  if (minutes < 1) return 'Ahora mismo';
  if (minutes < 60) return format.format(-minutes, 'minute');
  if (minutes < 1440) return format.format(-Math.floor(minutes / 60), 'hour');
  if (minutes < 10080) return format.format(-Math.floor(minutes / 1440), 'day');
  return new Intl.DateTimeFormat('es-PE', { dateStyle: 'medium', timeZone: 'America/Lima' }).format(date);
}
export function NotificationItem({ item, onRead, busy }: { item: NotificacionUsuario; onRead: () => void; busy: boolean }) {
  return <button type="button" disabled={busy} onClick={() => { if (!item.leida) onRead(); }} className={`flex w-full items-center gap-3 rounded-xl p-2 text-left transition-colors hover:bg-[#F0F2F5] focus-visible:outline-2 focus-visible:outline-[#32658C] ${item.leida ? 'bg-white' : 'bg-[#F6F8FB]'}`}>
    <ImagePlaceholder alt="Notificación" />
    <span className="min-w-0 flex-1 space-y-1">
      <span className="block text-sm font-semibold text-[#202124] break-words">{item.titulo}</span>
      <span className="block text-sm leading-snug text-[#444950] break-words">{item.descripcion}</span>
      <span className={`block text-xs ${item.leida ? 'text-[#65676B]' : 'font-medium text-[#32658C]'}`} title={item.fechaNotificacion}>{relativeDate(item.fechaNotificacion)}</span>
    </span>
    {!item.leida && <span aria-label="Sin leer" className="size-2.5 shrink-0 rounded-full bg-[#32658C]" />}
  </button>;
}
