export interface Ubicacion {
  ubigeo: string | null;
  departamento: string | null;
  provincia: string | null;
  distrito: string | null;
}

export interface Empresa extends Ubicacion {
  id: string;
  ruc: string;
  razonSocial: string;
  nombreComercial: string | null;
  direccionFiscal: string | null;
  telefono: string | null;
  email: string | null;
  logo: string | null;
  creacion: string;
  modificacion: string | null;
}

export type ActualizarEmpresa = Pick<
  Empresa,
  'ruc' | 'razonSocial' | 'nombreComercial' | 'direccionFiscal' | 'telefono' | 'email' | keyof Ubicacion
>;
