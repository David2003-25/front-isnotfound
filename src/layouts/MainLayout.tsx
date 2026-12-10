import { useState, type ReactNode } from 'react';
import { Sidebar } from '../components/layout/sidebar/Sidebar';
import { Header } from '../components/layout/header/Header';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../hooks/useToast';

interface MainLayoutProps {
  children?: ReactNode;
}

export const MainLayout = ({ children }: MainLayoutProps) => {
  const { usuario, logout } = useAuth();
  const { info, warning } = useToast();
  const [isLogoutDialogOpen, setIsLogoutDialogOpen] = useState(false);

  const handleConfirmLogout = async () => {
    setIsLogoutDialogOpen(false);
    try {
      await logout();
      info('Has cerrado sesión correctamente.', 'Sesión terminada');
    } catch {
      warning('Se cerró la sesión local, pero no se pudo confirmar su revocación en el servidor.');
    }
  };

  return (
    <div className="app-shell min-h-screen bg-[#fafafa]">
      {/* Sidebar fijo a la izquierda (211px) */}
      <Sidebar />

      {/* Contenido derecho desplazado por el sidebar */}
      <div className="pl-13 sm:pl-[211px]">
        {/* Header fijo arriba con usuario dinámico y botón de logout */}
        <Header
          userName={usuario?.nombre}
          userSurname={usuario?.apellido}
          onLogout={() => setIsLogoutDialogOpen(true)}
        />

        {/* Área principal de trabajo */}
        <main className="min-h-screen w-full px-3 pb-6 pt-[92px] sm:px-6">
          {children}
        </main>
      </div>

      {/* Diálogo de confirmación para cerrar sesión */}
      <ConfirmDialog
        isOpen={isLogoutDialogOpen}
        onClose={() => setIsLogoutDialogOpen(false)}
        onConfirm={handleConfirmLogout}
        title="¿Cerrar sesión?"
        message="¿Estás seguro de que deseas salir del sistema? Deberás ingresar tus credenciales nuevamente para acceder."
        confirmText="Cerrar sesión"
        cancelText="Permanecer aquí"
        variant="danger"
      />
    </div>
  );
};
