import { useId, useState } from 'react';
import { money, parseDiscount, parseQuantity } from '../../components/comercial/calculoImportes';
import { importeDocumento } from '../../components/comercial/formatoDocumento';
import { ModalFormSection } from '../../components/forms/ModalFormSection';
import { RecordFormDialog } from '../../components/forms/RecordFormDialog';
import { UnderlineInput } from '../../components/forms/UnderlineInput';
import { UnderlineSelect } from '../../components/forms/UnderlineSelect';
import { QueryState } from '../../components/ui/QueryState';
import { useResource } from '../../hooks/useResource';
import { ventasService } from '../../services/ventasService';
import type { Comprobante, DocumentoResumen, MotivoNota, VentaResponse } from '../../types/ventas';
import { MovementProduct, MovementTable, tableNumber } from '../movimientos/MovimientoFields';
import { esMotivoCredito, motivosCredito, notaCreditoPayload, notaDebitoPayload, resumirAjustesNota, type AjusteNota } from './notaFormulario';
import { options } from './opciones';

const motiveLabels = {
  ANULACION_OPERACION: 'Anulación de la operación', CANCELACION_PARCIAL: 'Cancelación parcial',
  DESCUENTO: 'Descuento', DEVOLUCION: 'Devolución', CORRECCION_PRECIO: 'Corrección de precio',
} satisfies Record<MotivoNota, string>;

function NoteRow({ detail, currency, byQuantity, label, value, update, ajuste }: {
  detail: Comprobante['detalles'][number]; currency: Comprobante['moneda']; byQuantity: boolean; value: string; update: (value: string) => void;
  label: string; ajuste?: AjusteNota | null;
}) {
  const errorId = useId();
  const invalid = value !== '' && (byQuantity ? parseQuantity(value) : parseDiscount(value)) === null;
  const porCorreccion = ajuste !== undefined;
  const sinAfectacion = ajuste === null && !invalid;
  return <tr>
    <td className={`px-2 py-1.5 ${porCorreccion ? 'max-sm:[&>div]:min-w-0' : ''}`}>
      <MovementProduct name={detail.nombreProducto} code={detail.codigoProducto} unit={detail.unidadMedida}/>
    </td>
    <td className={`${tableNumber} whitespace-nowrap`}>{byQuantity ? detail.cantidad : importeDocumento(detail.total, currency)}</td>
    <td className={`${tableNumber} ${porCorreccion ? 'sm:w-28' : 'w-[32%]'}`}>
      <UnderlineInput type="number" min="0" step={byQuantity ? '0.001' : '0.01'} inputMode="decimal"
        className={`text-right tabular-nums ${porCorreccion ? 'min-w-12 sm:min-w-[82px]' : 'min-w-[82px]'}`}
        value={value} aria-label={`${label} de ${detail.nombreProducto}`} aria-invalid={invalid}
        aria-describedby={invalid || sinAfectacion ? errorId : undefined} onChange={e => update(e.target.value)}/>
      {invalid && <p id={errorId} className="mt-1 text-xs text-rose-700" role="status">Usa un valor válido de hasta {byQuantity ? 'tres' : 'dos'} decimales.</p>}
      {sinAfectacion && <p id={errorId} className="mt-1 text-xs text-rose-700" role="status">Afectación tributaria inválida en la factura.</p>}
    </td>
    {porCorreccion && <>
      <td className={`${tableNumber} whitespace-nowrap`}>{ajuste ? money(ajuste.igv) : '—'}</td>
      <td className={`${tableNumber} whitespace-nowrap font-semibold`}>{ajuste ? money(ajuste.total) : '—'}</td>
    </>}
  </tr>;
}

