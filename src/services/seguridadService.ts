import { httpClient } from './httpClient';
import type { Usuario, UsuarioDatos, Rol } from '../types/seguridad';
export const usuarioService = {
 crear: (data:UsuarioDatos & {passwordPlana:string}) => httpClient<Usuario>('/api/usuario/registrar',{method:'POST',data}),
 actualizar: (data:Omit<UsuarioDatos,'sucursalId'> & {usuarioId:string;sucursalId?:string}) => httpClient<void>('/api/usuario/actualizar',{method:'PATCH',data}),
 cambiarEstado: (id:string,activo:boolean) => httpClient<void>(`/api/usuario/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 cambiarPassword: (id:string,passwordPlano:string) => httpClient<void>(`/api/usuario/cambiarContrasena/${id}`,{method:'PATCH',data:{passwordPlano}}),
};
export const rolService = {
 crear: (data:{nombre:string;modulosIds:string[]}) => httpClient<Rol>('/api/rol/registrar',{method:'POST',data}),
 actualizar: (data:{id:string;nombre:string;modulosIds:string[]}) => httpClient<Rol>('/api/rol/actualizar',{method:'PATCH',data}),
};
