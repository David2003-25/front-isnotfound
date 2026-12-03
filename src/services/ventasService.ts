import {httpClient} from './httpClient';
import type {DocumentoVenta} from '../types/ventas';
export type TipoVenta='proforma'|'venta';
export const ventasService={
 guardarCliente:(data:unknown,id?:string)=>httpClient<void>(`/api/cliente/${id?'actualizar':'registrar'}`,{method:id?'PATCH':'POST',data:id?{...data as object,id}:data}),
 estadoCliente:(id:string,activo:boolean)=>httpClient<void>(`/api/cliente/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 registrar:(tipo:TipoVenta,data:unknown)=>httpClient<DocumentoVenta>(`/api/${tipo}/${tipo==='venta'?'registrar':'crear'}`,{method:'POST',data}),
 cancelar:(id:string)=>httpClient<void>(`/api/proforma/cancelar/${id}`,{method:'PATCH'}),
 async pdf(path:string,name:string){const blob=await httpClient<Blob>(path,{responseType:'blob'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=`${name}.pdf`;a.click();window.setTimeout(()=>URL.revokeObjectURL(url),10000)}
};
