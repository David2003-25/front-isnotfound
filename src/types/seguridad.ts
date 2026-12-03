export interface Usuario { id:string; sucursalId:string; sucursalNombre:string; nombre:string; apellido:string; correo:string; rolId:string; rolNombre:string; estado:boolean }
export interface Modulo { id:string; codigo:string; nombre:string }
export interface Rol { id:string; nombre:string; modulos:Modulo[] }
export type UsuarioDatos=Pick<Usuario,'nombre'|'apellido'|'correo'|'sucursalId'|'rolId'>;
export interface AuditoriaEvento { id:string; usuarioId:string|null; usuarioNombre:string; modulo:string; accion:string; entidad:string; entidadId:string|null; fecha:string; descripcion:string|null }
export interface Page<T> { content:T[]; number:number; size:number; totalElements:number; totalPages:number }
