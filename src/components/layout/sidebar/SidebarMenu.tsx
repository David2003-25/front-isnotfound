import { useAuth } from '../../../context/AuthContext';
import { NAVIGATION_ITEMS } from '../../../config/navigation';
import { SidebarItem } from './SidebarItem';

export const SidebarMenu = () => {
  const { hasModule } = useAuth();
  return (
    <nav className="flex flex-col gap-0.5">
      {NAVIGATION_ITEMS.filter(item => (!item.module || hasModule(item.module)) && (!item.anyModules || item.anyModules.some(hasModule))).map((item) => (
        <SidebarItem
          key={item.id}
          label={item.label}
          path={item.path}
          icon={item.icon}
        />
      ))}
    </nav>
  );
};
