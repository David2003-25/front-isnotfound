import type { ActualizarEmpresa, Empresa } from '../types/empresa'
import { httpClient } from './httpClient';
export const empresaService={actualizar:(data:ActualizarEmpresa)=>httpClient<Empresa>('/api/empresa/actualizar',{method:'PATCH',data}),subirLogo:(file:File)=>{const data=new FormData();data.append('logo',file);return httpClient<Empresa>('/api/empresa/logo',{method:'POST',data});}};
