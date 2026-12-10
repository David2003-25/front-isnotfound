interface ModuloAsignado { id: string }

export function puedeDelegar(actor: readonly ModuloAsignado[], destino: readonly ModuloAsignado[]) {
  const propios = new Set(actor.map(modulo => modulo.id));
  return destino.every(modulo => propios.has(modulo.id));
}

export function abarcaCatalogo(modulos: readonly ModuloAsignado[], catalogo: readonly ModuloAsignado[]) {
  return catalogo.length > 0 && puedeDelegar(modulos, catalogo);
}
