import { fechaEnRango, hoyLima } from '../../utils/fechas.ts';

export { hoyLima, milisegundosHastaMedianocheLima } from '../../utils/fechas.ts';

export function vencimientoValido(value: string, now: Date = new Date()): boolean {
  return value === '' || fechaEnRango(value, { min: hoyLima(now) });
}
