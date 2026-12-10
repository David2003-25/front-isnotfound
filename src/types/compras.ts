import type { ImportesLineaRequest, Moneda } from './comercial';

export interface Proveedor {id:string;tipoDocumento:string|null;numeroDocumento:string|null;razonSocial:string;nombreComercial:string|null;correoElectronico:string|null;telefono:string|null;pais:string|null;direccion:string|null;contacto:string|null;estado:boolean}
export type CrearProveedorRequest = Omit<Proveedor, 'id' | 'estado' | 'tipoDocumento' | 'numeroDocumento'> & { tipoDocumento:string; numeroDocumento:string };
export type ActualizarProveedorRequest = Partial<Omit<CrearProveedorRequest, 'tipoDocumento'>> & { id:string };
export interface DetalleComercial {id:string;productoProveedorId:string;productoId:string;codigoProducto:string;productoNombre:string;unidadBase:string;cantidad:number;precioUnitario:number;descuento:number;total:number}
interface AbastecimientoResponse {
  id: string;
  usuarioId: string;
  usuarioNombre: string;
  proveedorId: string;
  proveedorRazonSocial: string;
  serieId: string;
  serie: string;
  correlativo: number;
  numeroCompleto: string;
  fechaRegistro: string;
  moneda: Moneda;
  subtotal: number;
  descuentos: number;
  importeTotal: number;
  detalles: DetalleComercial[];
}

export interface PedidoResponse extends AbastecimientoResponse {
  fechaEstimada: string | null;
  estado: 'REGISTRADO' | 'ATENDIDO' | 'CANCELADO';
}

export interface CompraResponse extends AbastecimientoResponse {
  pedidoId: string | null;
  distribucionesPorProducto: { productoId: string; almacenId: string; almacenCodigo: string; cantidad: number }[];
}

export type DocumentoCompra = PedidoResponse | CompraResponse;
export interface AsociacionCompra {id:string;proveedorId:string;productoId:string;productoNombre:string;productoCodigo:string;precioReferencial:number|null;moneda:string;estado:boolean}
export interface Distribucion {almacenId:string;cantidad:string}
export interface ItemComercial {productoProveedorId:string;productoId:string;nombre:string;codigo:string;unidad:string;cantidad:string;precioUnitario:string;descuento:string;distribuciones:Distribucion[]}

export interface ItemPedidoRequest extends ImportesLineaRequest {
  productoProveedorId: string;
}

export interface ItemCompraRequest extends ItemPedidoRequest {
  distribuciones: Distribucion[];
}

export interface RegistrarPedidoRequest {
  proveedorId: string;
  moneda: Moneda;
  fechaEstimada: string | null;
  items: ItemPedidoRequest[];
}

export interface RegistrarCompraRequest {
  pedidoId: string | null;
  proveedorId: string;
  moneda: Moneda;
  items: ItemCompraRequest[];
}
export interface OpcionSucursal {id:string;nombre:string;estado:boolean}
export interface OpcionAlmacen {id:string;codigo:string;sucursalId:string;sucursalNombre:string;estado:boolean}
export interface OpcionSerie {id:string;serie:string;sucursalId:string;tipoDocumento:string}
