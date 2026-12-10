export const esRucValido = (valor: string) => /^[0-9]{11}$/.test(valor);

export function validarIdentificador(valor: string, max: number, label: string) {
  if (!valor.trim() || valor.length > max) {
    throw new Error(`${label} debe contener entre 1 y ${max} caracteres.`);
  }
  return valor;
}

export const codigoComercial = (valor: string) => validarIdentificador(valor.trim().toUpperCase(), 8, 'El código');

export function camposModificados<T extends object>(antes: Partial<T>, despues: T): Partial<T> {
  const cambios: Partial<T> = {};
  for (const campo of Object.keys(despues) as (keyof T)[]) {
    if (despues[campo] !== antes[campo]) cambios[campo] = despues[campo];
  }
  return cambios;
}
