import { ClipboardList, Warehouse, Layers, History } from 'lucide-react';
import { ModuleOverview } from '../../components/layout/ModuleOverview';
import { useAuth } from '../../context/AuthContext';
import type { ModuleCardProps } from '../../components/layout/ModuleCard';
import type { ModuloCodigo } from '../../types/auth';

const sections: (ModuleCardProps & { module: ModuloCodigo })[] = [
  { title: 'Stock', description: 'Consulta existencias y disponibilidad de tu sucursal.', icon: Layers, to: '/reportes/stock', module: 'ALMACENES' },
  { title: 'Almacenes', description: 'Consulta los productos y existencias de cada almacén.', icon: Warehouse, to: '/reportes/almacenes', module: 'ALMACENES' },
  { title: 'Kardex', description: 'Consulta el historial de movimientos de inventario.', icon: History, to: '/reportes/kardex', module: 'ALMACENES' },
  { title: 'Auditoría', description: 'Trazabilidad de las operaciones y cambios realizados en el sistema.', icon: ClipboardList, to: '/reportes/auditoria', module: 'USUARIOS' },
];

export function ReportesView() {
  const { hasModule } = useAuth();
  return (
    <ModuleOverview
      title="Reportes"
      description="Seleccione el tipo de informe que desea consultar."
      sections={sections.filter(section => hasModule(section.module))}
    />
  );
}
