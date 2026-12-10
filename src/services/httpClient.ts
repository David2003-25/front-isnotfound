export const API_BASE_URL = (import.meta.env?.VITE_API_BASE_URL || import.meta.env?.VITE_API_URL || 'http://3.151.151.198:8080').replace(/\/$/, '');
export const AUTH_EXPIRED_EVENT = 'auth:session-expired';
export const AUTH_PERMISSIONS_EVENT = 'auth:permissions-changed';

export function resolveAssetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_BASE_URL}${path.startsWith('/') ? '' : '/'}${path}`;
}

export function clearStoredSession() {
  for (const key of ['tokenAcceso', 'usuario', 'fechaExpiracion']) localStorage.removeItem(key);
}

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

interface RequestOptions extends RequestInit {
  data?: unknown;
  responseType?: 'json' | 'blob' | 'text';
  authenticated?: boolean;
}

export async function httpClient<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { data, headers, responseType = 'json', authenticated = true, ...customConfig } = options;
  const token = authenticated ? localStorage.getItem('tokenAcceso') : null;
  const requestHeaders = new Headers(headers);
  if (token) requestHeaders.set('Authorization', `Bearer ${token}`);
  let body = customConfig.body;
  if (data instanceof FormData) {
    body = data;
    requestHeaders.delete('Content-Type');
  } else if (data !== undefined) {
    body = JSON.stringify(data);
    requestHeaders.set('Content-Type', 'application/json');
  }
  if (body instanceof FormData) requestHeaders.delete('Content-Type');
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${endpoint}`, { ...customConfig, headers: requestHeaders, body });
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') throw error;
    throw new HttpError(0, 'No se pudo conectar con el servidor. Comprueba tu conexión.');
  }
  if (!response.ok) {
    if (token && localStorage.getItem('tokenAcceso') === token) {
      if (response.status === 401) {
        clearStoredSession();
        window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT));
      } else if (response.status === 403 && endpoint !== '/api/auth/me') {
        window.dispatchEvent(new Event(AUTH_PERMISSIONS_EVENT));
      }
    }
    const payload = await response.json().catch(() => null);
    const messages: Record<number, string> = {
      400: 'Datos inválidos.', 401: authenticated ? 'Tu sesión no es válida.' : 'Credenciales incorrectas.',
      403: 'No tienes permisos para esta operación.', 404: 'Recurso no encontrado.',
      409: 'El registro ya existe o presenta un conflicto.', 500: 'Error interno del servidor.',
    };
    throw new HttpError(response.status, payload?.mensaje || payload?.message || messages[response.status] || 'Error en la solicitud.');
  }
  if (response.status === 204 || response.status === 205) return undefined as T;
  if (responseType === 'blob') return await response.blob() as T;
  if (responseType === 'text') return await response.text() as T;
  const text = await response.text();
  return (text ? JSON.parse(text) : undefined) as T;
}
