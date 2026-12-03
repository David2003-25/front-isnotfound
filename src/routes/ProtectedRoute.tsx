import type { ModuloCodigo } from '../types/auth';
import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export const ProtectedRoute = ({ children, module, anyModules }: { children: ReactNode; module?: ModuloCodigo; anyModules?: ModuloCodigo[] }) => {
  const { isAuthenticated, isLoading, hasModule, restorationError, retryRestore, logout } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <div className="text-sm font-medium text-slate-500 animate-pulse">
          Cargando sesión...
        </div>
      </div>
    );
  }

  if (restorationError) return <div className="min-h-screen flex flex-col items-center justify-center gap-3"><p>{restorationError}</p><button onClick={retryRestore}>Reintentar</button><button onClick={() => void logout().catch(() => {})}>Volver al login</button></div>;
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if ((module && !hasModule(module)) || (anyModules && !anyModules.some(hasModule))) return <div role="alert" className="p-6"><h1 className="text-xl font-semibold">Acceso denegado</h1><p>No tienes permisos para acceder a este módulo.</p></div>;
  return <>{children}</>;
};
