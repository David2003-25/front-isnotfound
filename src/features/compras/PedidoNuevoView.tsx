import { useNavigate } from 'react-router-dom';
import { PageContainer } from '../../components/layout/PageContainer';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useEffect, useId, useRef, useState } from 'react';
import { Plus, Search, Trash2, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFormNavigationGuard } from '../../hooks/useFormNavigationGuard';
import { useResource } from '../../hooks/useResource';
import { useToast } from '../../hooks/useToast';
import { comprasService } from '../../services/comprasService';
import type { AsociacionCompra, ItemComercial, Proveedor } from '../../types/compras';
import type { Moneda } from '../../types/comercial';
import type { Producto } from '../../types/catalogo';
import { Button } from '../../components/ui/Button';
import { Alert } from '../../components/ui/Alert';
import { Input } from '../../components/ui/Input';
import { QueryState } from '../../components/ui/QueryState';
import { ImagePlaceholder } from '../../components/ui/ImagePlaceholder';
import { DocumentSelect } from '../../components/comercial/DocumentField';
import { calculateNetLine, calculateNetTotals, money } from '../../components/comercial/calculoImportes';
import { opcionesMoneda } from '../../components/comercial/formatoDocumento';
import { DatePicker } from '../../components/forms/DatePicker';
import { useDiaLima } from '../../hooks/useDiaLima';
import { fechaEnRango, fechaVisible, hoyLima } from '../../utils/fechas';

const scrollbar = '[scrollbar-width:thin] [scrollbar-color:#cbd5e1_transparent] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar]:h-1.5 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-slate-300 [&::-webkit-scrollbar-thumb:hover]:bg-slate-400';
const field = 'w-full rounded-none border-0 border-b border-slate-300 bg-transparent px-0 py-2.5 text-[13px] text-slate-900 outline-none focus:border-[#004AC6] disabled:opacity-60';

