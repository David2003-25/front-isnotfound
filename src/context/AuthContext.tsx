import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
import type { UsuarioSesion, LoginCredentials, ModuloCodigo } from '../types/auth';
import { authService } from '../services/authService';
import { AUTH_EXPIRED_EVENT, clearStoredSession, HttpError } from '../services/httpClient';

interface AuthContextType {
  usuario: UsuarioSesion | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isSessionExpired: boolean;
  restorationError: string | null;
  retryRestore: () => void;
  hasModule: (module: ModuloCodigo) => boolean;
  clearSessionExpired: () => void;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [usuario, setUsuario] = useState<UsuarioSesion | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [expiration, setExpiration] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSessionExpired, setIsSessionExpired] = useState(false);
  const [restorationError, setRestorationError] = useState<string | null>(null);
  const [restoreAttempt, setRestoreAttempt] = useState(0);
  const clearSession = useCallback((expired = false) => {
    clearStoredSession();
    setToken(null); setUsuario(null); setExpiration(null);
    setIsSessionExpired(expired); setRestorationError(null);
  }, []);
  useEffect(() => {
    const handler = () => clearSession(true);
    window.addEventListener(AUTH_EXPIRED_EVENT, handler);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handler);
  }, [clearSession]);
  useEffect(() => {
    const controller = new AbortController();
    const restore = async () => {
      setIsLoading(true); setRestorationError(null);
      try {
        const storedToken = localStorage.getItem('tokenAcceso');
        const expires = Date.parse(localStorage.getItem('fechaExpiracion') || '');
        if (!storedToken) { clearSession(); return; }
        if (!Number.isFinite(expires) || expires <= Date.now()) { clearSession(true); return; }
        const user = await authService.me(controller.signal);
        if (controller.signal.aborted || localStorage.getItem('tokenAcceso') !== storedToken) return;
        if (expires <= Date.now()) { clearSession(true); return; }
        localStorage.setItem('usuario', JSON.stringify(user));
        setUsuario(user); setToken(storedToken); setExpiration(expires);
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof HttpError && error.status === 401) clearSession(true);
        else setRestorationError('No se pudo verificar la sesión. Intenta nuevamente.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };
    void restore();
    return () => controller.abort();
  }, [restoreAttempt, clearSession]);
  useEffect(() => {
    if (!token || expiration === null) return;
    const check = () => { if (Date.now() >= expiration) clearSession(true); };
    const timer = window.setTimeout(check, Math.min(Math.max(expiration - Date.now(), 0), 2147483647));
    window.addEventListener('focus', check);
    return () => { window.clearTimeout(timer); window.removeEventListener('focus', check); };
  }, [token, expiration, clearSession]);
  const login = async (credentials: LoginCredentials) => {
    const res = await authService.login(credentials);
    const expires = Date.parse(res.fechaExpiracion);
    if (!Number.isFinite(expires) || expires <= Date.now()) throw new Error('El servidor devolvió una sesión vencida o inválida.');
    localStorage.setItem('tokenAcceso', res.tokenAcceso);
    localStorage.setItem('usuario', JSON.stringify(res.usuario));
    localStorage.setItem('fechaExpiracion', res.fechaExpiracion);
    setToken(res.tokenAcceso); setUsuario(res.usuario); setExpiration(expires);
    setIsSessionExpired(false); setRestorationError(null);
  };
  const logout = async () => {
    const revocation = localStorage.getItem('tokenAcceso') ? authService.logout() : undefined;
    clearSession();
    try {
      await revocation;
    } catch (error) {
      if (!(error instanceof HttpError && error.status === 401)) throw error;
    }
  };
  return <AuthContext.Provider value={{ usuario, token, isAuthenticated: !!token && !!usuario, isLoading,
    isSessionExpired, restorationError, retryRestore: () => setRestoreAttempt(n => n + 1),
    hasModule: module => usuario?.modulos?.some(m => m.codigo === module) ?? false,
    clearSessionExpired: () => setIsSessionExpired(false), login, logout }}>{children}</AuthContext.Provider>;
};
export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth debe ser utilizado dentro de un AuthProvider');
  return context;
};
