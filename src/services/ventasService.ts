import {httpClient} from './httpClient.ts';
import type { ActualizarClienteRequest, Comprobante, CrearClienteRequest, CrearProformaRequest, NotaCreditoRequest, NotaDebitoRequest, ProformaResponse, RegistrarVentaRequest, VentaResponse } from '../types/ventas';
import { proformaPayload, ventaPayload } from './solicitudesComerciales.ts';
import { esPdfDocumento } from './pdfDocumento.ts';
export type TipoVenta='proforma'|'venta';
export const ventasService={
 crearCliente:(data:CrearClienteRequest)=>httpClient<void>('/api/cliente/registrar',{method:'POST',data}),
 actualizarCliente:(data:ActualizarClienteRequest)=>httpClient<void>('/api/cliente/actualizar',{method:'PATCH',data}),
 estadoCliente:(id:string,activo:boolean)=>httpClient<void>(`/api/cliente/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 crearProforma: (data: CrearProformaRequest) =>
   httpClient<ProformaResponse>('/api/proforma/crear', { method: 'POST', data: proformaPayload(data) }),
 registrarVenta: (data: RegistrarVentaRequest) =>
   httpClient<VentaResponse>('/api/venta/registrar', { method: 'POST', data: ventaPayload(data) }),
 emitirNotaCredito: (data: NotaCreditoRequest) =>
   httpClient<Comprobante>('/api/comprobante/notaCredito', { method: 'POST', data }),
 emitirNotaDebito: (data: NotaDebitoRequest) =>
   httpClient<Comprobante>('/api/comprobante/notaDebito', { method: 'POST', data }),
 cancelar:(id:string)=>httpClient<void>(`/api/proforma/cancelar/${id}`,{method:'PATCH'}),
 async pdf(path: string, name: string) {
   const blob = await httpClient<Blob>(path, { responseType: 'blob' });
   if (!await esPdfDocumento(blob)) throw new Error('El servidor no devolvió un PDF válido.');
   const url = URL.createObjectURL(blob);
   const anchor = document.createElement('a');
   anchor.href = url;
   anchor.download = `${name}.pdf`;
   document.body.appendChild(anchor);
   try {
     anchor.click();
   } finally {
     anchor.remove();
     window.setTimeout(() => URL.revokeObjectURL(url), 10000);
   }
 }
};