export function PedidoNuevoView() {
  const nav = useNavigate();
  const saving = useRef(false);
  const uid = useId();
  const toast = useToast();
  const { usuario } = useAuth();
  const [provider, setProvider] = useState('');
  const [moneda, setMoneda] = useState<Moneda>('PEN');
  const [fecha, setFecha] = useState('');
  const [fechaInvalida, setFechaInvalida] = useState(false);
  const [fechaMinima, actualizarDia] = useDiaLima();
  const fechaPasada = !!fecha && !fechaEnRango(fecha, { min: fechaMinima });
  const fechaValida = !fechaInvalida && !fechaPasada;
  const [items, setItems] = useState<ItemComercial[]>([]);
  const [query, setQuery] = useState('');
  const picker = useRef<HTMLDialogElement>(null);
  const pickerButton = useRef<HTMLButtonElement>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const [change, setChange] = useState<{kind: 'provider' | 'currency'; value: string} | null>(null);
  const [confirmation, setConfirmation] = useState<'discard' | 'save' | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const suppliers = useResource<Proveedor[]>('/api/proveedor/listarActivos');
  const products = useResource<Producto[]>('/api/producto/listarActivos');
  const associations = useResource<AsociacionCompra[]>(provider ? `/api/producto-proveedor/listarPorProveedor/${provider}` : null);
  const available = (associations.data ?? []).filter(a => a.estado && a.proveedorId === provider && (products.data ?? []).some(p => p.id === a.productoId));
  const totals = calculateNetTotals(items);
  const readyGeneral = !!provider && !suppliers.loading && !suppliers.error && (suppliers.data ?? []).some(p => p.id === provider) && !!usuario?.sucursalId;
  const readyItems = items.length > 0 && !!totals && !associations.loading && !associations.error && !products.loading && !products.error && items.every(i => available.some(a => a.id === i.productoProveedorId));
  const valid = readyGeneral && readyItems && fechaValida;
  const dirty = !!provider || !!fecha || fechaInvalida || moneda !== 'PEN' || items.length > 0;
  const { blocked, keepEditing, discardAndLeave, allowNavigation } = useFormNavigationGuard(dirty, saving);
  const selected = new Set(items.map(i => i.productoProveedorId));
  const candidates = available.filter(a => `${a.productoCodigo} ${a.productoNombre}`.toLowerCase().includes(query.trim().toLowerCase()));
  const currency = moneda === 'PEN' ? 'S/' : 'US$';
  const amount = (value: bigint) => `${currency} ${money(value)}`;
  const supplierName = suppliers.data?.find(p => p.id === provider)?.razonSocial;
  const photo = (id: string) => products.data?.find(p => p.id === id)?.fotoUrl;
  const canPick = !products.loading && !associations.loading && !products.error && !associations.error;
  const dateLabel = fechaVisible(fecha) || 'No especificada';

  useEffect(() => {
    const el = picker.current;
    if (!pickerOpen || !el) return;
    const trigger = pickerButton.current;
    el.showModal();
    return () => { if (el.open) el.close(); trigger?.focus({preventScroll:true}); };
  }, [pickerOpen]);

  useEffect(() => {
    if (busy && blocked) keepEditing();
  }, [busy, blocked, keepEditing]);

  function requestClose() {
    if (saving.current) return;
    if (pickerOpen) { setPickerOpen(false); return; }
    if (change) { setChange(null); return; }
    if (confirmation) { setConfirmation(null); return; }
    if (dirty) setConfirmation('discard');
    else nav('/pedidos');
  }
  function openPicker() {
    setQuery(''); setSelection([]); setPickerOpen(true);
  }
  function addSelected() {
    if (!canPick) return;
    setItems(old => {
      const next = [...old];
      for (const id of selection) {
        const a = available.find(x => x.id === id);
        const p = products.data?.find(x => x.id === a?.productoId);
        if (!a || !p || next.some(i => i.productoProveedorId === id)) continue;
        next.push({productoProveedorId:id, productoId:p.id, nombre:p.nombre, codigo:p.codigoProducto,
          unidad:p.unidadMedidaNombre, cantidad:'1',
          precioUnitario:a.moneda === moneda ? String(a.precioReferencial ?? '') : '', descuento:'0', distribuciones:[]});
      }
      return next;
    });
    setPickerOpen(false); setSelection([]);
  }
  function updateItem(id: string, key: 'cantidad' | 'precioUnitario' | 'descuento', value: string) {
    setItems(old => old.map(i => i.productoProveedorId === id ? {...i, [key]:value} : i));
  }
  function applyChange(kind: 'provider' | 'currency', value: string) {
    if (kind === 'provider') {setProvider(value);setItems([]);setQuery('');setSelection([]);}
    else if (value === 'PEN' || value === 'USD') {setMoneda(value);setItems(old => old.map(i => ({...i, precioUnitario:'', descuento:'0'})));}
    setChange(null);
  }
  function requestChange(kind: 'provider' | 'currency', value: string) {
    if (value === (kind === 'provider' ? provider : moneda)) return;
    if (items.length) setChange({kind,value}); else applyChange(kind,value);
  }
  async function submit() {
    if (saving.current || blocked || !readyGeneral || !readyItems) return;
    const now = new Date();
    actualizarDia(now);
    if (fechaInvalida || (fecha && !fechaEnRango(fecha, { min: hoyLima(now) }))) {
      setConfirmation(null);
      return;
    }
    saving.current = true;
    setBusy(true); setError('');
    try {
      const saved = await comprasService.registrarPedido({ proveedorId: provider, moneda, fechaEstimada: fecha || null, items });
      toast.success(`Registro ${saved.numeroCompleto} guardado.`);
      setConfirmation(null);
      allowNavigation(() => { void nav('/pedidos', { replace: true }); });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No se pudo registrar.');
      setConfirmation(null);
    } finally { saving.current = false; setBusy(false); }
  }

  return (
    <>
    <PageContainer header={null}>
      {error && <Alert type="error" message={error}/>}
      {!usuario?.sucursalId && <Alert type="warning" message="Debes tener una sucursal asignada para registrar el pedido."/>}
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,3fr)_minmax(230px,1fr)]">
        <fieldset disabled={busy} className="min-w-0 space-y-3">
          <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="text-sm font-semibold">Datos generales</h2><QueryState {...suppliers}/>
            <div className="grid gap-4 sm:grid-cols-[2fr_2fr_1fr]">
              <DocumentSelect id={`${uid}-provider`} label="Proveedor" required searchable value={provider}
                onChange={e => requestChange('provider', e.target.value)}
                options={[{ value: '', label: 'Seleccionar proveedor' }, ...(suppliers.data ?? []).map(p => ({ value: p.id, label: p.razonSocial }))]}/>
              <DatePicker id={`${uid}-date`} label="Fecha estimada de llegada" className="!h-10" min={fechaMinima}
                value={fecha} onValueChange={setFecha} onInvalidChange={setFechaInvalida}
                error={fechaPasada ? 'La fecha no puede ser anterior a hoy.' : undefined}/>
              <DocumentSelect id={`${uid}-currency`} label="Moneda" required value={moneda}
                onChange={e => requestChange('currency', e.target.value)}
                options={opcionesMoneda}/>
            </div>
          </section>
          <section className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-sm font-semibold">Productos</h2><Button ref={pickerButton} size="sm" type="button" disabled={!readyGeneral || !canPick} onClick={openPicker}><Plus size={15}/>Agregar productos</Button></div>
            <QueryState {...products}/>{provider && <QueryState {...associations}/>}
            {!items.length ? <p className="py-8 text-center text-sm text-slate-500">{provider ? 'Aún no has agregado productos.' : 'Selecciona un proveedor para agregar productos.'}</p> : <div className={`overflow-x-auto ${scrollbar}`}><table className="w-full min-w-[520px] text-left text-xs"><thead className="border-b border-slate-200 text-slate-500"><tr>{['Producto','Cantidad','Precio unit.','Descuento','Total',''].map((h,i)=><th key={i} scope="col" className="px-2 py-2 font-medium">{h}</th>)}</tr></thead><tbody className="divide-y divide-slate-200">{items.map(i=>{const line=calculateNetLine(i);return <tr key={i.productoProveedorId}><td className="px-2 py-3"><p className="font-semibold">{i.nombre}</p><p className="text-slate-500">{i.codigo} · {i.unidad}</p>{!line && <p className="text-rose-600">Revisa los importes</p>}</td>{([['cantidad','Cantidad','0.001'],['precioUnitario','Precio unitario','0.0001'],['descuento','Descuento','0.01']] as const).map(([key,title,increment])=><td key={key} className="px-2 py-2"><input aria-label={`${title}: ${i.nombre}`} type="number" min="0" step={increment} className={`${field} min-w-[65px]`} value={i[key]} onChange={e=>updateItem(i.productoProveedorId,key,e.target.value)}/></td>)}<td className="whitespace-nowrap px-2 font-semibold tabular-nums">{line?amount(line.total):'—'}</td><td><Button variant="ghost" size="sm" type="button" aria-label={`Quitar ${i.nombre}`} onClick={()=>setItems(old=>old.filter(x=>x.productoProveedorId!==i.productoProveedorId))}><Trash2 size={15}/></Button></td></tr>})}</tbody></table></div>}
            <p className="text-xs text-slate-500">{items.length} productos agregados</p>
          </section>
        </fieldset>
        <aside className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 xl:sticky xl:top-0">
          <h2 className="text-sm font-semibold">Resumen del pedido</h2>
          <dl className="space-y-3 text-sm"><div><dt className="text-xs text-slate-500">Subtotal</dt><dd>{totals?amount(totals.subtotal):'—'}</dd></div><div><dt className="text-xs text-slate-500">Descuentos</dt><dd>{totals?amount(totals.descuentos):'—'}</dd></div><div className="border-y border-slate-200 py-3"><dt className="text-xs text-slate-500">Importe total</dt><dd className="text-xl font-semibold tabular-nums text-[#0058bc]">{totals?amount(totals.total):'—'}</dd></div></dl>
          <Button className="w-full" disabled={!valid || busy} onClick={()=>setConfirmation('save')}>Continuar</Button><Button className="w-full" variant="outline" disabled={busy} onClick={requestClose}>Cancelar</Button>
        </aside>
      </div>
    </PageContainer>
    <ConfirmDialog isOpen={!!change} title={change?.kind==='provider'?'¿Cambiar de proveedor?':'¿Cambiar de moneda?'} message={change?.kind==='provider'?'Se retirarán los productos seleccionados.':'Se limpiarán los precios y descuentos para evitar mezclar monedas.'} confirmText="Continuar" cancelText="Volver" variant="warning" onClose={()=>setChange(null)} onConfirm={()=>{if(change)applyChange(change.kind,change.value);}}/>
    <ConfirmDialog isOpen={confirmation==='save'} title="Confirmar pedido" message={`${supplierName??''} · ${dateLabel} · ${items.length} productos · ${totals?amount(totals.total):'—'}`} confirmText="Registrar pedido" cancelText="Volver" isLoading={busy} onClose={()=>{if(!saving.current)setConfirmation(null);}} onConfirm={()=>void submit()}/>
    {pickerOpen && <dialog ref={picker} aria-labelledby={`${uid}-picker`} onCancel={e => {e.preventDefault();setPickerOpen(false);}} className="fixed inset-0 m-auto h-[min(460px,calc(100dvh-32px))] w-[calc(100%_-_32px)] max-w-[600px] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-black/35">
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-3"><h2 id={`${uid}-picker`} className="text-base font-semibold">Agregar productos</h2><Button type="button" variant="ghost" size="sm" aria-label="Cerrar selector" onClick={() => setPickerOpen(false)}><X size={18}/></Button></header>
        <div className="shrink-0 space-y-2 p-4"><p className="text-xs text-slate-500">{supplierName}</p><Input autoFocus aria-label="Buscar producto" placeholder="Buscar producto por nombre o código..." value={query} onChange={e => setQuery(e.target.value)} leftIcon={<Search size={16}/>} className="!bg-[#F4F6FC] !border-transparent"/></div>
        <div className={`min-h-0 flex-1 space-y-2 overflow-y-auto px-4 pb-3 ${scrollbar}`}>
          <QueryState {...products}/><QueryState {...associations}/>
          {canPick && candidates.map(a => {const already = selected.has(a.id);const checked = selection.includes(a.id);return <label key={a.id} className={`flex items-center gap-3 rounded-xl border bg-white p-2.5 ${checked ? 'border-[#004AC6]' : 'border-slate-200'} ${already ? 'cursor-default' : 'cursor-pointer hover:border-slate-400'}`}><ImagePlaceholder src={photo(a.productoId)} alt={a.productoNombre}/><span className="min-w-0 flex-1"><span className="block break-words text-sm font-medium">{a.productoNombre}</span><span className="block text-xs text-slate-500">{a.productoCodigo} · {products.data?.find(p => p.id === a.productoId)?.unidadMedidaNombre}</span></span>{already ? <span className="text-xs text-slate-500">Agregado</span> : <input type="checkbox" className="size-4 shrink-0 accent-[#004AC6]" checked={checked} onChange={e => setSelection(old => e.target.checked ? [...old,a.id] : old.filter(id => id !== a.id))}/>}</label>;})}
          {canPick && !candidates.length && <p className="py-6 text-center text-sm text-slate-500">No se encontraron productos.</p>}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center gap-3 border-t border-slate-200 p-3"><Button type="button" size="sm" variant="outline" onClick={() => setPickerOpen(false)}>Cancelar</Button><span className="ml-auto text-xs text-slate-500">{selection.length} seleccionados</span><Button type="button" size="sm" disabled={!canPick || !selection.length} onClick={addSelected}>Agregar productos</Button></footer>
      </div>
    </dialog>}
    <ConfirmDialog isOpen={!busy && (confirmation === 'discard' || blocked)} title="¿Descartar los cambios?"
      message="Los cambios sin guardar se perderán." confirmText="Descartar cambios" cancelText="Seguir editando" variant="danger"
      onClose={() => { if (blocked) keepEditing(); if (confirmation === 'discard') setConfirmation(null); }}
      onConfirm={() => {
        if (blocked) discardAndLeave();
        else allowNavigation(() => { void nav('/pedidos'); });
      }}/>
    </>
  );
}
