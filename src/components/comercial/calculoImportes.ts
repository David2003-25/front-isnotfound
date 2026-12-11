import { esAfectacionIgv, porcentajeIgv } from './afectacionIgv.ts';
import type { TipoAfectacionIgv } from '../../types/catalogo';
import type { ImportesLineaRequest } from '../../types/comercial';

function decimal(value: string, scale: number, digits: number): bigint | null {
  if (!/^\d+(\.\d+)?$/.test(value)) return null;

  const [integer, fraction = ''] = value.split('.');
  const significantInteger = integer.replace(/^0+/, '');
  if (fraction.length > scale || significantInteger.length > digits) return null;

  return BigInt(significantInteger || '0') * 10n ** BigInt(scale)
    + BigInt(fraction.padEnd(scale, '0'));
}

export const parseQuantity = (value: string) => decimal(value, 3, 15);
export const parseUnitPrice = (value: string) => decimal(value, 4, 14);
export const parseDiscount = (value: string) => decimal(value, 2, 16);

const round = (value: bigint, divisor: bigint) => (value + divisor / 2n) / divisor;

export function calculateLineTax(net: bigint, tipoAfectacionIgv: TipoAfectacionIgv) {
  return round(net * porcentajeIgv(tipoAfectacionIgv), 100n);
}

export interface NetTotals {
  subtotal: bigint;
  descuentos: bigint;
  total: bigint;
}

export interface TaxTotals extends NetTotals {
  igv: bigint;
}

export function calculateNetLine(item: ImportesLineaRequest): NetTotals | null {
  const quantity = parseQuantity(item.cantidad);
  const price = parseUnitPrice(item.precioUnitario);
  const discount = item.descuento === null ? 0n : parseDiscount(item.descuento);
  if (quantity === null || quantity <= 0n || price === null || discount === null) return null;

  const bruto = round(quantity * price, 100000n);
  if (discount > bruto) return null;

  return { subtotal: bruto, descuentos: discount, total: bruto - discount };
}

export function calculateNetTotals(items: readonly ImportesLineaRequest[]): NetTotals | null {
  const totals = { subtotal: 0n, descuentos: 0n, total: 0n };
  for (const item of items) {
    const line = calculateNetLine(item);
    if (!line) return null;

    totals.subtotal += line.subtotal;
    totals.descuentos += line.descuentos;
    totals.total += line.total;
  }
  return totals;
}

export function calculateTaxTotals(
  items: readonly (ImportesLineaRequest & { tipoAfectacionIgv: unknown })[],
): TaxTotals | null {
  const totals = { subtotal: 0n, descuentos: 0n, igv: 0n, total: 0n };
  for (const item of items) {
    const line = calculateNetLine(item);
    if (!line || !esAfectacionIgv(item.tipoAfectacionIgv)) return null;

    const igv = calculateLineTax(line.total, item.tipoAfectacionIgv);
    totals.subtotal += line.subtotal;
    totals.descuentos += line.descuentos;
    totals.igv += igv;
    totals.total += line.total + igv;
  }
  return totals;
}

export const money = (amount: bigint) =>
  `${amount / 100n}.${(amount % 100n).toString().padStart(2, '0')}`;
