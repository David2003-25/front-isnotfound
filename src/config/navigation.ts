import type { ModuloCodigo } from '../types/auth';
import {
  FileBarChart,
  Package,
  UserCheck,
  Settings,
  type LucideIcon,
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  module?: ModuloCodigo;
  anyModules?: ModuloCodigo[];
}

export const NAVIGATION_ITEMS: NavItem[] = [
  { id: 'reportes', label: 'Reportes', path: '/reportes', icon: FileBarChart },
  { id: 'productos', module: 'PRODUCTOS', label: 'Productos', path: '/productos', icon: Package },
  { id: 'usuarios', module: 'USUARIOS', label: 'Usuarios', path: '/usuarios', icon: UserCheck },
  { id: 'configuracion', anyModules: ['EMPRESA','USUARIOS','PRODUCTOS'], label: 'Configuración', path: '/configuracion', icon: Settings },
];
