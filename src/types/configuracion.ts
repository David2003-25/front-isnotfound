import type { Ubicacion } from './empresa';
export interface Sucursal extends Ubicacion { id:string; empresaId:string; empresaNombre:string; codigoEstablecimiento:string; nombre:string; direccion:string|null; telefono:string|null; email:string|null; estado:boolean }
export interface Almacen extends Ubicacion { id:string; sucursalId:string; sucursalNombre:string; responsableId:string|null; responsableNombreCompleto:string|null; codigo:string; ubicacion:string|null; estado:boolean }
export interface Serie { id:string; sucursalId:string; sucursalNombre:string; tipoDocumento:string; serie:string; ultimoCorrelativo:number; estado:boolean }
export type CrearSucursal=Pick<Sucursal,'empresaId'|'codigoEstablecimiento'|'nombre'|'direccion'|'telefono'|'email'|keyof Ubicacion>;
export type ActualizarSucursalRequest=Partial<Omit<CrearSucursal,'empresaId'>>&{id:string};
export type CrearAlmacen=Pick<Almacen,'sucursalId'|'codigo'|'responsableId'|'ubicacion'|keyof Ubicacion>;
export type ActualizarAlmacenRequest=Partial<Omit<CrearAlmacen,'sucursalId'>>&{id:string};
export type CrearSerieRequest=Pick<Serie,'sucursalId'|'tipoDocumento'|'serie'>;
export type SustituirSerieRequest=Omit<CrearSerieRequest,'sucursalId'>&{sucursalId?:string};
export const tiposDocumento=[['PEDIDO','Pedido'],['COMPRA','Compra'],['PROFORMA','Proforma'],['VENTA','Venta'],['FACTURA','Factura'],['NOTA_CREDITO','Nota de crédito'],['NOTA_DEBITO','Nota de débito'],['GRE','Guía de remisión'],['TRASLADO','Traslado'],['DEVOLUCION','Devolución']].map(([value,label])=>({value,label}));
