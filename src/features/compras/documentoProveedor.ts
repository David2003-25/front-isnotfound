export const tiposDocumentoProveedor = [
  { value: 'RUC', label: 'RUC' },
  { value: 'TAX_ID', label: 'Tax ID' },
  { value: 'OTRO', label: 'Otro documento' },
] as const;

export function esTipoDocumentoProveedor(value: string) {
  return tiposDocumentoProveedor.some(tipo => tipo.value === value);
}
