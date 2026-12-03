import { Logo } from './Logo';
import { SidebarMenu } from './SidebarMenu';

export const Sidebar = () => {
  return (
    <aside
      className="fixed left-0 top-0 h-dvh bg-white border-r border-outline-variant/30 z-50 flex flex-col w-[211px] min-w-[211px] max-w-[211px]"
    >
      <Logo />
      <div className="flex-1 min-h-0 px-2 py-1 overflow-y-auto [scrollbar-width:thin]">
        <SidebarMenu />
      </div>
    </aside>
  );
};
