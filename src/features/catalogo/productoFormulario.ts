import { esAfectacionIgv } from '../../components/comercial/afectacionIgv.ts';
import { codigoComercial } from '../../utils/identificadores.ts';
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
  if (!nombre || !draft.codigoProducto.trim() || !draft.categoriaId || !draft.unidadMedidaId) {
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
  if (!row) return { ...fields, codigoProducto: codigoComercial(draft.codigoProducto), unidadMedidaId: Number(draft.unidadMedidaId) };

  const initial = initialProductValues(row);
  return {
    id: row.id,
    ...(draft.codigoProducto !== initial.codigoProducto ? { codigoProducto: codigoComercial(draft.codigoProducto) } : {}),
    ...(nombre !== initial.nombre ? { nombre } : {}),
    ...(draft.categoriaId !== initial.categoriaId ? { categoriaId: fields.categoriaId } : {}),
    ...(draft.pesoUnitario !== initial.pesoUnitario ? { pesoUnitario: fields.pesoUnitario } : {}),
    ...(draft.precioUnitarioVenta !== initial.precioUnitarioVenta ? { precioUnitarioVenta: fields.precioUnitarioVenta } : {}),
    ...(draft.stockMinimo !== initial.stockMinimo ? { stockMinimo: fields.stockMinimo } : {}),
    ...(draft.tipoAfectacionIgv !== initial.tipoAfectacionIgv ? { tipoAfectacionIgv: fields.tipoAfectacionIgv } : {}),
  };
}
