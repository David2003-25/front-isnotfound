export interface NotificacionUsuario {
  id: string;
  notificacionId: string;
  titulo: string;
  descripcion: string;
  tipo: string;
  fechaNotificacion: string;
  leida: boolean;
  fechaLectura: string | null;
}
