import type { TipoAfeccion } from './catalogo';
import type { ImportesLineaRequest, Moneda } from './comercial';

export interface Cliente {id:string;ruc:string;razonSocial:string;correoElectronico:string|null;telefono:string|null;direccion:string|null;ubigeo:string|null;departamento:string|null;provincia:string|null;distrito:string|null;estado:boolean}
export type CrearClienteRequest = Omit<Cliente, 'id' | 'estado'>;
export type ActualizarClienteRequest = Partial<CrearClienteRequest> & { id: string };

interface DetalleProforma {
  id: string;
  productoId: string;
  productoCodigo: string;
  productoNombre: string;
  unidadBase: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  tipoAfeccion: TipoAfeccion | null;
  igv: number;
  total: number;
}

interface DetalleVenta extends DetalleProforma {
  cantidadDespachada: number;
  cantidadCancelada: number;
  cantidadPendiente: number;
  cantidadDevuelta: number;
  cantidadDevolvible: number;
  entregaNeta: number;
}

export interface DocumentoResumen {id:string;numeroCompleto:string;tipo:string;fecha:string;importeTotal:number|null;estado:string|null}

interface ComercialResponse {
  id: string;
  serieId: string;
  serie: string;
  correlativo: number;
  numeroCompleto: string;
  clienteId: string;
  clienteRazonSocial: string;
  usuarioId: string;
  usuarioNombre: string;
  moneda: Moneda;
  subtotal: number;
  descuento: number;
  igv: number;
}

export interface ProformaResponse extends ComercialResponse {
  fechaProforma: string;
  fechaVencimiento: string | null;
  estado: 'VIGENTE' | 'ATENDIDA' | 'VENCIDA' | 'CANCELADA';
  observaciones: string | null;
  importeTotal: number;
  detalles: DetalleProforma[];
}

export type FormaPago = 'CONTADO' | 'CREDITO';

export interface VentaResponse extends ComercialResponse {
  proformaId: string | null;
  fechaVenta: string;
  formaPago: FormaPago;
  estado: 'PENDIENTE_DESPACHO' | 'DESPACHO_PARCIAL' | 'DESPACHADA' | 'CERRADA_CON_CANCELACION' | 'CANCELADA';
  importeTotalOriginal: number;
  importeVigente: number;
  detalles: DetalleVenta[];
  factura: DocumentoResumen | null;
  guiasRemision: DocumentoResumen[];
  notasCredito: DocumentoResumen[];
  notasDebito: DocumentoResumen[];
  devoluciones: DocumentoResumen[];
}

export type DocumentoVenta = ProformaResponse | VentaResponse;

export interface ItemVentaRequest extends ImportesLineaRequest {
  productoId: string;
}

export interface ItemVenta extends ItemVentaRequest {
  id: string;
  nombre: string;
  unidad: string;
  descuento: string;
}

interface ComercialRequest {
  clienteId: string;
  moneda: Moneda;
  items: ItemVentaRequest[];
}

export interface CrearProformaRequest extends ComercialRequest {
  fechaVencimiento: string | null;
  observaciones: string | null;
}

export interface RegistrarVentaRequest extends ComercialRequest {
  proformaId: string | null;
  formaPago: FormaPago;
}

interface DetalleComprobante {
  id: string;
  detalleVentaId: string | null;
  detalleReferenciaId: string | null;
  codigoProducto: string;
  nombreProducto: string;
  unidadMedida: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  tipoAfeccion: TipoAfeccion | null;
  igv: number;
  total: number;
}

export interface Comprobante {
  id: string;
  numeroCompleto: string;
  tipoDocumento: string;
  serieId: string;
  correlativo: number;
  ventaId: string | null;
  comprobanteReferenciaId: string | null;
  fechaEmision: string;
  moneda: Moneda;
  subtotal: number;
  descuento: number;
  igv: number;
  importeTotal: number;
  motivo: string | null;
  observaciones: string | null;
  emisorRuc: string;
  emisorRazonSocial: string;
  emisorDireccion: string | null;
  receptorRuc: string;
  receptorRazonSocial: string;
  receptorDireccion: string | null;
  devolucionId: string | null;
  detalles: DetalleComprobante[];
}

export type MotivoNota = 'ANULACION_OPERACION' | 'CANCELACION_PARCIAL' | 'DESCUENTO' | 'DEVOLUCION' | 'CORRECCION_PRECIO';

interface NotaBase {
  facturaId: string;
  observaciones?: string | null;
}

interface DetalleNotaBase {
  detalleFacturaId: string;
  descripcionConcepto?: string | null;
}

export type NotaMonetariaRequest = NotaBase & {
  motivo: 'DESCUENTO' | 'CORRECCION_PRECIO';
  detalles: (DetalleNotaBase & { montoAjuste: string })[];
};

type NotaPorCantidad = NotaBase & { detalles: (DetalleNotaBase & { cantidad: string })[] };

export type NotaCreditoRequest =
  | NotaMonetariaRequest
  | (NotaBase & { motivo: 'ANULACION_OPERACION'; detalles: [] })
  | (NotaPorCantidad & { motivo: 'CANCELACION_PARCIAL' })
  | (NotaPorCantidad & { motivo: 'DEVOLUCION'; devolucionId: string });

export type NotaDebitoRequest = NotaMonetariaRequest & { motivo: 'CORRECCION_PRECIO' };
