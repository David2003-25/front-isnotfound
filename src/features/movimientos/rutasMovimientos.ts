export const movementCreationPaths = {
  gre: '/movimientos/gre/nueva',
  traslado: '/movimientos/traslados/nuevo',
  devolucion: '/movimientos/devoluciones/nueva',
} as const;

export function greFromSale(ventaId: string) {
  return `${movementCreationPaths.gre}?venta=${encodeURIComponent(ventaId)}`;
}
