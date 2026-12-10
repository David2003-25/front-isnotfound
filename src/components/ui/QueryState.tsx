import { Alert } from './Alert';
import { Button } from './Button';
import { Spinner } from './Spinner';
export function QueryState({loading,error,reload}:{loading:boolean;error:string;reload:()=>void}) {if(loading)return <div className="flex justify-center p-8"><Spinner/></div>;if(error)return <div className="space-y-2"><Alert type="error" message={error}/><Button type="button" variant="outline" onClick={reload}>Reintentar</Button></div>;return null;}
