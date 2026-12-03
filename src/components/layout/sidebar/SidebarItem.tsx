import type { LucideIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';

interface SidebarItemProps {
  label: string;
  path: string;
  icon: LucideIcon;
}

export const SidebarItem = ({ label, path, icon: Icon }: SidebarItemProps) => {
  return (
    <NavLink
      to={path}
      className={({ isActive }) =>
        `relative flex items-center gap-2.5 px-3 py-2 rounded-lg font-normal focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1 transition-colors text-sm leading-5 ${isActive
          ? 'bg-[#EFF6FF] text-[#2563EB] before:absolute before:left-0 before:top-1.5 before:bottom-1.5 before:w-[3px] before:bg-[#2563EB] before:rounded-r'
          : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
        }`
      }
    >
      {({ isActive }) => (
        <>
          <Icon
            className={`w-[18px] h-[18px] flex-shrink-0 transition-colors ${isActive ? 'text-[#2563EB]' : 'text-outline'
              }`}
            strokeWidth={1.75}
          />
          <span className="truncate">{label}</span>
        </>
      )}
    </NavLink>
  );
};
