import { Truck, ArrowLeftRight, PackageOpen, SlidersHorizontal } from 'lucide-react';
import {PageContainer} from '../../components/layout/PageContainer';
import {PageHeader} from '../../components/layout/PageHeader';
import {ModuleCard} from '../../components/layout/ModuleCard';
import {ModuleGrid} from '../../components/layout/ModuleGrid';
export function MovimientosView(){return <PageContainer header={<PageHeader title="Movimientos" description="Gestiona las operaciones logísticas y de inventario."/>}><ModuleGrid>{[
{title:'Guías de remisión',description:'Gestiona los despachos y documentos de traslado.',icon:Truck,to:'/movimientos/gre'},
{title:'Traslados',description:'Transfiere productos entre almacenes.',icon:ArrowLeftRight,to:'/movimientos/traslados'},
{title:'Devoluciones',description:'Registra y evalúa productos devueltos.',icon:PackageOpen,to:'/movimientos/devoluciones'},
{title:'Ajustes',description:'Regulariza las existencias de los almacenes.',icon:SlidersHorizontal,to:'/movimientos/ajustes'}].map(m=><ModuleCard key={m.to} {...m}/>)}</ModuleGrid></PageContainer>}
