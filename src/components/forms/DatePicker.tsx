import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { useAnchoredPopover } from '../../hooks/useAnchoredPopover';
import { useDiaLima } from '../../hooks/useDiaLima';
import {
  acotarFecha, esFechaIso, etiquetaDia, etiquetaMes, fechaConTecla, fechaDesdeTexto, fechaEnRango, fechaVisible,
  finDeMes, hoyLima, inicioDeMes, semanasDelMes, sumarMeses,
} from '../../utils/fechas';
import { Button } from '../ui/Button';
import { UnderlineInput } from './UnderlineInput';

interface DatePickerProps {
  label: string;
  value: string;
  onValueChange: (iso: string) => void;
  onInvalidChange?: (invalid: boolean) => void;
  id?: string;
  name?: string;
  form?: string;
  min?: string;
  max?: string;
  required?: boolean;
  disabled?: boolean;
  error?: string;
  className?: string;
}

const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const navegacion = [
  { meses: -12, label: 'Año anterior', Icon: ChevronsLeft },
  { meses: -1, label: 'Mes anterior', Icon: ChevronLeft },
  { meses: 1, label: 'Mes siguiente', Icon: ChevronRight },
  { meses: 12, label: 'Año siguiente', Icon: ChevronsRight },
];

export function DatePicker({
  label, value, onValueChange, onInvalidChange, id, name, form, min, max, required, disabled, error, className = '',
}: DatePickerProps) {
  const uid = useId();
  const fieldId = id ?? uid;
  const popupId = `${uid}-calendar`;
  const monthId = `${uid}-month`;
  const hintId = `${uid}-format`;
  const errorId = `${uid}-error`;
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLElement>(null);
  const activeDay = useRef<HTMLButtonElement>(null);
  const focusCalendar = useRef(false);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState('');
  const [draft, setDraft] = useState<{ base: string; text: string } | null>(null);
  const [showIssue, setShowIssue] = useState(false);
  const [today, refreshToday] = useDiaLima(open);

  if (draft && draft.base !== value) setDraft(null);
  const limits = { min: min && esFechaIso(min) ? min : undefined, max: max && esFechaIso(max) ? max : undefined };
  const text = draft?.base === value ? draft.text : fechaVisible(value) || value;
  const parsed = fechaDesdeTexto(text);
  const incomplete = text.trim() !== '' && !parsed;
  const issue = incomplete ? 'Ingresa una fecha válida en formato dd/mm/yyyy.'
    : parsed && limits.min && parsed < limits.min ? `La fecha mínima es ${fechaVisible(limits.min)}.`
    : parsed && limits.max && parsed > limits.max ? `La fecha máxima es ${fechaVisible(limits.max)}.`
    : '';
  const message = error || (showIssue || text.replace(/\D/g, '').length >= 8 ? issue : '')
    || (showIssue && required && !text ? 'Selecciona una fecha.' : '');
  const active = acotarFecha(cursor || today, limits);

  useAnchoredPopover(open, setOpen, root, input, panel, 304, 360, false);

  useLayoutEffect(() => {
    input.current?.setCustomValidity(error || issue);
  }, [error, issue]);

  useLayoutEffect(() => {
    if (!open || !focusCalendar.current) return;
    focusCalendar.current = false;
    if (activeDay.current) activeDay.current.focus();
    else panel.current?.focus({ preventScroll: true });
  }, [open, active]);

  function showCalendar(trigger: HTMLElement) {
    if (input.current?.matches(':disabled')) return;
    const now = new Date();
    refreshToday(now);
    setCursor(acotarFecha(parsed ?? hoyLima(now), limits));
    opener.current = trigger;
    focusCalendar.current = true;
    setOpen(true);
  }

  function closeCalendar() {
    setOpen(false);
    opener.current?.focus({ preventScroll: true });
  }

  function edit(next: string) {
    const iso = fechaDesdeTexto(next);
    if (!next.trim() || (iso && fechaEnRango(iso, limits))) {
      setDraft(null);
      onInvalidChange?.(false);
      onValueChange(iso ?? '');
      return;
    }
    setDraft({ base: value, text: next });
    onInvalidChange?.(true);
  }

  function select(iso: string) {
    if (input.current?.matches(':disabled') || (iso && !fechaEnRango(iso, limits))) return;
    setDraft(null);
    setShowIssue(false);
    onInvalidChange?.(false);
    onValueChange(iso);
    closeCalendar();
  }

  function handleEscape(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== 'Escape' || !open) return;
    event.preventDefault();
    event.stopPropagation();
    closeCalendar();
  }

  function moveOnGrid(event: KeyboardEvent<HTMLTableElement>) {
    const date = fechaConTecla(active, event.key, event.shiftKey);
    if (!date) return;
    event.preventDefault();
    const next = acotarFecha(date, limits);
    if (next === active) return;
    focusCalendar.current = true;
    setCursor(next);
  }

  function monthButton({ meses, label, Icon }: (typeof navegacion)[number]) {
    const next = sumarMeses(active, meses);
    const blocked = inicioDeMes(next) === inicioDeMes(active)
      || (!!limits.min && finDeMes(next) < limits.min) || (!!limits.max && inicioDeMes(next) > limits.max);
    return <Button key={meses} type="button" variant="ghost" size="sm" aria-label={label} aria-disabled={blocked}
      className="size-8 !p-0 aria-disabled:cursor-not-allowed aria-disabled:text-slate-300"
      onClick={() => { if (!blocked) setCursor(acotarFecha(next, limits)); }}>
      <Icon size={16} aria-hidden="true"/>
    </Button>;
  }

  return <div ref={root} className="min-w-0" onKeyDown={handleEscape} onBlur={event => {
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }}>
    <div className="relative">
      <UnderlineInput ref={input} id={fieldId} label={label} type="text" inputMode="numeric" autoComplete="off" form={form}
        value={text} required={required} disabled={disabled} placeholder="dd/mm/yyyy"
        aria-describedby={message ? `${hintId} ${errorId}` : hintId} aria-invalid={message ? true : undefined}
        className={`pr-9 ${message ? '!border-rose-500 focus:!shadow-[0_1px_0_#f43f5e]' : ''} ${className}`}
        onChange={event => edit(event.currentTarget.value)}
        onBlur={() => { if (text) setShowIssue(true); }}
        onInvalid={() => setShowIssue(true)}
        onKeyDown={event => {
          if (event.key !== 'ArrowDown' || open) return;
          event.preventDefault();
          showCalendar(event.currentTarget);
        }}/>
      <Button type="button" variant="ghost" size="sm" className="absolute right-0 bottom-0 size-8 !p-0"
        disabled={disabled} aria-label={`Abrir calendario de ${label}`} aria-haspopup="dialog" aria-expanded={open} aria-controls={popupId}
        onClick={event => { if (open) closeCalendar(); else showCalendar(event.currentTarget); }}>
        <CalendarDays size={16} aria-hidden="true"/>
      </Button>
    </div>
    {name && <input type="hidden" form={form} name={name} disabled={disabled} value={issue || error ? '' : value}/>}
    <span id={hintId} className="sr-only">Formato día, mes y año. Usa flecha abajo para abrir el calendario.</span>
    {message && <p id={errorId} className="mt-1 text-xs text-rose-700" aria-live="polite">{message}</p>}
    <div popover="manual" ref={panel} id={popupId} role="dialog" aria-label={`Calendario de ${label}`} tabIndex={-1}
      className="fixed m-0 overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-md">
      {open && <div className="p-3">
        <div className="grid grid-cols-[auto_auto_minmax(0,1fr)_auto_auto] items-center">
          {navegacion.slice(0, 2).map(monthButton)}
          <h2 id={monthId} className="text-center text-[13px] font-semibold first-letter:uppercase" aria-live="polite">{etiquetaMes(active)}</h2>
          {navegacion.slice(2).map(monthButton)}
        </div>
        <table role="grid" aria-labelledby={monthId} className="mt-1 w-full table-fixed border-collapse text-center"
          onKeyDown={moveOnGrid}>
          <thead><tr>{dias.map(day => <th key={day} scope="col" abbr={day}
            className="h-7 text-[11px] font-medium text-slate-500">{day.slice(0, 2)}</th>)}</tr></thead>
          <tbody>{semanasDelMes(active).map((week, index) => <tr key={index}>
            {week.map((date, column) => {
              if (!date) return <td key={column}/>;
              const selected = date === value;
              const enabled = fechaEnRango(date, limits);
              return <td key={column} aria-selected={selected}>
                <button type="button" aria-label={etiquetaDia(date)} aria-current={date === today ? 'date' : undefined}
                  tabIndex={date === active && enabled ? 0 : -1} ref={date === active && enabled ? activeDay : undefined}
                  disabled={!enabled} onClick={() => select(date)}
                  className={`mx-auto grid size-8 max-w-full place-items-center rounded-md text-xs tabular-nums outline-offset-1 focus-visible:outline-2 focus-visible:outline-[#0058bc] disabled:cursor-not-allowed disabled:text-slate-300 ${
                    selected && enabled ? 'bg-[#0058bc] font-semibold text-white'
                      : date === today && enabled ? 'font-semibold text-[#0058bc] enabled:hover:bg-slate-100'
                        : 'enabled:cursor-pointer enabled:hover:bg-slate-100'
                  }`}>
                  {Number(date.slice(-2))}
                </button>
              </td>;
            })}
          </tr>)}</tbody>
        </table>
        <div className="mt-2 flex justify-between border-t border-slate-200 pt-2">
          <Button type="button" variant="ghost" size="sm" disabled={!text} onClick={() => select('')}>Limpiar</Button>
          <Button type="button" variant="ghost" size="sm" className="!text-[#0058bc]" disabled={!fechaEnRango(today, limits)}
            onClick={() => select(hoyLima())}>Hoy</Button>
        </div>
      </div>}
    </div>
  </div>;
}
