import { Input } from '../ui/Input';
export function ImageUpload({onChange,disabled=false}:{onChange:(file:File)=>void;disabled?:boolean}){return <Input label="Seleccionar fotografía" type="file" accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={e=>{const file=e.target.files?.[0];if(file)onChange(file);e.target.value=''}}/>}
