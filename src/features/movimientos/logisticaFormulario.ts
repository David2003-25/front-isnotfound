import type { OpcionAlmacen } from '../../types/compras';
import type { DetalleLogistica, DetalleVentaLogistica, Gre, StockLocal } from '../../types/logistica';
import { esRucValido } from '../../utils/identificadores.ts';

export const warehouseLabel = (warehouse: OpcionAlmacen) => `${warehouse.codigo} — ${warehouse.sucursalNombre}`;
export const hasQuantity = (quantities: Record<string, string>) => Object.values(quantities).some(value => value !== '');

export interface MovementRow { id: string; name: string; code?: string; unit?: string; limit: number }

export function movementRows(details: readonly DetalleVentaLogistica[], limit: 'pendiente' | 'devolvible'): MovementRow[] {
  return details.filter(row => row[limit] > 0).map(row => ({
    id: row.detalleVentaId, name: row.nombreProducto, code: row.codigoProducto, unit: row.unidadBase, limit: row[limit],
  }));
}

export const transportFields = {
  PUBLICO: [['transportistaRuc', 'RUC transportista'], ['transportistaRazonSocial', 'Razón social transportista']],
  PRIVADO: [['placaVehiculo', 'Placa'], ['conductorDni', 'DNI conductor'], ['conductorNombre', 'Nombre conductor'], ['conductorLicencia', 'Licencia']],
} as const;

export type TransportMode = keyof typeof transportFields;
type TransportField = typeof transportFields[TransportMode][number][0];
export type TransportValues = Partial<Record<TransportField, string>>;
type TransportPayload = { modalidadTransporte: TransportMode } & Partial<Record<TransportField, string | null>>;

export function validarTransporte(mode: TransportMode, values: TransportValues) {
  if (mode === 'PUBLICO' && !esRucValido(values.transportistaRuc ?? '')) {
    throw new Error('El RUC del transportista debe tener exactamente 11 dígitos.');
  }
  if (mode === 'PRIVADO' && !/^[0-9]{8,15}$/.test(values.conductorDni ?? '')) {
    throw new Error('El DNI del conductor debe tener entre 8 y 15 dígitos.');
  }
  if (transportFields[mode].some(([key]) => !values[key]?.trim())) {
    throw new Error('Completa los datos obligatorios del transporte.');
  }
}

export function transportPayload(mode: TransportMode, values: TransportValues): TransportPayload {
  const payload: TransportPayload = { modalidadTransporte: mode };
  for (const [key] of transportFields[mode]) {
    payload[key] = values[key] || null;
  }
  return payload;
}

function thousandths(value: string | number) {
  const parts = /^(\d+)(?:\.(\d{1,3}))?$/.exec(String(value));
  return parts ? BigInt(parts[1]) * 1000n + BigInt((parts[2] ?? '').padEnd(3, '0')) : null;
}

export function physicalEligible(stock: StockLocal) {
  const physical = thousandths(stock.stockFisico) ?? 0n;
  const review = thousandths(stock.stockRevision) ?? 0n;
  return Math.max(0, Number(physical - review) / 1000);
}

export function quantityError(value: string, limit: number, optional = false) {
  if (!value) return optional ? '' : 'Ingresa una cantidad.';
  const qty = thousandths(value);
  if (qty === null || (!optional && qty === 0n)) return 'Ingresa una cantidad válida con hasta tres decimales.';
  const available = thousandths(limit);
  if (available === null || qty > available) return `Máximo: ${limit}.`;
  return '';
}

export function collectQuantities<K extends 'detalleVentaId' | 'productoId'>(rows: readonly MovementRow[], values: Readonly<Record<string, string>>, key: K, optional = true) {
  const details = [];
  for (const row of rows) {
    const cantidad = values[row.id] ?? '';
    const error = quantityError(cantidad, row.limit, optional);
    if (error) throw new Error(`${row.name}. ${error}`);
    if (thousandths(cantidad)) details.push({ [key]: row.id, cantidad });
  }
  if (!details.length) throw new Error('Ingresa la cantidad de al menos un producto.');
  return details;
}

export function changeSale(saleId: string): { saleId: string; quantities: Record<string, string>; address?: string; ubigeo?: string } {
  return { saleId, quantities: {} };
}

export function changeWarehouse(nextOrigin: string, destination: string): { origin: string; destination: string; quantities: Record<string, string> } {
  return { origin: nextOrigin, destination: nextOrigin === destination ? '' : destination, quantities: {} };
}

export function salesFromGuides(guides: readonly Gre[]) {
  return [...new Map(guides.flatMap(guide => guide.ventaId ? [[guide.ventaId, {
    id: guide.ventaId, label: `${guide.numeroCompleto} — ${guide.destinatarioRazonSocial}`,
  }]] as const : [])).values()];
}

export type EvaluationValues = { apta: string; baja: string; obs: string };
export const emptyEvaluation: EvaluationValues = { apta: '', baja: '', obs: '' };

export function evaluationError(row: DetalleLogistica, values: EvaluationValues) {
  if (!values.apta && !values.baja) return '';
  const apt = thousandths(values.apta);
  const discarded = thousandths(values.baja);
  if (apt === null || discarded === null || apt + discarded !== thousandths(row.cantidadRecibida ?? 0)) {
    return 'Apta + baja debe ser igual a la cantidad recibida. Usa hasta tres decimales.';
  }
  return '';
}

export function evaluationPayload(rows: readonly DetalleLogistica[], values: Readonly<Record<string, EvaluationValues>>) {
  const detalles = [];
  for (const row of rows) {
    const entry = values[row.id];
    if (row.fechaEvaluacion || !entry || (!entry.apta && !entry.baja)) continue;
    const error = evaluationError(row, entry);
    if (error) throw new Error(`${row.nombreProducto}. ${error}`);
    detalles.push({ detalleDevolucionId: row.id, cantidadApta: entry.apta, cantidadBaja: entry.baja, observacion: entry.obs || null });
  }
  if (!detalles.length) throw new Error('Evalúa al menos un detalle.');
  return { detalles };
}
