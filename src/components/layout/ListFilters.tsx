import type { ReactNode } from 'react';
import { RefreshCw } from 'lucide-react';
import { FilterBar } from './FilterBar';
import { SearchInput } from '../ui/SearchInput';
import { Select } from '../ui/Select';
import { IconButton } from '../ui/IconButton';
export function ListFilters({search,onSearch,status,onStatus,order,onOrder,onReload,children}:{search:string;onSearch:(v:string)=>void;status:string;onStatus:(v:string)=>void;order:string;onOrder:(v:string)=>void;onReload:()=>void;children?:ReactNode}){return <FilterBar><SearchInput value={search} onChange={onSearch}/><Select aria-label="Ordenar por" value={order} onChange={e=>onOrder(e.target.value)} options={[{value:'asc',label:'Ordenar: A–Z'},{value:'desc',label:'Ordenar: Z–A'}]}/><Select aria-label="Estado" value={status} onChange={e=>onStatus(e.target.value)} options={[{value:'todos',label:'Todos'},{value:'activo',label:'Activo'},{value:'inactivo',label:'Inactivo'}]}/>{children}<IconButton label="Actualizar listado" onClick={()=>{onSearch('');onStatus('todos');onOrder('asc');onReload()}}><RefreshCw size={16}/></IconButton></FilterBar>}
