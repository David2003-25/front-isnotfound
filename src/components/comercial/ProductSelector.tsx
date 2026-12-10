import { useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { ImagePlaceholder } from '../ui/ImagePlaceholder';
import { Input } from '../ui/Input';

export function ProductSelector({ isOpen, options, onSelect, onClose, onPendingSelectionChange }: {
  isOpen: boolean;
  options: readonly { id: string; name: string; code: string; unit: string; photo?: string | null }[];
  onSelect: (ids: string[]) => void;
  onClose: () => void;
  onPendingSelectionChange?: (hasSelection: boolean) => void;
}) {
  const searchField = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState('');
  const [selection, setSelection] = useState<string[]>([]);
  const candidates = options.filter(x => `${x.name} ${x.code}`.toLowerCase().includes(query.trim().toLowerCase()));
  const selected = selection.filter(id => options.some(option => option.id === id));

  function addSelected() {
    if (!selected.length) return;
    onSelect(selected);
    setSelection([]);
    setQuery('');
    onPendingSelectionChange?.(false);
  }

  function changeSelection(id: string, checked: boolean) {
    const next = checked ? [...selection, id] : selection.filter(value => value !== id);
    setSelection(next);
    onPendingSelectionChange?.(next.some(value => options.some(option => option.id === value)));
  }

  return <Dialog isOpen={isOpen} title="Agregar productos" onClose={onClose} maxWidth="xl" compact flushBody initialFocus={searchField}>
    <div className="shrink-0 p-4">
      <Input ref={searchField} aria-label="Buscar producto" placeholder="Buscar producto por nombre o código" value={query}
        onChange={event => setQuery(event.target.value)} leftIcon={<Search size={16}/>} className="!border-transparent !bg-[#F4F6FC]"/>
    </div>
    <div className="min-h-0 space-y-2 overflow-y-auto px-4 pb-3 [scrollbar-width:thin]">
      {candidates.map(option => {
        const checked = selected.includes(option.id);
        return <label key={option.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white p-2.5 ${checked ? 'border-[#004AC6]' : 'border-slate-200 hover:border-slate-400'}`}>
          <ImagePlaceholder src={option.photo} alt=""/>
          <span className="min-w-0 flex-1">
            <span className="block break-words text-sm font-medium">{option.name}</span>
            <span className="block break-words text-xs text-slate-500">{option.code} · {option.unit}</span>
          </span>
          <input type="checkbox" className="size-4 shrink-0 accent-[#004AC6]" checked={checked}
            onChange={event => changeSelection(option.id, event.target.checked)}/>
        </label>;
      })}
      {!candidates.length && <p className="py-6 text-center text-sm text-slate-500">No se encontraron productos disponibles.</p>}
    </div>
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t border-slate-200 p-3">
      <Button type="button" size="sm" variant="outline" onClick={onClose}>Cancelar</Button>
      <span className="ml-auto text-xs text-slate-500">{selected.length} {selected.length === 1 ? 'seleccionado' : 'seleccionados'}</span>
      <Button type="button" size="sm" disabled={!selected.length} onClick={addSelected}>Agregar productos</Button>
    </div>
  </Dialog>;
}
