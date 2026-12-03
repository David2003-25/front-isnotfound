import { Search } from 'lucide-react';
import { Input } from './Input';
export function SearchInput({value,onChange,placeholder='Buscar...'}:{value:string;onChange:(value:string)=>void;placeholder?:string}) {return <div className="w-64 min-w-0 filter-search"><Input aria-label={placeholder} placeholder={placeholder} value={value} onChange={e=>onChange(e.target.value)} leftIcon={<Search size={15}/>} /></div>}
