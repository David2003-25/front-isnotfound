import { httpClient } from './httpClient';
import type { NotificacionUsuario } from '../types/notificacion';
const base = '/api/notificaciones';
export const notificationService = {
  listar: (signal?: AbortSignal) => httpClient<NotificacionUsuario[]>(`${base}/misNotificaciones`, { signal }),
  marcarLeida: (id: string, signal?: AbortSignal) => httpClient<void>(`${base}/marcarLeida/${encodeURIComponent(id)}`, { method: 'PATCH', signal }),
  marcarTodasLeidas: (signal?: AbortSignal) => httpClient<void>(`${base}/marcarTodasLeidas`, { method: 'PATCH', signal }),
};
