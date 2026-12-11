import type { TipoAfectacionIgv, TipoAfeccion } from '../../types/catalogo';

const afectaciones = {
  GRAVADO: { codigo: '10', etiqueta: 'Gravado (18% IGV)', porcentaje: 18n },
  EXONERADO: { codigo: '20', etiqueta: 'Exonerado (0% IGV)', porcentaje: 0n },
  INAFECTO: { codigo: '30', etiqueta: 'Inafecto (0% IGV)', porcentaje: 0n },
} satisfies Record<TipoAfectacionIgv, { codigo: TipoAfeccion; etiqueta: string; porcentaje: bigint }>;

export function esAfectacionIgv(value: unknown): value is TipoAfectacionIgv {
  return typeof value === 'string' && Object.hasOwn(afectaciones, value);
}

export const opcionesAfectacionIgv = Object.keys(afectaciones)
  .filter(esAfectacionIgv)
  .map(value => ({ value, label: afectaciones[value].etiqueta }));

export const etiquetaAfectacionIgv = (value: unknown) =>
  esAfectacionIgv(value) ? afectaciones[value].etiqueta : 'Afectación tributaria inválida';

export const codigoAfectacionIgv = (value: TipoAfectacionIgv) => afectaciones[value].codigo;
export const porcentajeIgv = (value: TipoAfectacionIgv) => afectaciones[value].porcentaje;

const tipoPorCodigo = (codigo: unknown) => opcionesAfectacionIgv.find(option => codigoAfectacionIgv(option.value) === codigo)?.value;

export function tipoAfectacionHistorica(codigo: unknown): TipoAfectacionIgv | undefined {
  if (typeof codigo !== 'string') return undefined;
  const normalizado = codigo.trim().toUpperCase();
  if (esAfectacionIgv(normalizado)) return normalizado;
  if (normalizado === 'NO_GRAVADO') return 'INAFECTO';
  return tipoPorCodigo(normalizado);
}

export function etiquetaAfeccionHistorica(codigo: unknown) {
  const value = tipoPorCodigo(codigo);
  return value ? afectaciones[value].etiqueta : `Código tributario inválido (${typeof codigo === 'string' && codigo ? codigo : 'ausente'})`;
}
