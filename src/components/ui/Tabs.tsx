export function Tabs<T extends string>({items,value,onChange}:{items:readonly {value:T;label:string}[];value:T;onChange:(value:T)=>void}) {
 return <nav aria-label="Secciones" className="flex gap-1 border-b border-slate-200">{items.map(item=><button key={item.value} type="button" aria-current={value===item.value?'page':undefined} onClick={()=>onChange(item.value)} className={`px-4 py-2.5 text-[13px] border-b-2 font-medium cursor-pointer ${value===item.value?'border-primary text-primary':'border-transparent text-slate-500 hover:text-slate-800'}`}>{item.label}</button>)}</nav>;
}
