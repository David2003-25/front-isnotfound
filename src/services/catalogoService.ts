import { httpClient } from './httpClient';
import type { Producto } from '../types/catalogo';
export const catalogoService={
 guardar: <T>(base:string,data:unknown,id?:string|number)=>httpClient<T>(`${base}/${id===undefined?'registrar':'actualizar'}`,{method:id===undefined?'POST':'PATCH',data}),
 estado:(base:string,id:string|number,activo:boolean)=>httpClient<void>(`${base}/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 asociar:(data:unknown)=>httpClient('/api/producto-proveedor/asociar',{method:'POST',data}),
 foto:(id:string,file:File)=>{const data=new FormData();data.append('foto',file);return httpClient<Producto>(`/api/producto/${id}/foto`,{method:'POST',data})}
};
