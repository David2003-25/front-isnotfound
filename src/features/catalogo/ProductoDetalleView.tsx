import {useState} from 'react';
import {useParams} from 'react-router-dom';
import {PageContainer} from '../../components/layout/PageContainer';
import {PageToolbar} from '../../components/layout/PageToolbar';
import {BackLink} from '../../components/layout/BackLink';
import {Tabs} from '../../components/ui/Tabs';
import {Button} from '../../components/ui/Button';
import {QueryState} from '../../components/ui/QueryState';
import {FormSection} from '../../components/forms/FormSection';
import {DetailField} from '../../components/data/DetailField';
import {StatusBadge} from '../../components/data/StatusBadge';
import {DataTable} from '../../components/data/DataTable';
import {StockSummary} from '../../components/data/StockSummary';
import {ImagePlaceholder} from '../../components/ui/ImagePlaceholder';
import {useResource} from '../../hooks/useResource';
import {ProductForm} from './ProductForm';
import {PresentacionesPanel} from './PresentacionesPanel';
import {ProveedoresPanel} from './ProveedoresPanel';
import type {Producto,StockAlmacen} from '../../types/catalogo';
const tabs=['Información general','Presentaciones','Proveedores','Existencias'] as const;
function Existencias({producto:p}:{producto:Producto}){const resource=useResource<StockAlmacen[]>(`/api/inventario/stock/producto/${p.id}`);return <div className="space-y-3"><StockSummary fisico={p.stockFisico} disponible={p.stockDisponible} reservado={p.stockReservado} revision={p.stockRevision}/><QueryState {...resource}/>{!resource.loading&&!resource.error&&<DataTable rows={resource.data??[]} columns={[{key:'almacen',label:'Almacén',render:r=>r.almacenCodigo},{key:'fisico',label:'Físico',render:r=>r.stockFisico},{key:'revision',label:'En revisión',render:r=>r.stockRevision}]}/>}<p className="text-xs text-slate-500">La reserva corresponde a tu sucursal. No se distribuye por almacén.</p></div>}
export function ProductoDetalleView(){const {id}=useParams();const resource=useResource<Producto>(id?`/api/producto/buscar/${id}`:null);const [tab,setTab]=useState<typeof tabs[number]>('Información general');const [edit,setEdit]=useState(false);const p=resource.data;return <PageContainer header={<><PageToolbar backLink={<BackLink to="/productos" label="Volver a Productos"/>}>{p&&<Button onClick={()=>setEdit(true)}>Editar producto</Button>}</PageToolbar>{p&&<Tabs<typeof tabs[number]> items={tabs.map(v=>({value:v,label:v}))} value={tab} onChange={setTab}/>}</>}><QueryState {...resource}/>{p&&!resource.loading&&!resource.error&&<>{tab==='Información general'?<><div className="rounded-xl border border-slate-200 bg-white p-4 flex items-center gap-4"><ImagePlaceholder src={p.fotoUrl} alt={p.nombre} large/><div><p className="text-sm font-medium">{p.nombre}</p><p className="text-xs text-slate-500">{p.categoriaNombre}</p><p className="text-xl font-semibold text-primary mt-2">{p.precioUnitarioVenta==null?'Sin precio':`S/ ${p.precioUnitarioVenta}`}</p></div></div><FormSection title="Información general"><DetailField label="Código" value={p.codigoProducto}/><DetailField label="Unidad base" value={p.unidadMedidaNombre}/><DetailField label="Categoría" value={p.categoriaNombre}/><DetailField label="Stock mínimo de tu sucursal" value={p.stockMinimo}/><DetailField label="Peso unitario" value={p.pesoUnitario}/><DetailField label="Estado" value={<StatusBadge active={p.estado}/>}/></FormSection></>:tab==='Presentaciones'?<PresentacionesPanel producto={p}/>:tab==='Proveedores'?<ProveedoresPanel producto={p}/>:<Existencias producto={p}/>}</>}{edit&&p&&<ProductForm row={p} onClose={()=>setEdit(false)} onSaved={resource.reload}/>}</PageContainer>}
