export type ModuloCodigo = 'EMPRESA' | 'USUARIOS' | 'PRODUCTOS' | 'ALMACENES' | 'COMPRAS' | 'VENTAS' | 'NOTIFICACIONES';

export interface UsuarioSesion {
  id: string;
  nombre: string;
  apellido: string;
  sucursalId: string;
  sucursalNombre: string;
  rol: { nombre: string };
  modulos: { id: string; codigo: ModuloCodigo; nombre: string }[];
}

export interface LoginResponse {
  tokenAcceso: string;
  tipoToken: string;
  fechaExpiracion: string;
  usuario: UsuarioSesion;
}

export interface LoginCredentials {
  correo: string;
  passwordPlano: string;
}
