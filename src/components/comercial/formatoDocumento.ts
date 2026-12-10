import { money } from './calculoImportes.ts';
import { fechaVisible } from '../../utils/fechas.ts';

const symbol = (moneda: string) => moneda === 'PEN' ? 'S/' : moneda === 'USD' ? 'US$' : moneda;
const decimal = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const price = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const quantity = new Intl.NumberFormat('en-US', { maximumFractionDigits: 3 });
const formatLima = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'America/Lima', day: '2-digit', month: '2-digit', year: 'numeric',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});
export const opcionesMoneda = [
  { value: 'PEN', label: 'Soles (PEN)' },
  { value: 'USD', label: 'Dólares (USD)' },
];
export const nombreMoneda = (moneda: string | null | undefined) => opcionesMoneda.find(option => option.value === moneda)?.label ?? (moneda || '—');

export function importeDocumento(value?: number | bigint | null, moneda?: string | null) {
  if (!moneda || value == null || (typeof value === 'number' && !Number.isFinite(value))) return '—';
  const text = typeof value === 'bigint'
    ? (value < 0n ? '-' : '') + money(value < 0n ? -value : value).replace(/\B(?=(\d{3})+\.)/g, ',')
    : decimal.format(value);
  return `${symbol(moneda)} ${text}`;
}

export function precioDocumento(value: number | null | undefined, moneda: string | null | undefined) {
  return moneda && typeof value === 'number' && Number.isFinite(value) ? `${symbol(moneda)} ${price.format(value)}` : '—';
}

export function cantidadDocumento(value: number | null | undefined) {
  return typeof value === 'number' && Number.isFinite(value) ? quantity.format(value) : '—';
}

export function partesFechaDocumento(value?: string | null) {
  const parts = /^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?)?$/.exec(value ?? '');
  if (!parts) return null;
  const [, iso, hour, minute, second = '00', zone] = parts;
  const date = fechaVisible(iso);
  if (!date) return null;
  if (!hour) return { date, time: '' };
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
  // Los LocalDateTime de la API ya representan hora civil de Lima.
  if (!zone) return { date, time: `${hour}:${minute}:${second}` };
  const instant = new Date(`${iso}T${hour}:${minute}:${second}${zone}`);
  if (!Number.isFinite(instant.getTime())) return null;
  const lima = formatLima.formatToParts(instant);
  const get = (type: Intl.DateTimeFormatPartTypes) => lima.find(part => part.type === type)?.value;
  return { date: `${get('day')}/${get('month')}/${get('year')}`, time: `${get('hour')}:${get('minute')}:${get('second')}` };
}

export function fechaDocumento(value: string | null | undefined, fallback = 'No especificada') {
  return partesFechaDocumento(value)?.date ?? fallback;
}

export function fechaHoraDocumento(value: string | null | undefined) {
  const parts = partesFechaDocumento(value);
  return parts ? [parts.date, parts.time.slice(0, 5)].filter(Boolean).join(' · ') : '—';
}

export function cantidadDistribuida(value: bigint) {
  const magnitude = value < 0n ? -value : value;
  const fraction = (magnitude % 1000n).toString().padStart(3, '0').replace(/0+$/, '');
  return `${value < 0n ? '-' : ''}${magnitude / 1000n}${fraction ? `.${fraction}` : ''}`;
}
