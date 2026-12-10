import { esAfectacionIgv } from '../../components/comercial/afectacionIgv';
import {AdvancedFilters,optionsFrom} from '../../components/layout/AdvancedFilters';
import {Input} from '../../components/ui/Input';
import {useState} from 'react';
import {Plus,RefreshCw} from 'lucide-react';
import {PageContainer} from '../../components/layout/PageContainer';
import {PageToolbar} from '../../components/layout/PageToolbar';
import {FilterBar} from '../../components/layout/FilterBar';
import {SearchInput} from '../../components/ui/SearchInput';
import {Select} from '../../components/ui/Select';
import {IconButton} from '../../components/ui/IconButton';
import {Button} from '../../components/ui/Button';
import {QueryState} from '../../components/ui/QueryState';
import {EstadoConfirmDialog} from '../../components/data/EstadoConfirmDialog';
import {useResource} from '../../hooks/useResource';
import {useEstadoRegistro} from '../../hooks/useEstadoRegistro';
import {catalogoService} from '../../services/catalogoService';
import { EmptyRecords } from '../../components/data/EmptyRecords';
import {ProductCard} from './ProductCard';
import {ProductForm} from './ProductForm';
import { useNavigate, useParams } from 'react-router-dom';
import { ProductoDetalleModal } from './ProductoDetalleModal';
import type {Producto} from '../../types/catalogo';
export function ProductosView(){
  const { id } = useParams();
  const navigate = useNavigate();
  const [detailId, setDetailId] = useState<string | null>(null);
  const currentDetailId = id ?? detailId;

  function closeDetail() {
    setDetailId(null);
    if (id) navigate('/productos', { replace: true });
  }

  const resource=useResource<Producto[]>('/api/producto/listarTodo');const [search,setSearch]=useState('');const [status,setStatus]=useState('Todos');const [order,setOrder]=useState('Nombre A–Z');const [cat,C]=useState(''),[unit,U]=useState(''),[level,L]=useState(''),[min,M]=useState(''),[max,X]=useState('');const [form,setForm]=useState<Producto|null|undefined>(undefined);const estado=useEstadoRegistro((id,activo)=>catalogoService.estado('/api/producto',id,activo),resource.reload);const rows=(resource.data??[]).filter(p=>`${p.nombre} ${p.codigoProducto} ${p.categoriaNombre} ${p.unidadMedidaNombre}`.toLowerCase().includes(search.trim().toLowerCase())&&(!cat||p.categoriaNombre===cat)&&(!unit||p.unidadMedidaNombre===unit)&&(!level||(level==='low'?p.stockDisponible<=p.stockMinimo:p.stockDisponible>p.stockMinimo))&&(!min||(p.precioUnitarioVenta!=null&&p.precioUnitarioVenta>=Number(min)))&&(!max||(p.precioUnitarioVenta!=null&&p.precioUnitarioVenta<=Number(max)))&&(status==='Todos'||(status==='Activo'&&p.estado)||(status==='Inactivo'&&!p.estado)||(status==='Stock bajo'&&p.estado&&p.stockDisponible<=p.stockMinimo)||(status==='Stock normal'&&p.estado&&p.stockDisponible>p.stockMinimo))).sort((a,b)=>order==='Nombre A–Z'?a.nombre.localeCompare(b.nombre):order==='Nombre Z–A'?b.nombre.localeCompare(a.nombre):order==='Menor stock'?a.stockDisponible-b.stockDisponible:order==='Mayor stock'?b.stockDisponible-a.stockDisponible:order==='Menor precio'?(a.precioUnitarioVenta??0)-(b.precioUnitarioVenta??0):(b.precioUnitarioVenta??0)-(a.precioUnitarioVenta??0));return <PageContainer header={<><PageToolbar filters={<FilterBar><SearchInput value={search} onChange={setSearch} placeholder="Buscar producto..."/><Select aria-label="Ordenar" value={order} onChange={e=>setOrder(e.target.value)} options={['Nombre A–Z','Nombre Z–A','Menor precio','Mayor precio','Menor stock','Mayor stock'].map(v=>({value:v,label:v}))}/><Select aria-label="Estado" value={status} onChange={e=>setStatus(e.target.value)} options={['Todos','Activo','Inactivo'].map(v=>({value:v,label:v}))}/><AdvancedFilters count={[cat,unit,level,min,max].filter(Boolean).length}><Select label="Categoría" value={cat} onChange={e=>C(e.target.value)} options={optionsFrom((resource.data??[]).map(p=>p.categoriaNombre),'Todas')}/><Select label="Unidad de medida" value={unit} onChange={e=>U(e.target.value)} options={optionsFrom((resource.data??[]).map(p=>p.unidadMedidaNombre),'Todas')}/><Select label="Nivel de stock" value={level} onChange={e=>L(e.target.value)} options={[{value:'',label:'Todos'},{value:'low',label:'Stock bajo'},{value:'normal',label:'Stock normal'}]}/><Input type="number" min="0" label="Precio mínimo" value={min} onChange={e=>M(e.target.value)}/><Input type="number" min="0" label="Precio máximo" value={max} onChange={e=>X(e.target.value)}/></AdvancedFilters><IconButton label="Actualizar listado" onClick={()=>{setSearch('');setStatus('Todos');setOrder('Nombre A–Z');C('');U('');L('');M('');X('');resource.reload()}}><RefreshCw size={16}/></IconButton></FilterBar>}><Button onClick={()=>setForm(null)}><Plus size={16}/>Nuevo producto</Button></PageToolbar></>}><QueryState {...resource} error={resource.error || ((resource.data ?? []).some(p => !esAfectacionIgv(p.tipoAfectacionIgv)) ? 'Hay productos con afectación tributaria inválida. Actualiza el listado o corrige su afectación al editar.' : '')}/>{!resource.loading&&!resource.error&&<div className="space-y-2">{rows.map(p=><ProductCard key={p.id} producto={p} onDetail={() => setDetailId(p.id)} onEdit={()=>setForm(p)} onToggle={()=>estado.setTarget(p)}/>)}{!rows.length&&<EmptyRecords/>}</div>}{form!==undefined&&<ProductForm row={form} onClose={()=>setForm(undefined)} onSaved={resource.reload}/>}<EstadoConfirmDialog target={estado.target} busy={estado.busy} onClose={()=>estado.setTarget(null)} onConfirm={estado.confirm}/>
  {currentDetailId && <ProductoDetalleModal key={currentDetailId} productoId={currentDetailId} onClose={closeDetail} onSaved={resource.reload}/>}
</PageContainer>}
