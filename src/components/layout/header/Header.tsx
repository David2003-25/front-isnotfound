import {ModuleIndicator} from './ModuleIndicator';
import { useAuth } from '../../../context/AuthContext';
import { NotificationButton } from './NotificationButton';
import { UserProfile } from './UserProfile';
import { LogoutButton } from './LogoutButton';

interface HeaderProps {
  userName?: string;
  userSurname?: string;
  avatarUrl?: string;
  onLogout?: () => void;
}

export const Header = ({
  userName = 'Usuario',
  userSurname,
  avatarUrl,
  onLogout,
}: HeaderProps) => {
  const { hasModule, token } = useAuth();
  return (
    <header className="fixed top-0 right-0 h-16 bg-white border-b border-outline-variant/30 z-40 px-6 flex items-center justify-between left-[211px]">
      {/* Lado izquierdo vacío/espacio para título si se desea en el futuro */}
      <ModuleIndicator/>

      {/* Lado derecho: Notificación, Perfil y Logout */}
      <div className="flex items-center gap-4">
        {token && hasModule('NOTIFICACIONES') && <NotificationButton key={token} />}

        <div className="h-6 w-px bg-outline-variant/30" />

        <div className="flex items-center gap-2">
          <UserProfile name={userName} surname={userSurname} avatarUrl={avatarUrl} />
          <LogoutButton onLogout={onLogout} />
        </div>
      </div>
    </header>
  );
};
