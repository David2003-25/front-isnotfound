export const tiposDocumentoProveedor = [
  { value: 'RUC', label: 'RUC' },
  { value: 'TAX_ID', label: 'Tax ID' },
  { value: 'OTRO', label: 'Otro documento' },
] as const;

export function esTipoDocumentoProveedor(value: string) {
  return tiposDocumentoProveedor.some(tipo => tipo.value === value);
}
import { esRucValido, validarIdentificador } from '../../utils/identificadores.ts';


export const esTipoRuc = (tipo: string | null) => tipo?.trim().toUpperCase() === 'RUC';

export function validarDocumentoProveedor(tipo: string | null, numero: string) {
  if (!tipo?.trim()) throw new Error('El proveedor debe tener un tipo de documento para validar su número.');
  const documento = numero.trim();
  if (esTipoRuc(tipo)) {
    if (!esRucValido(documento)) throw new Error('El RUC debe contener exactamente 11 dígitos.');
    return documento;
  }
  return validarIdentificador(documento, 20, 'El número de documento');
}
