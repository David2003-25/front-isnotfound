import { esAfectacionIgv } from '../../components/comercial/afectacionIgv.ts';
import type { ActualizarProductoRequest, CrearProductoRequest, Producto } from '../../types/catalogo';

export function initialProductValues(row: Producto | null) {
  return {
    codigoProducto: row?.codigoProducto ?? '',
    nombre: row?.nombre ?? '',
    categoriaId: String(row?.categoriaId ?? ''),
    unidadMedidaId: String(row?.unidadMedidaId ?? ''),
    pesoUnitario: String(row?.pesoUnitario ?? ''),
    precioUnitarioVenta: String(row?.precioUnitarioVenta ?? ''),
    stockMinimo: String(row?.stockMinimo ?? 0),
    tipoAfectacionIgv: esAfectacionIgv(row?.tipoAfectacionIgv) ? row.tipoAfectacionIgv : '',
  };
}

export function productPayload(draft: ReturnType<typeof initialProductValues>, row: Producto | null):
  CrearProductoRequest | ActualizarProductoRequest {
  const nombre = draft.nombre.trim();
  const codigoProducto = draft.codigoProducto.trim();
  if (!nombre || !codigoProducto || !draft.categoriaId || !draft.unidadMedidaId) {
    throw new Error('Completa los campos obligatorios.');
  }
  if (!esAfectacionIgv(draft.tipoAfectacionIgv)) {
    throw new Error('Selecciona una afectación tributaria válida.');
  }
  const fields = {
    nombre,
    categoriaId: Number(draft.categoriaId),
    pesoUnitario: draft.pesoUnitario || null,
    precioUnitarioVenta: draft.precioUnitarioVenta || null,
    stockMinimo: draft.stockMinimo || '0',
    tipoAfectacionIgv: draft.tipoAfectacionIgv,
  };
  return row
    ? { ...fields, id: row.id }
    : { ...fields, codigoProducto, unidadMedidaId: Number(draft.unidadMedidaId) };
}
