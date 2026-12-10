import { httpClient } from './httpClient.ts';
import type { Usuario, CrearUsuarioRequest, ActualizarUsuarioRequest, Rol, CrearRolRequest, ActualizarRolRequest } from '../types/seguridad';
export const usuarioService = {
 crear: (data:CrearUsuarioRequest) => httpClient<Usuario>('/api/usuario/registrar',{method:'POST',data}),
 actualizar: (data:ActualizarUsuarioRequest) => httpClient<void>('/api/usuario/actualizar',{method:'PATCH',data}),
 cambiarEstado: (id:string,activo:boolean) => httpClient<void>(`/api/usuario/${activo?'activar':'desactivar'}/${id}`,{method:'PATCH'}),
 cambiarPassword: (id:string,passwordPlano:string) => httpClient<void>(`/api/usuario/cambiarContrasena/${id}`,{method:'PATCH',data:{passwordPlano}}),
};
export const rolService = {
 crear: (data:CrearRolRequest) => httpClient<Rol>('/api/rol/registrar',{method:'POST',data}),
 actualizar: (data:ActualizarRolRequest) => httpClient<Rol>('/api/rol/actualizar',{method:'PATCH',data}),
};
