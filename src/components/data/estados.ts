type Tone = 'green' | 'gray' | 'blue' | 'red' | 'amber';
type State = { label: string; tone: Tone };

const states = {
  proforma: {
    VIGENTE: { label: 'Vigente', tone: 'blue' }, ATENDIDA: { label: 'Atendida', tone: 'green' },
    VENCIDA: { label: 'Vencida', tone: 'gray' }, CANCELADA: { label: 'Cancelada', tone: 'red' },
  },
  venta: {
    PENDIENTE_DESPACHO: { label: 'Pendiente de despacho', tone: 'amber' },
    DESPACHO_PARCIAL: { label: 'Despacho parcial', tone: 'amber' },
    DESPACHADA: { label: 'Despachada', tone: 'green' },
    CERRADA_CON_CANCELACION: { label: 'Cerrada con cancelación', tone: 'red' },
    CANCELADA: { label: 'Cancelada', tone: 'red' },
  },
  pedido: {
    REGISTRADO: { label: 'Pendiente', tone: 'amber' }, ATENDIDO: { label: 'Atendido', tone: 'green' },
    CANCELADO: { label: 'Cancelado', tone: 'red' },
  },
  devolucion: {
    PENDIENTE_EVALUACION: { label: 'Pendiente de evaluación', tone: 'amber' },
    EVALUACION_PARCIAL: { label: 'Evaluación parcial', tone: 'amber' },
    EVALUADA: { label: 'Evaluada', tone: 'green' },
  },
} satisfies Record<string, Record<string, State>>;

export type DominioEstado = keyof typeof states;
export const estadosDelDominio = (domain: DominioEstado) => Object.keys(states[domain]);

export function etiquetaCodigo(value?: string | null) {
  const code = value?.trim();
  if (!code) return '—';
  if (!/^[A-ZÁÉÍÓÚÑ0-9_]+$/.test(code)) return code;
  const text = code.replace(/_/g, ' ').toLocaleLowerCase('es');
  return text.charAt(0).toLocaleUpperCase('es') + text.slice(1);
}

export function presentacionEstado(domain: DominioEstado, code?: string | null): State {
  const values: Record<string, State> = states[domain];
  return code && Object.hasOwn(values, code) ? values[code] : { label: etiquetaCodigo(code), tone: 'gray' };
}

export const etiquetaMotivoGre = (motivo: string) => motivo === 'TRASLADO_INTERNO' ? 'Traslado interno' : etiquetaCodigo(motivo);
export const etiquetaTransporte = (modo: string) => modo === 'PUBLICO' ? 'Público' : etiquetaCodigo(modo);
