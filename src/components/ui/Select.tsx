import {ChevronDown,ArrowDownUp,ListFilter,Package,Warehouse,UserRound,Layers} from 'lucide-react';
import {useFilterStyle} from '../layout/FilterBar';
import { useId, type SelectHTMLAttributes } from 'react';
export function Select({label,options,id,...props}:SelectHTMLAttributes<HTMLSelectElement>&{label?:string;options:readonly {value:string;label:string}[]}) {
 const compact=useFilterStyle();
 const hint=(props['aria-label']??label??options[0]?.label??'').toLowerCase();
 const Icon=/orden|reciente|antiguo/.test(hint)?ArrowDownUp:/producto/.test(hint)?Package:/almac/.test(hint)?Warehouse:/usuario/.test(hint)?UserRound:/módulo|categoria|categoría/.test(hint)?Layers:ListFilter;
 const generatedId=useId(); const fieldId=id??generatedId;
 if(compact)return <div className="erp-filter-select min-w-0">{label&&<label htmlFor={fieldId} className="block text-xs font-medium text-slate-700 mb-1">{label}</label>}<div className="relative"><Icon size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500"/><select {...props} id={fieldId} aria-label={props['aria-label']??(label?undefined:options[0]?.label||'Filtrar')} className={`erp-filter-control w-full appearance-none pl-8 pr-7 ${props.className??''}`}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select><ChevronDown size={14} className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-slate-500"/></div></div>;
 return <div className="min-w-0">{label&&<label htmlFor={fieldId} className="block text-xs font-medium text-slate-700 mb-1.5">{label}</label>}<select {...props} id={fieldId} className={`w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-primary/20 ${props.className??''}`}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select></div>;
}
