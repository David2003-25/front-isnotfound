
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fechaDocumento, importeDocumento, nombreMoneda, precioDocumento } from '../../components/comercial/formatoDocumento';
import { PageContainer } from '../../components/layout/PageContainer';
import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { DataTable } from '../../components/data/DataTable';
import { DetailField } from '../../components/data/DetailField';
import { useToast } from '../../hooks/useToast';
import { comprasService } from '../../services/comprasService';
import type { PedidoResponse } from '../../types/compras';

export function PedidoDetalleView({
  pedido,
  onReload,
}: {
  pedido: PedidoResponse;
  onReload: () => void;
}) {
  const nav = useNavigate();
  const toast = useToast();
  const [cancelOpen, setCancelOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const money = (value: number) => importeDocumento(value, pedido.moneda);
  async function cancel() {
    if (busy || pedido.estado !== 'REGISTRADO') return;
    setBusy(true);
    try {
      await comprasService.cancelarPedido(pedido.id);
      toast.success('Pedido cancelado.');
      setCancelOpen(false);
      onReload();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'No se pudo cancelar.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <PageContainer header={null} scrollable={false}>
      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">

        {/* Columna principal */}
        <div className="min-w-0 space-y-4">

          {/* Información general */}
          <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">

            <h2 className="text-sm font-semibold text-slate-900">
              Información general
            </h2>

            <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-3">

              <DetailField
                label="Número de pedido"
                value={pedido.numeroCompleto}
              />

              <div className="sm:col-span-2">
                <DetailField
                  label="Proveedor"
                  value={pedido.proveedorRazonSocial}
                />
              </div>

              <DetailField
                label="Fecha de registro"
                value={fechaDocumento(pedido.fechaRegistro)}
              />

              <DetailField
                label="Fecha estimada de llegada"
                value={fechaDocumento(pedido.fechaEstimada)}
              />

              <DetailField
                label="Moneda"
                value={nombreMoneda(pedido.moneda)}
              />

            </div>
          </section>

          {/* Productos */}
          <section className="min-w-0 space-y-3 rounded-xl border border-slate-200 bg-white p-4">

            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Productos
              </h2>

              <span className="text-xs text-slate-500">
                {pedido.detalles.length}{' '}
                {pedido.detalles.length === 1
                  ? 'producto'
                  : 'productos'}
              </span>
            </div>

            <DataTable
              rows={pedido.detalles}
              columns={[
                {
                  key: 'producto',
                  label: 'Producto',
                  render: item => (
                    <div className="space-y-0.5">
                      <p className="font-medium text-slate-900">
                        {item.productoNombre}
                      </p>

                      <p className="text-xs text-slate-500">
                        {item.codigoProducto}
                      </p>
                    </div>
                  ),
                },
                {
                  key: 'cantidad',
                  label: 'Cantidad',
                  align: 'number',
                  render: item => (
                    <span className="whitespace-nowrap">
                      {item.cantidad} {item.unidadBase}
                    </span>
                  ),
                },
                {
                  key: 'precio',
                  label: 'Precio unit.',
                  align: 'number',
                  render: item => (
                    <span className="whitespace-nowrap">
                      {precioDocumento(item.precioUnitario, pedido.moneda)}
                    </span>
                  ),
                },
                {
                  key: 'descuento',
                  label: 'Descuento',
                  align: 'number',
                  render: item => (
                    <span className="whitespace-nowrap">
                      {money(item.descuento)}
                    </span>
                  ),
                },
                {
                  key: 'total',
                  label: 'Total',
                  align: 'number',
                  render: item => (
                    <span className="whitespace-nowrap font-medium">
                      {money(item.total)}
                    </span>
                  ),
                },
              ]}
            />

          </section>
        </div>

        {/* Resumen económico */}
        <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 lg:sticky lg:top-0">

          <h2 className="text-sm font-semibold text-slate-900">
            Resumen del pedido
          </h2>

          <div className="space-y-3">

            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                Subtotal
              </p>
              <p className="text-sm font-medium tabular-nums">
                {money(pedido.subtotal)}
              </p>
            </div>

            <div className="space-y-1">
              <p className="text-xs text-slate-500">
                Descuentos
              </p>
              <p className="text-sm font-medium tabular-nums">
                {money(pedido.descuentos)}
              </p>
            </div>

            <div className="border-t border-slate-200 pt-3">
              <p className="text-xs text-slate-500">
                Importe total
              </p>

              <p className="mt-1 text-2xl font-semibold tabular-nums text-[#0058bc]">
                {money(pedido.importeTotal)}
              </p>
            </div>

          </div>

          {pedido.estado === 'REGISTRADO' && (
            <div className="space-y-2 border-t border-slate-200 pt-3">
              <Button
                className="w-full"
                onClick={() =>
                  nav(
                    `/compras/nuevo?pedido=${encodeURIComponent(pedido.id)}`
                  )
                }
              >
                Registrar compra
              </Button>
              <Button type="button" variant="outline" className="w-full" onClick={() => setCancelOpen(true)}>Cancelar pedido</Button>
            </div>
          )}

        </aside>
      </div>
      <ConfirmDialog isOpen={cancelOpen && pedido.estado === 'REGISTRADO'} title="Cancelar pedido"
        message="El pedido quedará cancelado y no podrá generar una compra." variant="danger" isLoading={busy}
        onClose={() => { if (!busy) setCancelOpen(false); }} onConfirm={cancel}/>
    </PageContainer>
  );
}
