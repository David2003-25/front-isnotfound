export const sucursalesEmpresaUrl = '/api/sucursal/listarTodo';
export const sucursalesActivasUrl = '/api/sucursal/listarActivas';
export const almacenesAdministracionUrl = '/api/almacen/administracion';

export const almacenAdministracionUrl = (id: string) => `${almacenesAdministracionUrl}/${encodeURIComponent(id)}`;
export const usuariosPorSucursalUrl = (id: string) => `/api/usuario/listarPorSucursal/${encodeURIComponent(id)}`;
export const seriesPorSucursalUrl = (id: string) => `/api/serie/listarPorSucursal/${encodeURIComponent(id)}`;
