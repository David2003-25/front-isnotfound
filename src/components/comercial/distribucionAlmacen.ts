import { parseQuantity } from './calculoImportes.ts';
import type { Distribucion } from '../../types/compras';

export interface AlmacenDistribucion {
  id: string;
  label: string;
}

export function distributionAmounts(quantity: string, rows: readonly Distribucion[]) {
  const received = parseQuantity(quantity);
  const assigned = rows.reduce((sum, row) => sum + (parseQuantity(row.cantidad) ?? 0n), 0n);
  return { received, assigned, difference: received === null ? null : received - assigned };
}

export function validDistribution(quantity: string, rows: readonly Distribucion[], warehouses: readonly { id: string }[]) {
  const total = parseQuantity(quantity);
  if (total === null || total <= 0n || !rows.length) return false;

  const used = new Set<string>();
  let assigned = 0n;
  for (const row of rows) {
    const amount = parseQuantity(row.cantidad);
    if (amount === null || amount <= 0n || used.has(row.almacenId) || !warehouses.some(w => w.id === row.almacenId)) return false;
    used.add(row.almacenId);
    assigned += amount;
  }
  return assigned === total;
}
