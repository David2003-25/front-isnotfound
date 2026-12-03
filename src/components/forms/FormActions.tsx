import { Button } from '../ui/Button';
export function FormActions({busy,onCancel}:{busy:boolean;onCancel:()=>void}) {return <div className="flex justify-end gap-2 pt-3"><Button type="button" variant="outline" disabled={busy} onClick={onCancel}>Cancelar</Button><Button type="submit" isLoading={busy}>Guardar cambios</Button></div>}
