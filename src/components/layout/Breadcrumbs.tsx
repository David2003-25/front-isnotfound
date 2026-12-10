import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { NAVIGATION_ITEMS } from '../../config/navigation';
import { movementCreationPaths } from '../../features/movimientos/rutasMovimientos';

const subpageLabels: Record<string, string> = {
  '/reportes/stock': 'Stock',
  '/reportes/almacenes': 'Almacenes',
  '/reportes/kardex': 'Kardex',
  '/reportes/auditoria': 'Auditoría',
  '/movimientos/gre': 'Guías de remisión',
  '/movimientos/traslados': 'Traslados',
  '/movimientos/devoluciones': 'Devoluciones',
  '/movimientos/ajustes': 'Ajustes',
  [movementCreationPaths.gre]: 'Nueva GRE',
  [movementCreationPaths.traslado]: 'Nuevo traslado',
  [movementCreationPaths.devolucion]: 'Nueva devolución',
  '/configuracion/empresa': 'Empresa',
  '/configuracion/sucursales': 'Sucursales',
  '/configuracion/almacenes': 'Almacenes',
  '/configuracion/series': 'Series',
  '/configuracion/roles': 'Roles',
  '/configuracion/categorias': 'Categorías',
  '/configuracion/unidades': 'Unidades de medida',
  '/pedidos/nuevo': 'Nuevo pedido',
  '/compras/nuevo': 'Nueva compra',
  '/proformas/nuevo': 'Nueva proforma',
  '/ventas/nuevo': 'Nueva venta',
};

const detailLabels: Record<string, string> = {
  pedidos: 'Detalle del pedido',
  compras: 'Detalle de la compra',
  proformas: 'Detalle de la proforma',
  ventas: 'Detalle de la venta',
};

function resolveTitle(path: string): string | undefined {
  const segments = path.split('/').filter(Boolean);
  return subpageLabels[path] ?? (segments.length === 2 ? detailLabels[segments[0]] : undefined);
}

export function Breadcrumbs({ currentLabel, parentRoute }: { currentLabel?: string; parentRoute?: { path: string; label: string } } = {}) {
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  const title = currentLabel ?? resolveTitle(path);
  if (!title) return null;

  const [, section] = path.split('/');
  const movementList = Object.values(movementCreationPaths).some(route => route === path) ? path.slice(0, path.lastIndexOf('/')) : '';
  const parent = parentRoute ?? (movementList ? { path: movementList, label: subpageLabels[movementList] }
    : NAVIGATION_ITEMS.find(item => item.path === `/${section}`));
  if (!parent) return null;

  return (
    <nav aria-label="Ruta de navegación" className="page-breadcrumbs min-w-0">
      <ol className="flex min-w-0 items-center gap-2 text-lg leading-tight">
        <li className="flex shrink-0 items-center gap-2">
          <Link to={parent.path} className="rounded font-medium text-slate-500 transition-colors hover:text-[#0058bc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            {parent.label}
          </Link>
          <ChevronRight size={16} className="shrink-0 text-slate-400" aria-hidden="true" />
        </li>
        <li aria-current="page" className="truncate font-semibold text-slate-900">{title}</li>
      </ol>
    </nav>
  );
}