export function NotaForm({ venta, factura, credito, onClose, onSaved }: {
  venta: VentaResponse; factura: DocumentoResumen; credito: boolean; onClose: () => void; onSaved: () => void;
}) {
  const [motivoCredito, setMotivoCredito] = useState<MotivoNota>('CANCELACION_PARCIAL');
  const [observaciones, setObservaciones] = useState('');
  const [devolucionId, setDevolucionId] = useState('');
  const [valores, setValores] = useState<Record<string, string>>({});
  const fact = useResource<Comprobante>(`/api/comprobante/buscar/${encodeURIComponent(factura.id)}`);
  const invoice = fact.data;
  const motivo = credito ? motivoCredito : 'CORRECCION_PRECIO';
  const porCantidad = motivo === 'CANCELACION_PARCIAL' || motivo === 'DEVOLUCION';
  const porCorreccion = motivo === 'CORRECCION_PRECIO';
  const ajustes = invoice && porCorreccion ? resumirAjustesNota(invoice.detalles, valores) : null;
  const etiquetaAjuste = porCantidad ? 'Cantidad' : porCorreccion ? 'Ajuste sin IGV' : 'Monto del ajuste neto';
  const tipo = credito ? 'nota de crédito' : 'nota de débito';
  const dirty = (credito && motivoCredito !== 'CANCELACION_PARCIAL') || !!observaciones || !!devolucionId || Object.values(valores).some(Boolean);

  function save() {
    if (fact.loading || fact.error || !invoice) throw new Error('Carga la factura.');
    const draft = { facturaId: factura.id, observaciones, detalles: invoice.detalles, valores };
    return credito ? ventasService.emitirNotaCredito(notaCreditoPayload(draft, motivoCredito, devolucionId))
      : ventasService.emitirNotaDebito(notaDebitoPayload(draft));
  }

  const canSubmit = !!invoice && (motivo === 'ANULACION_OPERACION'
    || !!invoice.detalles.length && (motivo !== 'DEVOLUCION' || !!venta.devoluciones.length));

  return <RecordFormDialog compact maxWidth="3xl" guardNavigation title={`Nueva ${tipo}`} submitText={`Emitir ${tipo}`} showRequiredLegend={credito}
    dirty={dirty} onClose={onClose} onSaved={onSaved} onSave={save} canSubmit={canSubmit} dialogClassName={porCorreccion ? 'font-manrope' : undefined}>
    <ModalFormSection compact>
      <UnderlineInput label="Factura de origen" value={factura.numeroCompleto} readOnly/>
      {credito ? <UnderlineSelect required label="Motivo" value={motivo}
        options={motivosCredito.map(value => ({ value, label: motiveLabels[value] }))} onChange={e => {
          const value = e.target.value;
          if (!esMotivoCredito(value) || value === motivoCredito) return;
          setMotivoCredito(value);
          setValores({});
          setDevolucionId('');
        }}/>
        : <UnderlineInput label="Motivo" value={motiveLabels.CORRECCION_PRECIO} readOnly/>}
      {motivo === 'DEVOLUCION' && <UnderlineSelect required label="Devolución" value={devolucionId}
        options={options(venta.devoluciones, item => item.numeroCompleto)} onChange={e => setDevolucionId(e.target.value)}/>}
      {motivo === 'DEVOLUCION' && !venta.devoluciones.length && <p className="col-span-full text-xs text-slate-600">Esta venta no tiene devoluciones registradas.</p>}
    </ModalFormSection>
    <ModalFormSection compact columns={1} title={motivo === 'ANULACION_OPERACION' ? undefined : 'Productos afectados'}>
      <QueryState {...fact}/>
      {motivo === 'ANULACION_OPERACION' ? <p className="text-[13px] text-slate-600">Se anularán las cantidades pendientes según las reglas del backend.</p>
        : invoice && (invoice.detalles.length ? <MovementTable label="Productos afectados"
          className={porCorreccion ? 'max-sm:text-xs max-sm:[&_tr>*]:px-0.75' : undefined} headings={[
          { label: 'Producto' }, { label: porCantidad ? 'Facturada' : 'Importe original', numeric: true },
          { label: etiquetaAjuste, numeric: true },
          ...(ajustes ? [{ label: 'IGV', numeric: true }, { label: 'Total ajuste', numeric: true }] : []),
        ]} footer={ajustes && <tr><td colSpan={5} className="px-2 py-2 text-right font-semibold text-slate-700">
          Total {tipo}: <span className="whitespace-nowrap tabular-nums text-primary">{importeDocumento(ajustes.total, invoice.moneda)}</span>
        </td></tr>}>
          {invoice.detalles.map(item => <NoteRow key={item.id} detail={item} currency={invoice.moneda} byQuantity={porCantidad}
            label={etiquetaAjuste} value={valores[item.id] ?? ''} ajuste={ajustes?.lineas.get(item.id)}
            update={value => setValores(old => ({ ...old, [item.id]: value }))}/>)}
        </MovementTable> : <p className="text-[13px] text-slate-600">La factura no contiene productos.</p>)}
      <UnderlineInput label="Observaciones" value={observaciones} onChange={e => setObservaciones(e.target.value)}/>
    </ModalFormSection>
  </RecordFormDialog>;
}
