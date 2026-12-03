import { Input } from '../ui/Input';
import type { Ubicacion } from '../../types/empresa';
const fields=[['ubigeo','Ubigeo',6],['departamento','Departamento',50],['provincia','Provincia',50],['distrito','Distrito',50]] as const;
export function UbicacionFields({value,onChange}:{value:Ubicacion;onChange:(key:keyof Ubicacion,value:string)=>void}){return <>{fields.map(([key,label,maxLength])=><Input key={key} id={`ubicacion-${key}`} label={label} maxLength={maxLength} value={value[key]??''} onChange={e=>onChange(key,e.target.value)}/>)}</>}
