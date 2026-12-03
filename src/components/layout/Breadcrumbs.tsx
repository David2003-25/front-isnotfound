import { ChevronRight } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { NAVIGATION_ITEMS } from '../../config/navigation';

const subpageLabels: Record<string, string> = {
  '/reportes/stock': 'Stock',
  '/reportes/almacenes': 'Almacenes',
  '/reportes/kardex': 'Kardex',
  '/reportes/auditoria': 'Auditoría',
  '/movimientos/gre': 'Guías de remisión',
  '/movimientos/traslados': 'Traslados',
  '/movimientos/devoluciones': 'Devoluciones',
  '/movimientos/ajustes': 'Ajustes',
  '/configuracion/empresa': 'Empresa',
  '/configuracion/sucursales': 'Sucursales',
  '/configuracion/almacenes': 'Almacenes',
  '/configuracion/series': 'Series',
  '/configuracion/roles': 'Roles',
  '/configuracion/categorias': 'Categorías',
  '/configuracion/unidades': 'Unidades de medida',
};

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const path = pathname.toLowerCase().replace(/\/+$/, '');
  const title = subpageLabels[path];
  if (!title) return null;

  const [, section] = path.split('/');
  const parent = NAVIGATION_ITEMS.find(item => item.path === `/${section}`);
  if (!parent) return null;

  return (
    <nav aria-label="Ruta de navegación" className="page-breadcrumbs min-w-0">
      <ol className="flex items-center gap-2 leading-tight">
        <li className="flex shrink-0 items-center gap-2">
          <Link to={parent.path} className="rounded text-[18px] tracking-[0.2px] font-medium text-neutral-600 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
            {parent.label}
          </Link>
          <ChevronRight size={14} className="text-slate-400" aria-hidden="true" />
        </li>
        <li aria-current="page" className="truncate text-[18px] tracking-[0.2px] font-semibold text-slate-800">{title}</li>
      </ol>
    </nav>
  );
}
