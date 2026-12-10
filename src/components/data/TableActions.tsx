import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { EllipsisVertical, Pencil, Power } from 'lucide-react';
import { IconButton } from '../ui/IconButton';
export function TableActions({active,onEdit,onToggle,extra=[]}:{active?:boolean;onEdit?:()=>void;onToggle?:()=>void;extra?:{label:string;onClick:()=>void}[]}) {
 const ref=useRef<HTMLDivElement>(null); const menu=useRef<HTMLDivElement>(null); const [pos,setPos]=useState<{top:number;left:number;container:Element}|null>(null);
 useEffect(()=>{if(!pos)return;const close=()=>setPos(null);const outside=(e:PointerEvent)=>{if(!ref.current?.contains(e.target as Node)&&!menu.current?.contains(e.target as Node))close()};const key=(e:KeyboardEvent)=>{
   if(e.key!=='Escape')return;
   if(pos.container!==document.body){e.preventDefault();e.stopPropagation();ref.current?.querySelector('button')?.focus();}
   close();
 };if(pos.container!==document.body)menu.current?.querySelector('button')?.focus();document.addEventListener('pointerdown',outside);document.addEventListener('keydown',key);window.addEventListener('scroll',close,true);window.addEventListener('resize',close);return()=>{document.removeEventListener('pointerdown',outside);document.removeEventListener('keydown',key);window.removeEventListener('scroll',close,true);window.removeEventListener('resize',close)}},[pos]);
 const action=(fn:()=>void)=>{ref.current?.querySelector('button')?.focus({preventScroll:true});setPos(null);fn()};
 return <div ref={ref} className="flex justify-end"><IconButton label="Acciones" aria-expanded={!!pos} onClick={e=>{const r=e.currentTarget.getBoundingClientRect();setPos(pos?null:{top:Math.min(r.bottom+4,Math.max(8,window.innerHeight-((extra.length+(onEdit?1:0)+(onToggle?1:0))*34+16))),left:Math.max(8,r.right-152),container:e.currentTarget.closest('[role="dialog"]')??document.body})}}><EllipsisVertical size={17}/></IconButton>{pos&&createPortal(<div ref={menu} style={{top:pos.top,left:pos.left}} className="fixed z-40 w-38 rounded-lg border border-slate-200 bg-white p-1 shadow-lg text-xs">{extra.map(item=><button key={item.label} type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-slate-100" onClick={()=>action(item.onClick)}>{item.label}</button>)}{onEdit&&<button type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-slate-100" onClick={()=>action(onEdit)}><Pencil size={14}/>Editar</button>}{onToggle&&<button type="button" className="flex w-full items-center gap-2 rounded px-3 py-2 hover:bg-slate-100" onClick={()=>action(onToggle)}><Power size={14}/>{active?'Desactivar':'Reactivar'}</button>}</div>,pos.container)}</div>
}
