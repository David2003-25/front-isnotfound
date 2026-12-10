import {httpClient} from './httpClient';
import type { CompraResponse, PedidoResponse, Proveedor, RegistrarCompraRequest, RegistrarPedidoRequest } from '../types/compras';
import { compraPayload, pedidoPayload } from './solicitudesComerciales';
export type TipoOperacion='pedido'|'compra';
export const comprasService={
 guardarProveedor:(data:Partial<Proveedor>,id?:string)=>httpClient<void>(`/api/proveedor/${id?'actualizar':'registrar'}`,{method:id?'PATCH':'POST',data:id?{...data,id}:data}),
 estadoProveedor:(id:string,activo:boolean)=>httpClient<void>(`/api/proveedor/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 cancelarPedido:(id:string)=>httpClient<void>(`/api/pedido/cancelar/${id}`,{method:'PATCH'}),
 registrarPedido: (data: RegistrarPedidoRequest) =>
   httpClient<PedidoResponse>('/api/pedido/registrar', { method: 'POST', data: pedidoPayload(data) }),
 registrarCompra: (data: RegistrarCompraRequest) =>
   httpClient<CompraResponse>('/api/compra/registrar', { method: 'POST', data: compraPayload(data) }),
};
