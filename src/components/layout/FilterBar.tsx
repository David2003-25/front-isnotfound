import {createContext,useContext,type ReactNode} from 'react';
export const FilterStyleContext=createContext(false);
export function useFilterStyle(){return useContext(FilterStyleContext)}
export function FilterBar({children,align='left'}:{children:ReactNode;align?:'left'|'right'}){return <FilterStyleContext.Provider value={true}><div className={`erp-filter-bar flex flex-wrap items-center gap-2 rounded-[14px] border border-slate-200 bg-white p-3 ${align==='right'?'justify-end':''}`}>{children}</div></FilterStyleContext.Provider>}
