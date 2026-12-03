import { useCallback, useEffect, useRef, useState } from 'react';
import { notificationService } from '../services/notificationService';
import type { NotificacionUsuario } from '../types/notificacion';

// Mounted only for an authenticated, authorized user; keyed by session token.
export function useNotifications() {
  const [items, setItems] = useState<NotificacionUsuario[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lifetime = useRef<AbortController | null>(null);
  const pending = useRef(false);
  const mutation = useRef(false);
  const refresh = useCallback(async () => {
    const controller = lifetime.current;
    if (!controller || controller.signal.aborted || pending.current || mutation.current) return;
    pending.current = true; setRefreshing(true);
    try {
      const result = await notificationService.listar(controller.signal);
      if (!controller.signal.aborted && !mutation.current) {
        setItems(result); setError(null);
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'No se pudieron consultar las notificaciones.');
    } finally {
      if (!controller.signal.aborted) { pending.current = false; setLoading(false); setRefreshing(false); }
    }
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    pending.current = false; mutation.current = false;
    void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 30000);
    const visible = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', visible);
    return () => { controller.abort(); window.clearInterval(timer); document.removeEventListener('visibilitychange', visible); lifetime.current = null; };
  }, [refresh]);
  const mark = async (id?: string) => {
    const controller = lifetime.current;
    if (!controller || controller.signal.aborted || mutation.current || pending.current) return;
    mutation.current = true; setBusy(true);
    try {
      if (id) await notificationService.marcarLeida(id, controller.signal);
      else await notificationService.marcarTodasLeidas(controller.signal);
      if (!controller.signal.aborted) {
        setItems(old => old.map(n => !id || n.id === id ? { ...n, leida: true } : n));
        setError(null);
      }
    } catch (e) {
      if (!controller.signal.aborted) setError(e instanceof Error ? e.message : 'No se pudo actualizar la lectura.');
    } finally {
      if (!controller.signal.aborted) { mutation.current = false; setBusy(false); }
    }
  };
  return { items, loading, busy: busy || refreshing, error, refresh, mark, unread: items.filter(n => !n.leida).length };
}
