import { ClipboardList, Warehouse, Layers, History } from 'lucide-react';
import { PageContainer } from '../../components/layout/PageContainer';
import { PageHeader } from '../../components/layout/PageHeader';
import { ModuleCard } from '../../components/layout/ModuleCard';
import { ModuleGrid } from '../../components/layout/ModuleGrid';
import { useAuth } from '../../context/AuthContext';
export function ReportesView(){const {hasModule}=useAuth();return <PageContainer header={<PageHeader title="Reportes" description="Seleccione el tipo de informe que desea consultar."/>}><ModuleGrid>{hasModule('ALMACENES')&&<><ModuleCard title="Stock" description="Consulta existencias y disponibilidad de tu sucursal." icon={Layers} to="/reportes/stock"/><ModuleCard title="Almacenes" description="Consulta los productos y existencias de cada almacén." icon={Warehouse} to="/reportes/almacenes"/><ModuleCard title="Kardex" description="Consulta el historial de movimientos de inventario." icon={History} to="/reportes/kardex"/></>}{hasModule('USUARIOS')&&<ModuleCard title="Auditoría" description="Trazabilidad de las operaciones y cambios realizados en el sistema." icon={ClipboardList} to="/reportes/auditoria"/>}</ModuleGrid></PageContainer>}
