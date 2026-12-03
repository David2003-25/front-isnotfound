import { useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolveAssetUrl } from '../../services/httpClient';
export function ImagePlaceholder({src,alt,large=false}:{src?:string|null;alt:string;large?:boolean}){const [failed,setFailed]=useState<string|null>(null);const url=resolveAssetUrl(src)??null;return <div className={`${large?'size-24 rounded-xl':'size-12 rounded-full'} shrink-0 overflow-hidden bg-slate-100 flex items-center justify-center`}>{url&&failed!==url?<img src={url} alt={alt} className="size-full object-cover" onError={()=>setFailed(url)}/>:<div className="flex flex-col items-center text-slate-400"><ImageOff size={large?26:17}/><span className="text-[8px]">SIN FOTO</span></div>}</div>}
