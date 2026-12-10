import { useState } from 'react';
import { WarehouseDistribution } from '../../components/comercial/WarehouseDistribution';
import { validDistribution, type AlmacenDistribucion } from '../../components/comercial/distribucionAlmacen';
import { Button } from '../../components/ui/Button';
import { Dialog } from '../../components/ui/Dialog';
import type { Distribucion, ItemComercial } from '../../types/compras';

export function CompraDistribucionDialog({ item, warehouses, onClose, onSave, onDirtyChange }: {
  item: ItemComercial;
  warehouses: AlmacenDistribucion[];
  onClose: () => void;
  onSave: (rows: Distribucion[]) => void;
  onDirtyChange: (dirty: boolean) => void;
}) {
  const [rows, setRows] = useState(item.distribuciones);
  const valid = validDistribution(item.cantidad, rows, warehouses);

  return <Dialog isOpen title="Distribución por almacén" onClose={onClose} maxWidth="xl" compact flushBody>
    <div className="min-h-0 overflow-y-auto px-5 py-4">
      <WarehouseDistribution name={item.nombre} code={item.codigo} quantity={item.cantidad}
        unit={item.unidad} rows={rows} warehouses={warehouses} onChange={next => {
          setRows(next);
          onDirtyChange(JSON.stringify(next) !== JSON.stringify(item.distribuciones));
        }}/>
    </div>
    <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-slate-200 px-5 py-3">
      <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
      <Button type="button" disabled={!valid} onClick={() => { if (valid) onSave(rows); }}>Guardar distribución</Button>
    </div>
  </Dialog>;
}
