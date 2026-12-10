import { useEffect, useId, useState } from 'react';
import { ImagePlus } from 'lucide-react';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { QueryState } from '../../components/ui/QueryState';
import { Alert } from '../../components/ui/Alert';
import { esAfectacionIgv, opcionesAfectacionIgv } from '../../components/comercial/afectacionIgv';
import { useResource } from '../../hooks/useResource';
import { HttpError } from '../../services/httpClient';
import { useToast } from '../../hooks/useToast';
import { catalogoService } from '../../services/catalogoService';
import { resolveAssetUrl } from '../../services/httpClient';
import type { Producto, MaestroCatalogo } from '../../types/catalogo';
import { initialProductValues, productPayload } from './productoFormulario';

function ProductPhoto({ row, file, onChange }: {
  row: Producto | null;
  file: File | null;
  onChange: (file: File | null) => void;
}) {
  const inputId = useId();
  const [preview, setPreview] = useState<string | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!file) { setPreview(null); return; }
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const src = preview ?? resolveAssetUrl(row?.fotoUrl) ?? null;
  const hasPhoto = !!src && src !== failed;
  return (
    <div className="min-w-0 space-y-2">
      <h3 className="text-[13px] font-semibold text-slate-700">Fotografía</h3>
      <div className="relative aspect-square w-full max-w-36">
        <input id={inputId} type="file" accept="image/png,image/jpeg,image/webp"
          aria-label={hasPhoto ? 'Cambiar foto del producto' : 'Agregar foto del producto'}
          className="peer sr-only"
          onChange={e => {
            const selected = e.target.files?.[0];
            e.target.value = '';
            if (!selected) return;
            if (!['image/png', 'image/jpeg', 'image/webp'].includes(selected.type)) {
              setError('Selecciona una imagen PNG, JPG o WEBP.');
              return;
            }
            setError('');
            setFailed(null);
            onChange(selected);
          }}/>
        <label htmlFor={inputId} className="flex size-full cursor-pointer flex-col items-center justify-center gap-2 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 text-slate-500 transition-colors hover:border-blue-400 hover:bg-blue-50 peer-focus-visible:ring-2 peer-focus-visible:ring-blue-600 peer-disabled:cursor-not-allowed">
          {hasPhoto ? <>
            <img src={src!} alt="Fotografía del producto" className="min-h-0 w-full flex-1 object-contain" onError={() => setFailed(src)}/>
            <span className="w-full border-t border-slate-200 py-1.5 text-center text-xs font-medium text-slate-600">Cambiar foto</span>
          </> : <>
            <ImagePlus size={28} strokeWidth={1.5}/>
            <span className="text-xs font-medium">Agregar foto</span>
          </>}
        </label>
      </div>
      <p className="text-xs text-slate-500">Opcional</p>
      {file && <>
        <p className="truncate text-xs text-slate-500" title={file.name}>{file.name}</p>
        <button type="button" className="text-xs font-medium text-slate-600 hover:text-blue-600 focus-visible:outline-blue-600" onClick={() => {onChange(null); setError('');}}>Deshacer selección</button>
      </>}
      {error && <p role="alert" className="text-xs text-rose-600">{error}</p>}
    </div>
  );
}

