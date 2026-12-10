import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { EllipsisVertical, Pencil, Power } from 'lucide-react';
import { useAnchoredPopover } from '../../hooks/useAnchoredPopover';
import { Button } from '../ui/Button';
import { accionesFila, type AccionFila, type AccionesFilaProps } from './accionesFila';

export function TableActions(props: AccionesFilaProps) {
  const actions = accionesFila(props);
  if (!actions.length) return null;
  if (actions.length === 1) {
    const { label, onClick } = actions[0];
    return <div className="flex justify-end">
      <Button type="button" size="sm" variant="outlinePrimary" onClick={onClick}>{label}</Button>
    </div>;
  }
  return <ActionMenu actions={actions}/>;
}

function ActionMenu({ actions }: { actions: AccionFila[] }) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const startAt = useRef(0);
  const [open, setOpen] = useState(false);
  useAnchoredPopover(open, setOpen, root, trigger, menu, 184, 264, false, 'end');

  useLayoutEffect(() => {
    if (open) menu.current?.querySelectorAll('button')[startAt.current]?.focus();
  }, [open]);

  function close() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function move(event: KeyboardEvent<HTMLDivElement>) {
    const items = Array.from(event.currentTarget.querySelectorAll('button'));
    const index = items.findIndex(item => item === event.currentTarget.ownerDocument.activeElement);
    const target = event.key === 'Home' ? 0 : event.key === 'End' ? items.length - 1
      : event.key === 'ArrowDown' ? (index + 1) % items.length
        : event.key === 'ArrowUp' ? (index - 1 + items.length) % items.length : -1;
    if (target < 0) return;
    event.preventDefault();
    items[target]?.focus();
  }

  return <div ref={root} className="flex justify-end" onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    close();
  }}>
    <Button type="button" ref={trigger} size="sm" variant="ghost" className="size-8 !p-0"
      aria-label="Acciones" aria-haspopup="menu" aria-controls={id} aria-expanded={open}
      onClick={() => { startAt.current = 0; setOpen(current => !current); }}
      onKeyDown={event => {
        if (open || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp')) return;
        event.preventDefault();
        startAt.current = event.key === 'ArrowUp' ? actions.length - 1 : 0;
        setOpen(true);
      }}><EllipsisVertical size={17} aria-hidden="true"/></Button>
    <div ref={menu} id={id} popover="manual" role="menu" aria-label="Acciones" onKeyDown={move}
      className="fixed m-0 overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white p-1 text-left text-xs text-slate-800 shadow-md">
      {open && actions.map(({ label, onClick, kind }) => <button key={label} type="button" role="menuitem" tabIndex={-1}
        className="flex min-h-8 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-1.5 text-left hover:bg-slate-50 focus:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0058bc]"
        onClick={() => { close(); onClick(); }}>
        {kind === 'edit' && <Pencil size={14} aria-hidden="true"/>}
        {kind === 'toggle' && <Power size={14} aria-hidden="true"/>}
        {label}
      </button>)}
    </div>
  </div>;
}
