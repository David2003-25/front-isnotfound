import type { ImportesLineaRequest } from '../types/comercial';
import type {
  ItemPedidoRequest, RegistrarCompraRequest, RegistrarPedidoRequest,
} from '../types/compras';
import type {
  CrearProformaRequest, ItemVentaRequest, RegistrarVentaRequest,
} from '../types/ventas';

function importesLinea(item: ImportesLineaRequest): ImportesLineaRequest {
  return {
    cantidad: item.cantidad,
    precioUnitario: item.precioUnitario,
    descuento: item.descuento,
  };
}

function itemPedido(item: ItemPedidoRequest): ItemPedidoRequest {
  return { productoProveedorId: item.productoProveedorId, ...importesLinea(item) };
}

export function pedidoPayload({ proveedorId, moneda, fechaEstimada, items }: RegistrarPedidoRequest): RegistrarPedidoRequest {
  return { proveedorId, moneda, fechaEstimada, items: items.map(itemPedido) };
}

export function compraPayload({ pedidoId, proveedorId, moneda, items }: RegistrarCompraRequest): RegistrarCompraRequest {
  return {
    pedidoId, proveedorId, moneda,
    items: items.map(item => ({
      ...itemPedido(item),
      distribuciones: item.distribuciones.map(({ almacenId, cantidad }) => ({ almacenId, cantidad })),
    })),
  };
}

function itemVenta(item: ItemVentaRequest): ItemVentaRequest {
  return { productoId: item.productoId, ...importesLinea(item) };
}

export function proformaPayload({ clienteId, moneda, fechaVencimiento, observaciones, items }: CrearProformaRequest): CrearProformaRequest {
  return { clienteId, moneda, fechaVencimiento, observaciones, items: items.map(itemVenta) };
}

export function ventaPayload({ clienteId, moneda, formaPago, proformaId, items }: RegistrarVentaRequest): RegistrarVentaRequest {
  return { clienteId, moneda, formaPago, proformaId, items: items.map(itemVenta) };
}
