export interface MaestroCatalogo { id:number; nombre:string; estado:boolean; descripcion?:string|null; codigo?:string }
export type TipoAfectacionIgv = 'GRAVADO' | 'EXONERADO' | 'INAFECTO';
export type TipoAfeccion = '10' | '20' | '30';
export interface Producto {id:string;categoriaId:number;categoriaNombre:string;unidadMedidaId:number;unidadMedidaNombre:string;codigoProducto:string;nombre:string;pesoUnitario:number|null;precioUnitarioVenta:number|null;tipoAfectacionIgv:TipoAfectacionIgv;stockMinimo:number;stockFisico:number;stockReservado:number;stockRevision:number;stockDisponible:number;fotoUrl:string|null;estado:boolean}

interface CamposProductoRequest {
  categoriaId: number;
  unidadMedidaId: number;
  nombre: string;
  pesoUnitario: string | null;
  precioUnitarioVenta: string | null;
  tipoAfectacionIgv: TipoAfectacionIgv;
  stockMinimo: string;
}

export interface CrearProductoRequest extends CamposProductoRequest {
  codigoProducto: string;
}

export interface ActualizarProductoRequest extends Partial<CamposProductoRequest> {
  id: string;
  codigoProducto?: string;
}
export interface Presentacion {id:string;productoId:string;nombre:string;cantidadPresentacion:number;estado:boolean}
export interface AsociacionProveedor {id:string;productoId:string;proveedorId:string;proveedorRazonSocial:string;codigoProveedor:string|null;precioReferencial:number|null;moneda:string;estado:boolean}
export interface ProveedorOpcion {id:string;razonSocial:string;numeroDocumento:string;estado:boolean}
export interface StockAlmacen {id:string;almacenId:string;almacenCodigo:string;productoId:string;stockFisico:number;stockRevision:number}
