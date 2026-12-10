import type { DocumentoVenta, ProformaResponse, VentaResponse } from '../../types/ventas';
import { etiquetaCodigo, presentacionEstado } from '../../components/data/estados.ts';
import type { TipoVenta } from '../../services/ventasService';

export const esVenta = (doc: DocumentoVenta): doc is VentaResponse => 'fechaVenta' in doc;
export const esProforma = (doc: DocumentoVenta): doc is ProformaResponse => 'fechaProforma' in doc;
export const estadoProforma = (doc: ProformaResponse) => presentacionEstado('proforma', doc.estado).label;
export const estadoDespacho = (doc: VentaResponse) => presentacionEstado('venta', doc.estado).label;
export const formaPago = (doc: VentaResponse) => doc.formaPago === 'CREDITO' ? 'Crédito' : etiquetaCodigo(doc.formaPago);
export const importeEmitido = (doc: DocumentoVenta) => esVenta(doc) ? doc.importeTotalOriginal : doc.importeTotal;
export const importeListado = (doc: DocumentoVenta) => esVenta(doc) ? doc.importeVigente : doc.importeTotal;
export const puedeGestionarProforma = (doc: ProformaResponse, canSell: boolean) => canSell && doc.estado === 'VIGENTE';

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
  return registroComunValido(doc) && textoPresente(doc.estado)
    && textoPresente(doc.fechaProforma) && (doc.fechaVencimiento === null || textoPresente(doc.fechaVencimiento))
    && Number.isFinite(doc.importeTotal);
}

export function ventaRegistradaValida(doc: VentaResponse) {
  return registroComunValido(doc) && textoPresente(doc.estado) && textoPresente(doc.fechaVenta)
    && (doc.formaPago === 'CONTADO' || doc.formaPago === 'CREDITO') && Number.isFinite(doc.importeTotalOriginal)
    && doc.detalles.every(d => d && Number.isFinite(d.cantidadPendiente))
    && (doc.factura === null || (textoPresente(doc.factura?.id) && textoPresente(doc.factura.numeroCompleto)));
}

export interface RegistroDocumento {
  id: string | null;
  documento: DocumentoVenta | null;
}

export function resumenDisponible(doc: DocumentoVenta | null, tipo: TipoVenta): doc is DocumentoVenta {
  if (!doc || typeof doc !== 'object') return false;
  const valid = tipo === 'venta' ? esVenta(doc) && ventaRegistradaValida(doc) : esProforma(doc) && proformaRegistradaValida(doc);
  return valid && [doc.subtotal, doc.descuento, doc.igv].every(Number.isFinite)
    && doc.detalles.every(item => item && textoPresente(item.id) && textoPresente(item.productoNombre)
      && Number.isFinite(item.cantidad) && Number.isFinite(item.total));
}

export function registroDocumento(doc: DocumentoVenta | null | undefined, tipo: TipoVenta): RegistroDocumento {
  const id = doc?.id ?? null;
  const documento = doc ?? null;
  return { id: textoPresente(id) ? id : null, documento: resumenDisponible(documento, tipo) ? documento : null };
}
