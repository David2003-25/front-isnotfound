import { Truck, ArrowLeftRight, PackageOpen, SlidersHorizontal } from 'lucide-react';
import { ModuleOverview } from '../../components/layout/ModuleOverview';

const sections = [
  { title: 'Guías de remisión', description: 'Gestiona los despachos y documentos de traslado.', icon: Truck, to: '/movimientos/gre' },
  { title: 'Traslados', description: 'Transfiere productos entre almacenes.', icon: ArrowLeftRight, to: '/movimientos/traslados' },
  { title: 'Devoluciones', description: 'Registra y evalúa productos devueltos.', icon: PackageOpen, to: '/movimientos/devoluciones' },
  { title: 'Ajustes', description: 'Regulariza las existencias de los almacenes.', icon: SlidersHorizontal, to: '/movimientos/ajustes' },
];

export function MovimientosView() {
  return (
    <ModuleOverview
      title="Movimientos"
      description="Gestiona las operaciones logísticas y de inventario."
      sections={sections}
    />
  );
}