export function ProductForm({ row, onClose, onSaved }: {
  row: Producto | null;
  onClose: () => void;
  onSaved: (producto: Producto) => void;
}) {
  const cat = useResource<MaestroCatalogo[]>('/api/categoria/listarTodo');
  const units = useResource<MaestroCatalogo[]>('/api/unidad-medida/listarTodo');
  const toast = useToast();
  const [draft, setDraft] = useState(() => initialProductValues(row));
  const [file, setFile] = useState<File | null>(null);
  const [codigoDuplicado, setCodigoDuplicado] = useState(false);
  const dirty = file !== null || JSON.stringify(draft) !== JSON.stringify(initialProductValues(row));
  const set = (key: keyof typeof draft, value: string) => setDraft(d => ({ ...d, [key]: value }));
  const options = (items: MaestroCatalogo[], current: number | undefined) => [
    { value: '', label: 'Seleccionar' },
    ...items.filter(i => i.estado || i.id === current).map(i => ({ value: String(i.id), label: i.nombre + (i.estado ? '' : ' (inactivo)') })),
  ];

  async function save() {
    if (cat.loading || units.loading || cat.error || units.error) throw new Error('No se han cargado los maestros.');
    const saved = await catalogoService.guardarProducto(productPayload(draft, row)).catch(error => {
      if (error instanceof HttpError && error.status === 409) setCodigoDuplicado(true);
      throw error;
    });
    let current = saved;
    if (file) {
      try { current = await catalogoService.foto(saved.id, file); }
      catch (e) { toast.error('Producto guardado, pero no se pudo subir la foto: ' + (e instanceof Error ? e.message : 'Error')); }
    }
    if (!esAfectacionIgv(saved.tipoAfectacionIgv) || !esAfectacionIgv(current.tipoAfectacionIgv)) {
      toast.error('La respuesta del producto guardado tiene una afectación inválida. Actualiza el catálogo y revisa el producto.');
    }
    return current;
  }

  return (
    <RecordFormDialog title={row ? 'Editar producto' : 'Nuevo producto'}
      submitText={row ? 'Guardar cambios' : 'Registrar producto'}
      maxWidth="3xl" compact dirty={dirty} onClose={onClose} onSaved={onSaved} onSave={save}>
      <QueryState {...cat}/>
      <QueryState {...units}/>
      {row && !esAfectacionIgv(row.tipoAfectacionIgv) &&
        <Alert type="error" message="El producto tiene una afectación inválida. Selecciona la afectación correcta antes de guardar."/>}
      <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-[136px_minmax(0,1fr)]">
        <ProductPhoto row={row} file={file} onChange={setFile}/>
        <div className="min-w-0 space-y-3">
          <ModalFormSection title="Información general" columns={3} compact>
            <UnderlineInput label="Código" required maxLength={8} value={draft.codigoProducto} placeholder="Ej. CR001"
              aria-invalid={codigoDuplicado || undefined} onChange={e => {
                setCodigoDuplicado(false);
                set('codigoProducto', e.target.value);
              }}/>
            <div className="min-w-0 sm:col-span-2">
              <UnderlineInput label="Nombre del producto" required maxLength={100} value={draft.nombre} placeholder="Ingresar nombre" onChange={e => set('nombre', e.target.value)}/>
            </div>
            <div className="grid grid-cols-1 gap-x-5 gap-y-3 sm:col-span-3 sm:grid-cols-2">
              <UnderlineSelect label="Categoría" required value={draft.categoriaId} options={options(cat.data ?? [], row?.categoriaId)} onChange={e => set('categoriaId', e.target.value)}/>
              <UnderlineSelect label="Unidad base" required disabled={!!row} value={draft.unidadMedidaId} options={options(units.data ?? [], row?.unidadMedidaId)} onChange={e => set('unidadMedidaId', e.target.value)}/>
            </div>
          </ModalFormSection>
          <ModalFormSection title="Información comercial" columns={2} compact>
            <UnderlineInput label="Precio de venta (sin IGV)" type="number" min="0" step="0.0001" placeholder="0.0000" value={draft.precioUnitarioVenta} onChange={e => set('precioUnitarioVenta', e.target.value)}/>
            <UnderlineSelect label="Afectación tributaria" required value={draft.tipoAfectacionIgv}
              options={[{ value: '', label: 'Seleccionar' }, ...opcionesAfectacionIgv]}
              onChange={e => set('tipoAfectacionIgv', e.target.value)}/>
            <UnderlineInput label="Stock mínimo" title="Stock mínimo de tu sucursal" aria-label="Stock mínimo de tu sucursal" type="number" min="0" step="0.001" value={draft.stockMinimo} onChange={e => set('stockMinimo', e.target.value)}/>
            <UnderlineInput label="Peso unitario" type="number" min="0" step="0.001" placeholder="0.000" value={draft.pesoUnitario} onChange={e => set('pesoUnitario', e.target.value)}/>
          </ModalFormSection>
        </div>
      </div>
    </RecordFormDialog>
  );
}
