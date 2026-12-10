import type { DocumentoVenta, ProformaResponse, VentaResponse } from '../../types/ventas';

const estadosProforma = {
  VIGENTE: 'Vigente', ATENDIDA: 'Atendida', VENCIDA: 'Vencida', CANCELADA: 'Cancelada',
} satisfies Record<ProformaResponse['estado'], string>;

const estadosVenta = {
  PENDIENTE_DESPACHO: 'Pendiente de despacho', DESPACHO_PARCIAL: 'Despacho parcial', DESPACHADA: 'Despachada',
  CERRADA_CON_CANCELACION: 'Cerrada con cancelación', CANCELADA: 'Cancelada',
} satisfies Record<VentaResponse['estado'], string>;

export const esVenta = (doc: DocumentoVenta): doc is VentaResponse => 'fechaVenta' in doc;
export const esProforma = (doc: DocumentoVenta): doc is ProformaResponse => 'fechaProforma' in doc;
export const estadoProforma = (doc: ProformaResponse) => estadosProforma[doc.estado];
export const estadoDespacho = (doc: VentaResponse) => estadosVenta[doc.estado];
export const formaPago = (doc: VentaResponse) => doc.formaPago === 'CONTADO' ? 'Contado' : 'Crédito';

export const accionesVenta = [
  { key: 'gre', label: 'Generar GRE' },
  { key: 'nc', label: 'Nota de crédito' },
  { key: 'nd', label: 'Nota de débito' },
] as const;

export type AccionVenta = typeof accionesVenta[number]['key'];

export function accionDisponible(doc: VentaResponse, action: AccionVenta, canSell: boolean, canDispatch: boolean) {
  return action === 'gre'
    ? canDispatch && doc.detalles.some(d => d.cantidadPendiente > 0)
    : canSell && !!doc.factura?.id;
}

const textoPresente = (value: unknown) => typeof value === 'string' && value.trim().length > 0;

function registroComunValido(doc: DocumentoVenta) {
  return !!doc && textoPresente(doc.id) && textoPresente(doc.numeroCompleto)
    && textoPresente(doc.clienteRazonSocial) && (doc.moneda === 'PEN' || doc.moneda === 'USD')
    && Array.isArray(doc.detalles) && doc.detalles.length > 0;
}

export function proformaRegistradaValida(doc: ProformaResponse) {
  return registroComunValido(doc) && Object.hasOwn(estadosProforma, doc.estado)
    && textoPresente(doc.fechaProforma) && (doc.fechaVencimiento === null || textoPresente(doc.fechaVencimiento))
    && Number.isFinite(doc.importeTotal);
}

export function ventaRegistradaValida(doc: VentaResponse) {
  return registroComunValido(doc) && Object.hasOwn(estadosVenta, doc.estado) && textoPresente(doc.fechaVenta)
    && (doc.formaPago === 'CONTADO' || doc.formaPago === 'CREDITO') && Number.isFinite(doc.importeTotalOriginal)
    && doc.detalles.every(d => d && Number.isFinite(d.cantidadPendiente))
    && (doc.factura === null || (textoPresente(doc.factura?.id) && textoPresente(doc.factura.numeroCompleto)));
}
