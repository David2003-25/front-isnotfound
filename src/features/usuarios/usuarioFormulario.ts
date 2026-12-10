import type { ActualizarUsuarioRequest, Usuario, UsuarioDatos } from '../../types/seguridad';

export function inicializarUsuario(row: Usuario | null, sucursalActor: string): UsuarioDatos {
  return {
    nombre: row?.nombre ?? '',
    apellido: row?.apellido ?? '',
    correo: row?.correo ?? '',
    rolId: row?.rolId ?? '',
    sucursalId: row?.sucursalId ?? sucursalActor,
  };
}

export function actualizarUsuarioPayload(row: Usuario, draft: UsuarioDatos): ActualizarUsuarioRequest {
  const { sucursalId, ...data } = draft;
  return { ...data, usuarioId: row.id, ...(sucursalId === row.sucursalId ? {} : { sucursalId }) };
}
