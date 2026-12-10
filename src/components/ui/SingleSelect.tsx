import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type SelectHTMLAttributes } from 'react';
import { Check, ChevronDown, type LucideIcon } from 'lucide-react';

interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SingleSelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'multiple' | 'size' | 'children' | 'value' | 'defaultValue'> {
  options: readonly SelectOption[];
  value?: string;
  defaultValue?: string;
  label?: string;
  searchable?: boolean;
}

const controlStyles = {
  filter: 'erp-filter-control pl-8 pr-7',
  underline: 'h-8 rounded-none border-b border-slate-300 bg-transparent py-1 pr-6 text-slate-900 focus:border-blue-600 focus:shadow-[0_1px_0_#2563eb] disabled:border-dashed',
  bordered: 'rounded-lg border border-slate-300 bg-white py-2.5 pl-3 pr-8 text-slate-800 focus:ring-2 focus:ring-primary/20',
};

const labelStyles = {
  filter: 'mb-1 text-slate-700',
  underline: 'leading-4 text-slate-600',
  bordered: 'mb-1.5 text-slate-700',
};

const searchKey = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase('es');
const firstEnabled = (options: readonly SelectOption[]) => options.findIndex(option => !option.disabled);

export function SingleSelect({
  options, id, label, searchable = false, variant, icon: Icon, className = '', required, disabled, form,
  value, defaultValue, onChange, onInvalid, title, tabIndex, 'aria-label': ariaLabel,
  'aria-labelledby': labelledBy, 'aria-describedby': describedBy, 'aria-invalid': ariaInvalid, ...nativeProps
}: SingleSelectProps & { variant: keyof typeof controlStyles; icon?: LucideIcon }) {
  const uid = useId();
  const fieldId = id ?? uid;
  const listId = `${uid}-options`;
  const errorId = `${uid}-error`;
  const root = useRef<HTMLDivElement>(null);
  const control = useRef<HTMLInputElement>(null);
  const native = useRef<HTMLSelectElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const [nativeIndex, setNativeIndex] = useState(-1);
  const [open, setOpen] = useState(false);
  const [activeValue, setActiveValue] = useState<string>();
  const [query, setQuery] = useState('');
  const [validation, setValidation] = useState('');

  const hasSearch = searchable && options.length >= 8;
  const normalizedQuery = hasSearch ? searchKey(query.trim()) : '';
  const filtered = normalizedQuery ? options.filter(option => searchKey(option.label).includes(normalizedQuery)) : options;
  const currentIndex = filtered.findIndex(option => option.value === activeValue && !option.disabled);
  const activeIndex = currentIndex >= 0 ? currentIndex : firstEnabled(filtered);
  const controlledIndex = value === undefined ? -1 : options.findIndex(option => option.value === value);
  const selectedIndex = value === undefined ? nativeIndex : controlledIndex >= 0 ? controlledIndex : firstEnabled(options);
  const selected = options[selectedIndex];

  // The native control owns validation, reset, and the submitted value.
  useLayoutEffect(() => {
    const field = native.current;
    if (!field) return;
    if (value === undefined) setNativeIndex(field.selectedIndex);
    if (field.validity.valid) setValidation('');
  }, [options, required, value]);

  useLayoutEffect(() => {
    const field = native.current;
    const owner = field?.form;
    if (!field || !owner) return;
    function reset(event: Event) {
      // Read the selection after the browser has applied the reset.
      window.setTimeout(() => {
        if (!field?.isConnected || event.defaultPrevented) return;
        if (value !== undefined) {
          const index = options.findIndex(option => option.value === value);
          field.selectedIndex = index >= 0 ? index : firstEnabled(options);
        }
        setNativeIndex(field.selectedIndex);
        setValidation('');
        setOpen(false);
      });
    }
    owner.addEventListener('reset', reset);
    return () => owner.removeEventListener('reset', reset);
  }, [form, options, value]);

  useLayoutEffect(() => {
    const anchor = control.current;
    const popup = menu.current;
    if (!open || !anchor || !popup) return;
    const trigger = anchor;
    const dropdown = popup;
    const document = trigger.ownerDocument;
    const view = document.defaultView;
    if (!view) return;

    function position() {
      if (trigger.matches(':disabled') || !trigger.getClientRects().length) {
        setOpen(false);
        return;
      }
      const rect = trigger.getBoundingClientRect();
      const viewport = document.documentElement;
      const left = Math.max(8, rect.left);
      const right = viewport.clientWidth - 8;
      const width = Math.min(Math.max(rect.width, 176), right - 8);
      const above = rect.top - 12;
      const below = viewport.clientHeight - rect.bottom - 12;
      const opensAbove = below < Math.min(280, dropdown.scrollHeight + 2) && above > below;
      Object.assign(dropdown.style, {
        left: `${Math.min(left, right - width)}px`,
        width: `${width}px`,
        top: opensAbove ? 'auto' : `${rect.bottom + 4}px`,
        bottom: opensAbove ? `${viewport.clientHeight - rect.top + 4}px` : 'auto',
        maxHeight: `${Math.max(0, Math.min(280, opensAbove ? above : below))}px`,
      });
    }
    function dismiss(event: PointerEvent) {
      if (root.current && !event.composedPath().includes(root.current)) setOpen(false);
    }
    // A descendant popover stays interactive in showModal() and escapes overflow clipping.
    dropdown.showPopover();
    position();
    document.addEventListener('pointerdown', dismiss, true);
    view.addEventListener('resize', position);
    view.addEventListener('scroll', position, true);
    const resize = new ResizeObserver(position);
    resize.observe(trigger);
    if (dropdown.firstElementChild) resize.observe(dropdown.firstElementChild);
    const fieldsets = new MutationObserver(position);
    fieldsets.observe(trigger, { attributeFilter: ['disabled'] });
    for (let parent = trigger.parentElement; parent; parent = parent.parentElement) {
      if (parent.tagName === 'FIELDSET') fieldsets.observe(parent, { attributeFilter: ['disabled'] });
    }
    return () => {
      dropdown.hidePopover();
      document.removeEventListener('pointerdown', dismiss, true);
      view.removeEventListener('resize', position);
      view.removeEventListener('scroll', position, true);
      resize.disconnect();
      fieldsets.disconnect();
    };
  }, [open]);

  function scrollToOption(index: number) {
    const popup = menu.current;
    const option = popup?.querySelectorAll<HTMLElement>('[role="option"]')[index];
    if (!popup || !option) return;
    const bounds = popup.getBoundingClientRect();
    const row = option.getBoundingClientRect();
    if (row.top < bounds.top) popup.scrollTop -= bounds.top - row.top + 4;
    if (row.bottom > bounds.bottom) popup.scrollTop += row.bottom - bounds.bottom + 4;
  }

  useLayoutEffect(() => {
    if (open) scrollToOption(activeIndex);
  }, [open, activeIndex, filtered.length]);

  function expand(index = selectedIndex) {
    const option = options[index];
    setQuery('');
    setActiveValue(option?.disabled ? undefined : option?.value);
    setOpen(true);
  }

  function choose(option: SelectOption) {
    const field = native.current;
    if (!field || field.matches(':disabled') || option.disabled) return;
    setOpen(false);
    control.current?.focus({ preventScroll: true });
    if (field.value === option.value && field.selectedIndex >= 0) return;
    field.value = option.value;
    field.dispatchEvent(new Event('change', { bubbles: true }));
  }

  function handleKey(event: KeyboardEvent<HTMLInputElement>) {
    const { key, currentTarget } = event;
    if (event.nativeEvent.isComposing || currentTarget.matches(':disabled')) return;
    if (key === 'Tab') {
      setOpen(false);
      return;
    }
    if (key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      return;
    }
    if (key === 'Enter' || (key === ' ' && (!hasSearch || !open))) {
      event.preventDefault();
      if (!open) expand();
      else if (activeIndex >= 0) choose(filtered[activeIndex]);
      return;
    }
    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key)) return;
    if (hasSearch && (key === 'Home' || key === 'End') && !open) return;
    event.preventDefault();
    const direction = key === 'ArrowUp' || key === 'End' ? -1 : 1;
    const edge = direction === -1 ? filtered.length - 1 : 0;
    const from = open && key.startsWith('Arrow') ? activeIndex + direction : edge;
    for (let index = from; index >= 0 && index < filtered.length; index += direction) {
      if (filtered[index].disabled) continue;
      if (open) setActiveValue(filtered[index].value);
      else expand(key.startsWith('Arrow') && selectedIndex >= 0 ? selectedIndex : index);
      return;
    }
    if (!open) expand();
  }

  const accessibleName = ariaLabel ?? (label || labelledBy ? undefined : (options[0]?.label || 'Seleccionar'));

  return <div ref={root} className={variant === 'filter' ? 'erp-filter-select min-w-0' : 'min-w-0'}>
    {label && <label htmlFor={fieldId} className={`block text-xs font-medium ${labelStyles[variant]}`}>
      {label}{required && <span className="ml-0.5 text-rose-600" aria-hidden="true">*</span>}
    </label>}
    <div className="relative">
      <select {...nativeProps} ref={native} form={form} required={required} disabled={disabled}
        value={value} defaultValue={defaultValue} aria-hidden="true" tabIndex={-1} className="sr-only pointer-events-none"
        onChange={event => {
          if (value === undefined) setNativeIndex(event.target.selectedIndex);
          if (event.target.validity.valid) setValidation('');
          onChange?.(event);
        }} onInvalid={event => {
          onInvalid?.(event);
          if (event.defaultPrevented) return;
          event.preventDefault();
          const field = event.currentTarget;
          const first = Array.from(field.form?.elements ?? [field]).find(element => element.matches('input:invalid, select:invalid, textarea:invalid'));
          if (first === field) control.current?.focus();
          setValidation(field.validationMessage);
        }}>
        {options.map(option => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
      </select>
      <input ref={control} id={fieldId} type="text" role="combobox" form={form} disabled={disabled}
        readOnly={!hasSearch} tabIndex={tabIndex} title={title} autoComplete="off" spellCheck={false}
        aria-label={accessibleName} aria-labelledby={labelledBy} aria-describedby={[describedBy, validation && errorId].filter(Boolean).join(' ') || undefined}
        aria-invalid={validation ? true : ariaInvalid} aria-required={required} aria-expanded={open} aria-controls={listId}
        aria-autocomplete={hasSearch ? 'list' : undefined}
        aria-activedescendant={open && activeIndex >= 0 ? `${listId}-${activeIndex}` : undefined}
        className={`block w-full min-w-0 truncate text-[13px] outline-none read-only:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 ${controlStyles[variant]} ${className}`}
        value={open && hasSearch ? query : selected?.label ?? ''} placeholder={open && hasSearch ? 'Buscar…' : undefined}
        onClick={() => { if (!open) expand(); else if (!hasSearch) setOpen(false); }}
        onBlur={() => setOpen(false)}
        onKeyDown={handleKey}
        onChange={event => {
          event.stopPropagation();
          setQuery(event.target.value);
          setActiveValue(undefined);
          setOpen(true);
        }}/>
      {Icon && <Icon size={15} aria-hidden="true" className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"/>}
      <ChevronDown size={14} aria-hidden="true" className={`pointer-events-none absolute top-1/2 -translate-y-1/2 text-slate-500 ${variant === 'underline' ? 'right-1' : 'right-2.5'}`}/>
      <div popover="manual" ref={menu} className="fixed m-0 overflow-y-auto overscroll-contain rounded-lg border border-slate-200 bg-white p-1 text-[13px] text-slate-800 shadow-md">
        <div id={listId} role="listbox" aria-label={label ?? accessibleName} aria-labelledby={labelledBy}
          onMouseDown={event => event.preventDefault()}>
          {open && filtered.map((option, index) => <div key={option.value} id={`${listId}-${index}`} role="option"
            aria-selected={selected?.value === option.value} aria-disabled={option.disabled || undefined}
            className={`flex min-h-8 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 ${option.disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'} ${selected?.value === option.value ? 'bg-blue-50 text-primary' : index === activeIndex ? 'bg-slate-100' : ''}`}
            onPointerMove={() => { if (!option.disabled) setActiveValue(option.value); }}
            onClick={() => choose(option)}>
            <span className="min-w-0 wrap-break-word">{option.label}</span>
            {selected?.value === option.value && <Check size={14} aria-hidden="true" className="shrink-0"/>}
          </div>)}
        </div>
        {open && !filtered.length && <p role="status" className="px-2.5 py-1.5 text-slate-500">Sin opciones disponibles.</p>}
      </div>
    </div>
    {validation && <p id={errorId} className="mt-1 text-xs text-rose-600">{validation}</p>}
  </div>;
}
