import { tipoAfectacionHistorica } from '../../components/comercial/afectacionIgv.ts';
import { calculateLineTax, parseDiscount, parseQuantity } from '../../components/comercial/calculoImportes.ts';
import type { Comprobante, MotivoNota, NotaCreditoRequest, NotaDebitoRequest } from '../../types/ventas';

export const motivosCredito = [
  'ANULACION_OPERACION', 'CANCELACION_PARCIAL', 'DESCUENTO', 'DEVOLUCION', 'CORRECCION_PRECIO',
] satisfies readonly MotivoNota[];

export function esMotivoCredito(value: unknown): value is MotivoNota {
  return motivosCredito.some(motivo => motivo === value);
}

export interface AjusteNota {
  igv: bigint;
  total: bigint;
}

function calcularAjusteNota(valor: string, tipoAfeccion: unknown): AjusteNota | null {
  const neto = valor === '' ? 0n : parseDiscount(valor);
  if (neto === null) return null;
  if (neto === 0n) return { igv: 0n, total: 0n };

  const afectacion = tipoAfectacionHistorica(tipoAfeccion);
  if (!afectacion) return null;
  const igv = calculateLineTax(neto, afectacion);
  return { igv, total: neto + igv };
}

export function resumirAjustesNota(
  detalles: readonly Pick<Comprobante['detalles'][number], 'id' | 'tipoAfeccion'>[],
  valores: Readonly<Record<string, string>>,
) {
  const lineas = new Map<string, AjusteNota | null>();
  let total: bigint | null = 0n;
  for (const { id, tipoAfeccion } of detalles) {
    const ajuste = calcularAjusteNota(valores[id] ?? '', tipoAfeccion);
    lineas.set(id, ajuste);
    if (total !== null) total = ajuste ? total + ajuste.total : null;
  }
  return { lineas, total };
}

interface NotaDraft {
  facturaId: string;
  observaciones: string;
  detalles: readonly { id: string; nombreProducto: string }[];
  valores: Readonly<Record<string, string>>;
}

function detallesSeleccionados(draft: NotaDraft, porCantidad: boolean) {
  const detalles = [];
  const parse = porCantidad ? parseQuantity : parseDiscount;
  for (const { id, nombreProducto } of draft.detalles) {
    const value = draft.valores[id];
    if (value === undefined || value === '') continue;
    const amount = parse(value);
    if (amount === null) throw new Error(`Revisa ${porCantidad ? 'la cantidad' : 'el monto de ajuste'} de ${nombreProducto}.`);
    if (amount > 0n) detalles.push({ detalleFacturaId: id, value });
  }
  if (!detalles.length) throw new Error('Ingresa al menos un detalle.');
  return detalles;
}

export function notaCreditoPayload(draft: NotaDraft, motivo: unknown, devolucionId: string): NotaCreditoRequest {
  if (!esMotivoCredito(motivo)) throw new Error('Motivo no válido para nota de crédito.');
  const base = { facturaId: draft.facturaId, observaciones: draft.observaciones || null };
  if (motivo === 'ANULACION_OPERACION') return { ...base, motivo, detalles: [] };
  if (motivo === 'DEVOLUCION' && !devolucionId) throw new Error('Selecciona una devolución.');
  if (motivo === 'DEVOLUCION' || motivo === 'CANCELACION_PARCIAL') {
    const detalles = detallesSeleccionados(draft, true).map(({ detalleFacturaId, value }) => ({ detalleFacturaId, cantidad: value }));
    return motivo === 'DEVOLUCION' ? { ...base, motivo, devolucionId, detalles } : { ...base, motivo, detalles };
  }
  return { ...base, motivo, detalles: ajustesMonetarios(draft) };
}

function ajustesMonetarios(draft: NotaDraft) {
  return detallesSeleccionados(draft, false).map(({ detalleFacturaId, value }) => ({ detalleFacturaId, montoAjuste: value }));
}

export function notaDebitoPayload(draft: NotaDraft): NotaDebitoRequest {
  return {
    facturaId: draft.facturaId, observaciones: draft.observaciones || null,
    motivo: 'CORRECCION_PRECIO', detalles: ajustesMonetarios(draft),
  };
}
