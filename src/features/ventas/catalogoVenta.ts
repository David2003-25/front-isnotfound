import { codigoAfectacionIgv, esAfectacionIgv } from '../../components/comercial/afectacionIgv.ts';
import { parseQuantity } from '../../components/comercial/calculoImportes.ts';
import type { Producto, TipoAfectacionIgv } from '../../types/catalogo';
import type { ItemVenta, ProformaResponse } from '../../types/ventas';

type ProductoCatalogo = Pick<Producto, 'id' | 'nombre' | 'tipoAfectacionIgv'>;
type DetalleHistorico = Pick<ProformaResponse['detalles'][number], 'productoId' | 'tipoAfeccion'>;

export function esCatalogoVenta(data: unknown): data is Producto[] {
  return Array.isArray(data) && data.every((product: unknown) =>
    typeof product === 'object' && product !== null && 'id' in product && typeof product.id === 'string',
  );
}

export function resolveCatalogoVenta<T extends ProductoCatalogo>(
  items: readonly ItemVenta[],
  catalogo: readonly T[] | null,
  detallesHistoricos: readonly DetalleHistorico[],
) {
  if (!catalogo) return { error: 'El catálogo de productos no está disponible. Vuelve a cargarlo.' };

  const products = new Map(catalogo.map(product => [product.id, product]));
  const lines: (ItemVenta & { product: T; tipoAfectacionIgv: TipoAfectacionIgv })[] = [];

  for (const item of items) {
    const product = products.get(item.productoId);
    if (!product) {
      return { error: `${item.nombre} no está en el catálogo activo. Vuelve a cargar el catálogo o quita el producto.` };
    }
    if (!esAfectacionIgv(product.tipoAfectacionIgv)) {
      return { error: `${product.nombre} tiene una afectación tributaria inválida. Corrígela en Productos y vuelve a cargar el catálogo.` };
    }
    const codigoActual = codigoAfectacionIgv(product.tipoAfectacionIgv);
    if (detallesHistoricos.some(d => d.productoId === item.productoId && d.tipoAfeccion !== codigoActual)) {
      return { error: `La afectación tributaria de ${product.nombre} difiere de la proforma. Usa una proforma actualizada o quita el producto de la venta.` };
    }
    lines.push({ ...item, product, tipoAfectacionIgv: product.tipoAfectacionIgv });
  }
  return { lines };
}

export function productoSinStock(lines: readonly { cantidad: string; product: Pick<Producto, 'id' | 'nombre' | 'stockDisponible'> }[]) {
  const cantidades = new Map<string, bigint>();
  for (const { cantidad, product } of lines) {
    const solicitada = parseQuantity(cantidad);
    if (solicitada === null) continue;

    const acumulada = (cantidades.get(product.id) ?? 0n) + solicitada;
    const disponible = parseQuantity(String(product.stockDisponible));
    if (disponible === null || acumulada > disponible) return product.nombre;
    cantidades.set(product.id, acumulada);
  }
}
