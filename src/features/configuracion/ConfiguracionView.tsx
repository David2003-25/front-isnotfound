import { Building2, MapPin, Warehouse, FileDigit, ShieldCheck, Layers, Ruler } from 'lucide-react';
import { ModuleOverview } from '../../components/layout/ModuleOverview';
import { useAuth } from '../../context/AuthContext';
import type { ModuloCodigo } from '../../types/auth';
import type { ModuleCardProps } from '../../components/layout/ModuleCard';
const sections: (ModuleCardProps & {module:ModuloCodigo})[] = [
  { title: 'Empresa', description: 'Gestiona la información general de la empresa.', icon: Building2, module: 'EMPRESA', to: '/configuracion/empresa' },
  { title: 'Sucursales', description: 'Administra los establecimientos y sus ubicaciones.', icon: MapPin, module: 'EMPRESA', to: '/configuracion/sucursales' },
  { title: 'Almacenes', description: 'Gestiona los almacenes y sus responsables.', icon: Warehouse, module: 'EMPRESA', to: '/configuracion/almacenes' },
  { title: 'Series', description: 'Configura las series y correlativos de los documentos.', icon: FileDigit, module: 'EMPRESA', to: '/configuracion/series' },
  { title:'Roles', description:'Administra los roles y módulos autorizados.', icon:ShieldCheck, to:'/configuracion/roles', module:'USUARIOS' },
  {title:'Categorías',description:'Gestiona las categorías del catálogo.',icon:Layers,module:'PRODUCTOS',to:'/configuracion/categorias'},
  {title:'Unidades de medida',description:'Administra las unidades base del catálogo.',icon:Ruler,module:'PRODUCTOS',to:'/configuracion/unidades'},
];

export function ConfiguracionView() {
  const {hasModule}=useAuth();
  return (
    <ModuleOverview
      title="Configuración"
      description="Administra la información y estructura de la empresa."
      sections={sections.filter(section => hasModule(section.module))}
    />
  );
}
