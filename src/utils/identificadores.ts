export const esRucValido = (valor: string) => /^[0-9]{11}$/.test(valor);
export const esUbigeoValido = (valor: string) => /^[0-9]{6}$/.test(valor);
export const soloDigitos = (valor: string, max: number) => valor.replace(/[^0-9]/g, '').slice(0, max);

export function pegarDigitos(valor: string, texto: string, inicio: number, fin: number, max: number) {
  const previo = soloDigitos(valor.slice(0, inicio), max);
  const siguiente = soloDigitos(valor.slice(fin), max - previo.length);
  const pegado = soloDigitos(texto, max - previo.length - siguiente.length);
  return { valor: previo + pegado + siguiente, caret: previo.length + pegado.length };
}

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
