const formatoLima = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Lima', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23',
});

function partesEnLima(now: Date) {
  const parts = formatoLima.formatToParts(now);
  return (type: Intl.DateTimeFormatPartTypes) => parts.find(part => part.type === type)?.value ?? '';
}

export function hoyLima(now: Date = new Date()): string {
  const get = partesEnLima(now);
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function milisegundosHastaMedianocheLima(now: Date): number {
  const get = partesEnLima(now);
  const segundos = Number(get('hour')) * 3600 + Number(get('minute')) * 60 + Number(get('second'));
  return (86_400 - segundos) * 1000 - now.getUTCMilliseconds();
}

const primeraFecha = '0001-01-01';
const ultimaFecha = '9999-12-31';
const diaUtc = (iso: string) => new Date(`${iso}T00:00:00Z`);

export function esFechaIso(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value < primeraFecha) return false;
  const date = diaUtc(value);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

export function fechaVisible(iso: string) {
  return esFechaIso(iso) ? iso.split('-').reverse().join('/') : '';
}

export function fechaDesdeTexto(text: string) {
  const value = text.trim();
  if (esFechaIso(value)) return value;
  const parts = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(value) ?? /^(\d{2})(\d{2})(\d{4})$/.exec(value);
  if (!parts) return null;
  const [, day, month, year] = parts;
  const iso = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return esFechaIso(iso) ? iso : null;
}

export interface LimitesFecha {
  min?: string;
  max?: string;
}

export function fechaEnRango(iso: string, { min = primeraFecha, max = ultimaFecha }: LimitesFecha) {
  return esFechaIso(iso) && iso >= min && iso <= max;
}

export function acotarFecha(iso: string, { min = primeraFecha, max = ultimaFecha }: LimitesFecha) {
  return iso < min ? min : iso > max ? max : iso;
}

function isoAcotada(date: Date) {
  if (date.getUTCFullYear() < 1) return primeraFecha;
  if (date.getUTCFullYear() > 9999) return ultimaFecha;
  return date.toISOString().slice(0, 10);
}

export function sumarDias(iso: string, days: number) {
  const date = diaUtc(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return isoAcotada(date);
}

export function finDeMes(iso: string) {
  const date = diaUtc(iso);
  date.setUTCMonth(date.getUTCMonth() + 1, 0);
  return isoAcotada(date);
}

export function sumarMeses(iso: string, months: number) {
  const date = diaUtc(iso);
  const day = date.getUTCDate();
  date.setUTCMonth(date.getUTCMonth() + months + 1, 0);
  date.setUTCDate(Math.min(day, date.getUTCDate()));
  return isoAcotada(date);
}

export const inicioDeMes = (iso: string) => `${iso.slice(0, 7)}-01`;
export const indiceDiaSemana = (iso: string) => (diaUtc(iso).getUTCDay() + 6) % 7;

export function fechaConTecla(iso: string, key: string, shift: boolean) {
  switch (key) {
    case 'ArrowLeft': return sumarDias(iso, -1);
    case 'ArrowRight': return sumarDias(iso, 1);
    case 'ArrowUp': return sumarDias(iso, -7);
    case 'ArrowDown': return sumarDias(iso, 7);
    case 'Home': return sumarDias(iso, -indiceDiaSemana(iso));
    case 'End': return sumarDias(iso, 6 - indiceDiaSemana(iso));
    case 'PageUp': return sumarMeses(iso, shift ? -12 : -1);
    case 'PageDown': return sumarMeses(iso, shift ? 12 : 1);
    default: return null;
  }
}

export function semanasDelMes(iso: string) {
  const first = inicioDeMes(iso);
  const offset = indiceDiaSemana(first);
  const total = Number(finDeMes(iso).slice(-2));
  return Array.from({ length: Math.ceil((offset + total) / 7) }, (_, week) =>
    Array.from({ length: 7 }, (_, index) => {
      const day = week * 7 + index + 1 - offset;
      return day >= 1 && day <= total ? `${iso.slice(0, 7)}-${String(day).padStart(2, '0')}` : null;
    }),
  );
}

const formatoMes = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', month: 'long', year: 'numeric' });
const formatoDia = new Intl.DateTimeFormat('es-PE', { timeZone: 'UTC', dateStyle: 'full' });
export const etiquetaMes = (iso: string) => formatoMes.format(diaUtc(iso));
export const etiquetaDia = (iso: string) => formatoDia.format(diaUtc(iso));
