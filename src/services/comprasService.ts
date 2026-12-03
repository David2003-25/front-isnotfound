import {httpClient} from './httpClient';
import type {DocumentoCompra,Proveedor,ItemComercial} from '../types/compras';
export type TipoOperacion='pedido'|'compra';
export const comprasService={
 guardarProveedor:(data:Partial<Proveedor>,id?:string)=>httpClient<void>(`/api/proveedor/${id?'actualizar':'registrar'}`,{method:id?'PATCH':'POST',data:id?{...data,id}:data}),
 estadoProveedor:(id:string,activo:boolean)=>httpClient<void>(`/api/proveedor/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 cancelarPedido:(id:string)=>httpClient<void>(`/api/pedido/cancelar/${id}`,{method:'PATCH'}),
 registrar:(tipo:TipoOperacion,data:{proveedorId:string;moneda:string;tasaImpuesto:string;otrosCargos:string;pedidoId?:string;fechaEstimada?:string;items:ItemComercial[]})=>{const {items,...header}=data;return httpClient<DocumentoCompra>(`/api/${tipo}/registrar`,{method:'POST',data:{...header,items:items.map(i=>({productoProveedorId:i.productoProveedorId,cantidad:i.cantidad,precioUnitario:i.precioUnitario,descuento:i.descuento,...(tipo==='compra'?{distribuciones:i.distribuciones}: {})}))}})}
};
