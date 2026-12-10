import { money } from './calculoImportes.ts';
import type { Moneda } from '../../types/comercial';

const symbol = (moneda: Moneda) => moneda === 'PEN' ? 'S/' : 'US$';
export const opcionesMoneda = [
  { value: 'PEN', label: 'Soles (PEN)' },
  { value: 'USD', label: 'Dólares (USD)' },
];
export const nombreMoneda = (moneda: Moneda) => moneda === 'PEN' ? 'Soles (PEN)' : 'Dólares (USD)';

export function importeDocumento(value: number | bigint | null, moneda: Moneda) {
  if (value === null) return '—';
  return `${symbol(moneda)} ${typeof value === 'bigint' ? money(value) : value.toFixed(2)}`;
}

export function precioDocumento(value: number, moneda: Moneda) {
  return `${symbol(moneda)} ${value.toFixed(4).replace(/(\.\d{2,}?)0+$/, '$1')}`;
}

export function fechaDocumento(value: string | null) {
  return value ? value.slice(0, 10).split('-').reverse().join('/') : 'No especificada';
}

export function cantidadDistribuida(value: bigint) {
  const magnitude = value < 0n ? -value : value;
  const fraction = (magnitude % 1000n).toString().padStart(3, '0').replace(/0+$/, '');
  return `${value < 0n ? '-' : ''}${magnitude / 1000n}${fraction ? `.${fraction}` : ''}`;
}
