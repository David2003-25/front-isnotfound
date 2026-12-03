import { useState } from 'react';
import { Bell, Ellipsis, CheckCheck, RefreshCw } from 'lucide-react';
import { NotificationItem } from './NotificationItem';
import type { useNotifications } from '../../../hooks/useNotifications';

export function NotificationPanel({ state }: { state: ReturnType<typeof useNotifications> }) {
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [menu, setMenu] = useState(false);
  const { items, loading, busy, error, unread, mark, refresh } = state;
  const sorted = [...items].sort((a,b) => b.fechaNotificacion.localeCompare(a.fechaNotificacion));
  const groups = [{ title: 'Nuevas', rows: sorted.filter(n => !n.leida) }, { title: 'Anteriores', rows: filter === 'all' ? sorted.filter(n => n.leida) : [] }];
  return <section id="notification-panel" aria-label="Notificaciones" className="absolute right-0 top-full mt-2 w-[370px] max-w-[calc(100vw-24px)] rounded-xl bg-white p-3 shadow-[0_8px_28px_rgba(0,0,0,0.16)] ring-1 ring-black/5 z-50">
    <div className="flex items-center justify-between px-1">
      <h2 className="text-xl font-bold text-[#202124]">Notificaciones</h2>
      <div className="relative">
        <button type="button" aria-label="Opciones de notificaciones" aria-expanded={menu} onClick={() => setMenu(v => !v)} className="grid size-8 place-items-center rounded-full bg-[#F0F2F5] text-[#65676B] hover:bg-[#E4E6EB]"><Ellipsis size={20}/></button>
        {menu && <div className="absolute right-0 top-full mt-1 w-60 rounded-lg bg-white p-1 shadow-lg ring-1 ring-black/10 z-10">
          <button type="button" disabled={!unread || busy} onClick={() => { setMenu(false); void mark(); }} className="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm hover:bg-slate-100 disabled:opacity-40"><CheckCheck size={17}/> Marcar todas como leídas</button>
          <button type="button" onClick={() => { setMenu(false); void refresh(); }} className="flex w-full items-center gap-2 rounded-md p-2 text-left text-sm hover:bg-slate-100"><RefreshCw size={16}/> Actualizar</button>
        </div>}
      </div>
    </div>
    <div className="flex gap-1 py-3" aria-label="Filtro de lectura">
      {(['all','unread'] as const).map(f => <button type="button" key={f} aria-pressed={filter===f} onClick={() => setFilter(f)} className={`rounded-full px-4 py-2 text-sm font-medium ${filter===f?'bg-[#E7F0FC] text-[#32658C]':'text-[#30343A] hover:bg-[#F0F2F5]'}`}>{f==='all'?'Todas':'Sin leer'}</button>)}
    </div>
    {error && <div role="alert" className="rounded-lg bg-slate-100 p-2 text-xs text-slate-700">{error} <button type="button" onClick={() => void refresh()} className="font-medium text-[#32658C] underline">Reintentar</button></div>}
    <div className="max-h-[min(60vh,480px)] overflow-y-auto overscroll-contain space-y-1">
      {loading && <p className="p-5 text-center text-sm text-slate-500">Cargando notificaciones…</p>}
      {!loading && groups.every(g => !g.rows.length) && !error && <div className="flex flex-col items-center gap-2 py-10 text-center"><Bell size={28} className="text-slate-400"/><p className="text-sm font-semibold">Estás al día</p><p className="text-xs text-slate-500">{filter==='unread'?'No tienes notificaciones sin leer.':'No tienes notificaciones.'}</p></div>}
      {groups.map(g => g.rows.length > 0 && <div key={g.title} className="space-y-1"><h3 className="px-1 py-2 text-sm font-semibold text-[#202124]">{g.title}</h3>{g.rows.map(n => <NotificationItem key={n.id} item={n} busy={busy} onRead={() => void mark(n.id)}/>)}</div>)}
    </div>
  </section>;
}
