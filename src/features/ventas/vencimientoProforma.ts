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

export function vencimientoValido(value: string, now: Date = new Date()): boolean {
  if (value === '') return true;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value && value >= hoyLima(now);
}
