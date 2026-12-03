import { LogOut } from 'lucide-react';

interface LogoutButtonProps {
  onLogout?: () => void;
}

export const LogoutButton = ({ onLogout }: LogoutButtonProps) => {
  return (
    <button
      type="button"
      onClick={onLogout}
      aria-label="Cerrar sesión"
      title="Cerrar sesión"
      className="p-1.5 ml-1 text-outline hover:text-error hover:bg-surface-container-low rounded-lg transition-colors inline-flex items-center justify-center cursor-pointer"
    >
      <LogOut className="w-[18px] h-[18px]" strokeWidth={1.75} />
    </button>
  );
};
