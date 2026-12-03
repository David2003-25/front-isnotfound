import { EmpresaView } from './EmpresaView';
import { SucursalesView } from './SucursalesView';
import { AlmacenesView } from './AlmacenesView';
import { SeriesView } from './SeriesView';
export function ConfiguracionSectionView({section}:{section:'Empresa'|'Sucursales'|'Almacenes'|'Series'}) {
 if(section==='Sucursales')return <SucursalesView/>;
 if(section==='Almacenes')return <AlmacenesView/>;
 if(section==='Series')return <SeriesView/>;
 return <EmpresaView/>;
}
