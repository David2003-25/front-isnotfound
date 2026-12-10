import { httpClient } from './httpClient.ts';
import type { CrearSucursal, ActualizarSucursalRequest, CrearAlmacen, ActualizarAlmacenRequest, CrearSerieRequest, SustituirSerieRequest, Serie } from '../types/configuracion';
import { seriesPorSucursalUrl } from './rutasAdministrativas.ts';
const cambiarEstado=(recurso:string,id:string,activo:boolean)=>httpClient<void>(`/api/${recurso}/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'});
export const sucursalService={crear:(data:CrearSucursal)=>httpClient<void>('/api/sucursal/registrar',{method:'POST',data}),actualizar:(data:ActualizarSucursalRequest)=>httpClient<void>('/api/sucursal/actualizar',{method:'PATCH',data}),cambiarEstado:(id:string,activo:boolean)=>cambiarEstado('sucursal',id,activo)};
export const almacenService={crear:(data:CrearAlmacen)=>httpClient<void>('/api/almacen/registrar',{method:'POST',data}),actualizar:(data:ActualizarAlmacenRequest)=>httpClient<void>('/api/almacen/actualizar',{method:'PATCH',data}),cambiarEstado:(id:string,activo:boolean)=>cambiarEstado('almacen',id,activo)};
export const serieService={crear:(data:CrearSerieRequest)=>httpClient<Serie>('/api/serie/registrar',{method:'POST',data}),sustituir:(id:string,data:SustituirSerieRequest)=>httpClient<Serie>(`/api/serie/sustituir/${encodeURIComponent(id)}`,{method:'POST',data}),cambiarEstado:(id:string,activo:boolean)=>cambiarEstado('serie',id,activo)};

export async function listarSeriesEmpresa(ids: string, signal: AbortSignal) {
  const series = await Promise.all(ids.split(',').map(id => httpClient<Serie[]>(seriesPorSucursalUrl(id), { signal })));
  return series.flat();
}
