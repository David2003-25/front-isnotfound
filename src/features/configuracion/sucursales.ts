import type { Sucursal } from '../../types/configuracion';
import type { Usuario } from '../../types/seguridad';

export const nombreSucursal = (sucursal: Pick<Sucursal, 'codigoEstablecimiento' | 'nombre'>) =>
  `${sucursal.codigoEstablecimiento} · ${sucursal.nombre}`;

export const opcionesSucursales = (sucursales: readonly Sucursal[], placeholder: string) => [
  { value: '', label: placeholder },
  ...sucursales.map(sucursal => ({
    value: sucursal.id,
    label: nombreSucursal(sucursal) + (sucursal.estado ? '' : ' (inactiva)'),
  })),
];

export function deSucursal<T extends { sucursalId: string }>(rows: readonly T[], sucursalId: string) {
  return sucursalId ? rows.filter(row => row.sucursalId === sucursalId) : rows;
}

export function responsablesActivos(usuarios: readonly Usuario[], sucursalId: string) {
  return usuarios.filter(usuario => usuario.estado && usuario.sucursalId === sucursalId);
}
