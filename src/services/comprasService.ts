import {httpClient} from './httpClient.ts';
import type { ActualizarProveedorRequest, CompraResponse, CrearProveedorRequest, PedidoResponse, RegistrarCompraRequest, RegistrarPedidoRequest } from '../types/compras';
import { compraPayload, pedidoPayload } from './solicitudesComerciales.ts';
export type TipoOperacion='pedido'|'compra';
export const comprasService={
 crearProveedor:(data:CrearProveedorRequest)=>httpClient<void>('/api/proveedor/registrar',{method:'POST',data}),
 actualizarProveedor:(data:ActualizarProveedorRequest)=>httpClient<void>('/api/proveedor/actualizar',{method:'PATCH',data}),
 estadoProveedor:(id:string,activo:boolean)=>httpClient<void>(`/api/proveedor/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 cancelarPedido:(id:string)=>httpClient<void>(`/api/pedido/cancelar/${id}`,{method:'PATCH'}),
 registrarPedido: (data: RegistrarPedidoRequest) =>
   httpClient<PedidoResponse>('/api/pedido/registrar', { method: 'POST', data: pedidoPayload(data) }),
 registrarCompra: (data: RegistrarCompraRequest) =>
   httpClient<CompraResponse>('/api/compra/registrar', { method: 'POST', data: compraPayload(data) }),
};
