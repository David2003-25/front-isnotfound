import type { ModuloCodigo } from '../types/auth';
import {
  FileBarChart,
  ShoppingBag,
  ShoppingCart,
  Package,
  Truck,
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
  { id: 'pedidos', module: 'COMPRAS', label: 'Pedidos', path: '/pedidos', icon: ShoppingBag },
  { id: 'compras', module: 'COMPRAS', label: 'Compras', path: '/compras', icon: ShoppingCart },
  { id: 'productos', module: 'PRODUCTOS', label: 'Productos', path: '/productos', icon: Package },
  { id: 'proveedores', module: 'COMPRAS', label: 'Proveedores', path: '/proveedores', icon: Truck },
  { id: 'usuarios', module: 'USUARIOS', label: 'Usuarios', path: '/usuarios', icon: UserCheck },
  { id: 'configuracion', anyModules: ['EMPRESA','USUARIOS','PRODUCTOS'], label: 'Configuración', path: '/configuracion', icon: Settings },
];
