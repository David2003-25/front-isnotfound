export type Moneda = 'PEN' | 'USD';

export interface ImportesLineaRequest {
  cantidad: string;
  precioUnitario: string;
  descuento: string | null;
}
