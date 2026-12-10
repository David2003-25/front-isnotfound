import { httpClient } from './httpClient';
import type {
  LoginCredentials,
  LoginResponse,
  UsuarioSesion
} from '../types/auth';

export const authService = {

  async login(credentials: LoginCredentials): Promise<LoginResponse> {
    const response = await httpClient<LoginResponse>('/api/auth/login', {
      method: 'POST',
      data: credentials,
      authenticated: false
    });
    if (!response.usuario?.sucursalId) throw new Error('El servidor no devolvió la sucursal del usuario. Verifica la versión del backend.');
    return response;
  },

  async me(signal?: AbortSignal): Promise<UsuarioSesion> {
    const usuario = await httpClient<UsuarioSesion>('/api/auth/me', { signal, cache: 'no-store' });
    if (!usuario.sucursalId) throw new Error('La sesión no tiene una sucursal asignada.');
    return usuario;
  },

  logout(): Promise<void> {
    return httpClient('/api/auth/logout', {
      method: 'POST',
      keepalive: true,
      signal: AbortSignal.timeout(15_000)
    });
  },
};
