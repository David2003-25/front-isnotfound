# Integración del frontend con V7 y V7.1

Los cambios se aplicaron a la copia local de `develop`. Se conservaron los componentes de formularios, selectores, calendario, notificaciones, tablas y confirmaciones del sistema.

## Cambios

- **Sucursales.** La vista carga el listado empresarial con activas e inactivas. El código de establecimiento se puede editar como texto de hasta 12 caracteres. Se conservan los ceros iniciales y la empresa asociada.
- **Usuarios.** El alta parte de la sucursal del actor y permite elegir otra activa. La edición parte de la sucursal del usuario editado y advierte que la reasignación revoca sus sesiones. El listado muestra y filtra por sucursal. El detalle sigue usando el rol y los módulos devueltos por el backend.
- **Roles y sesiones.** Las opciones delegables se calculan por ID de módulo. El catálogo completo se reconoce por cobertura del catálogo del servidor. El cliente muestra los mensajes de autorización y de protección del último administrador efectivo. Un 403 solicita permisos vigentes y conserva la sesión. Un 401 de la sesión vigente limpia la autenticación y lleva al inicio de sesión. Los permisos se vuelven a consultar al regresar a la pestaña, periódicamente mientras está visible y después de las mutaciones de seguridad realizadas en la interfaz.
- **Almacenes.** La administración usa la consulta empresarial y el detalle administrativo por UUID. El filtro muestra todas las sucursales. El alta filtra responsables por usuarios activos de la sucursal elegida y limpia el responsable al cambiar de sucursal. La edición conserva la sucursal y admite códigos de hasta ocho caracteres incluso con stock.
- **Series.** La vista consulta las series por cada sucursal devuelta por el backend y permite filtrarlas. El alta elige una sucursal activa. La sustitución conserva la sucursal y el tipo de la serie anterior y deja el correlativo inicial al backend.
- **Identificadores comerciales.** El producto se edita desde el listado y desde su detalle de cuatro pestañas. El cambio de código conserva el UUID, el stock y los precios. El cliente admite cambiar el RUC con exactamente 11 dígitos. El proveedor admite corregir el número con las reglas de su tipo registrado. Las colisiones marcan el campo y muestran el mensaje del servidor. Ante un rechazo por documentos asociados, cliente y proveedor pueden restablecer el identificador original y guardar los demás cambios.
- **Auditoría.** La consulta existente usa el alcance empresarial del servidor. Se conservan el calendario, el detalle y los filtros que admite el contrato.

## Endpoints administrativos utilizados

| Área | Lecturas | Escrituras |
| --- | --- | --- |
| Empresa y sucursales | `GET /api/empresa`, `GET /api/sucursal/listarTodo`, `GET /api/sucursal/listarActivas` | `POST /api/sucursal/registrar`, `PATCH /api/sucursal/actualizar`, `PATCH /api/sucursal/{activar,desactivar}/{id}` |
| Usuarios | `GET /api/usuario/listarTodo`, `GET /api/usuario/listarPorSucursal/{idSucursal}` para responsables | `POST /api/usuario/registrar`, `PATCH /api/usuario/actualizar`, `PATCH /api/usuario/cambiarContrasena/{idUsuario}`, `PATCH /api/usuario/{activar,desactivar}/{idUsuario}` |
| Roles | `GET /api/rol/listarTodo`, `GET /api/rol/modulos` | `POST /api/rol/registrar`, `PATCH /api/rol/actualizar` |
| Almacenes | `GET /api/almacen/administracion`, `GET /api/almacen/administracion/{id}` | `POST /api/almacen/registrar`, `PATCH /api/almacen/actualizar`, `PATCH /api/almacen/{activar,desactivar}/{id}` |
| Series | `GET /api/serie/listarPorSucursal/{sucursalId}` | `POST /api/serie/registrar`, `POST /api/serie/sustituir/{anteriorId}`, `PATCH /api/serie/{activar,desactivar}/{id}` |
| Catálogo y datos comerciales | Listados y búsquedas por UUID vigentes | `PATCH /api/producto/actualizar`, `PATCH /api/cliente/actualizar`, `PATCH /api/proveedor/actualizar` |
| Sesión y auditoría | `GET /api/auth/me`, `GET /api/auditoria/listar` | Inicio y cierre de sesión existentes |

## Endpoints operativos conservados

- `GET /api/almacen/listarActivos` en compra y logística y `GET /api/almacen/listarTodo` en reportes operativos. El backend sigue resolviendo el alcance con la sucursal de la sesión.
- La consulta `GET /api/serie/listarActivasPorTipo/{sucursalId}` y la resolución de series que hacen los servicios de emisión siguen operando por sucursal.
- Se conservan los endpoints comerciales de `/api/pedido`, `/api/compra`, `/api/proforma`, `/api/venta`, `/api/comprobante`, `/api/gre`, `/api/traslado`, `/api/devolucion` y `/api/inventario`, incluidas consultas de stock y Kardex, adjuntos PDF y notificaciones.

## Interfaces y DTO

| Archivo | Tipos |
| --- | --- |
| `src/types/configuracion.ts` | `ActualizarSucursalRequest` con `codigoEstablecimiento`. `CrearAlmacen` con sucursal y responsable. `ActualizarAlmacenRequest` con `codigo` opcional. `CrearSerieRequest` y `SustituirSerieRequest` con sucursal. |
| `src/types/seguridad.ts` y `src/types/auth.ts` | `CrearUsuarioRequest`, `ActualizarUsuarioRequest`, `CrearRolRequest`, `ActualizarRolRequest` y módulos vigentes en `UsuarioSesion`. |
| `src/types/catalogo.ts` | `ActualizarProductoRequest` con `codigoProducto` opcional. |
| `src/types/ventas.ts` | `CrearClienteRequest` y `ActualizarClienteRequest` con `ruc`. |
| `src/types/compras.ts` | `CrearProveedorRequest`, `ActualizarProveedorRequest` con `numeroDocumento` y compatibilidad de lectura con documentos legados. |

## Archivos del frontend

| Área | Archivos |
| --- | --- |
| Componentes compartidos y consultas | `src/components/forms/RecordFormDialog.tsx`, `src/components/forms/UnderlineInput.tsx`, `src/hooks/useListFilters.ts`, `src/hooks/useResource.ts` |
| Configuración | `src/features/configuracion/AlmacenesView.tsx`, `src/features/configuracion/SeriesView.tsx`, `src/features/configuracion/SucursalesView.tsx`, `src/features/configuracion/sucursales.ts` |
| Usuarios y sesiones | `src/context/AuthContext.tsx`, `src/features/usuarios/RolesView.tsx`, `src/features/usuarios/UsuariosView.tsx`, `src/features/usuarios/usuarioFormulario.ts`, `src/utils/delegacion.ts` |
| Productos, clientes y proveedores | `src/features/catalogo/ProductForm.tsx`, `src/features/catalogo/ProductoDetalleModal.tsx`, `src/features/catalogo/ProductosView.tsx`, `src/features/catalogo/productoFormulario.ts`, `src/features/compras/ProveedoresView.tsx`, `src/features/compras/documentoProveedor.ts`, `src/features/ventas/ClientesView.tsx`, `src/utils/identificadores.ts` |
| Servicios | `src/services/authService.ts`, `src/services/comprasService.ts`, `src/services/configuracionService.ts`, `src/services/httpClient.ts`, `src/services/rutasAdministrativas.ts`, `src/services/seguridadService.ts`, `src/services/ventasService.ts` |
| Tipos | `src/types/auth.ts`, `src/types/catalogo.ts`, `src/types/compras.ts`, `src/types/configuracion.ts`, `src/types/seguridad.ts`, `src/types/ventas.ts` |
| Pruebas e informe | `tests/administracion-v7.test.mjs`, `tests/comercial-v6.test.mjs`, `tests/documentoProveedor.test.mjs`, `tests/integration/v7.browser.mjs`, `docs/integracion-frontend-v7.md` |

## Contratos y límites de la comprobación

- El DTO de auditoría omite la sucursal del evento y el controlador no define un filtro por sucursal. La prueba comprobó que la misma empresa puede consultar un evento generado desde otra sucursal.
- El PATCH de proveedor admite el número, y la validación usa el tipo registrado. Un proveedor legado sin tipo requiere clasificación antes de corregir el número.
- El selector de responsables requiere `USUARIOS` porque el listado de usuarios por sucursal lo exige. Un UUID nulo en el PATCH de almacén conserva el responsable actual.
- La API expone las series administrativas por sucursal. La vista combina esas respuestas.
- Se utilizó el JAR local V7.1 con el perfil `dev-h2`, en memoria y restringido a loopback. El recorrido de navegador se ejecutó en Chrome a 1365 × 630. Quedan fuera de esta verificación las migraciones de PostgreSQL, otros navegadores y un entorno de despliegue.

## Resultados

- `npm run test` pasó las 76 pruebas.
- `npm run lint` terminó sin errores con siete advertencias preexistentes de React y Fast Refresh.
- `npm run build` compiló correctamente. Vite advirtió que el paquete JavaScript principal alcanza 636,08 kB minificado y supera el umbral de 500 kB.
- El recorrido de Chrome con backend real comprobó dos sucursales activas, una inactiva, usuarios con diferentes módulos, reasignación con revocación, protección del último administrador, responsables por sucursal, aislamiento operativo, altas y sustitución de series, edición de códigos con stock, recuperación ante duplicados y restricciones documentales, auditoría de empresa y calendario. También comprobó la actualización de módulos tras un 403 y la redirección al login tras un 401.

Para repetirlo, inicia el JAR V7.1 aislado con `dev-h2` en `127.0.0.1:18087` y el frontend en `127.0.0.1:5187` con `VITE_API_BASE_URL=http://127.0.0.1:18087`. Configura `ISNOTFOUND_TEST_PASSWORD` con la contraseña del usuario de pruebas, `ISNOTFOUND_TEST_ADMIN` si el correo difiere de `admin.v7@example.test`, `PLAYWRIGHT_CORE` con la ruta al módulo y `CHROME_PATH` con el ejecutable de Chrome. El script crea registros de prueba. Usa una instancia descartable.

```powershell
node tests/integration/v7.browser.mjs
```

Las capturas locales están en `codigoNuevo/v7-validacion`. [Sucursal](../codigoNuevo/v7-validacion/01-sucursal.png) · [Alta de usuario](../codigoNuevo/v7-validacion/02-nuevo-usuario.png) · [Detalle de usuario](../codigoNuevo/v7-validacion/03-detalle-usuario.png) · [Rol](../codigoNuevo/v7-validacion/04-roles.png) · [Almacén](../codigoNuevo/v7-validacion/05-almacen.png) · [Serie](../codigoNuevo/v7-validacion/06-serie.png) · [Producto](../codigoNuevo/v7-validacion/07-producto.png) · [Cliente](../codigoNuevo/v7-validacion/08-cliente.png) · [Proveedor](../codigoNuevo/v7-validacion/09-proveedor.png) · [Auditoría](../codigoNuevo/v7-validacion/10-auditoria.png)

## Checklist manual antes del despliegue

- [ ] Confirmar en un entorno de pruebas con PostgreSQL que las sucursales activas e inactivas aparecen y que un cambio de código conserva ceros iniciales.
- [ ] Probar altas y reasignaciones en otra sucursal, verificar la revocación de sesiones y comprobar que se conserva el último administrador efectivo.
- [ ] Verificar con una cuenta de permisos parciales que 403 conserva la sesión y que el menú refleja los módulos vigentes después de consultar `/api/auth/me`.
- [ ] Registrar un almacén con responsable de su sucursal y comprobar que los selectores de compras, guías, ajustes, traslados, devoluciones y Kardex muestran solo almacenes operativos.
- [ ] Registrar y sustituir series en dos sucursales. Emitir un documento operativo por sucursal y comprobar la serie y el correlativo asignados.
- [ ] Cambiar códigos con stock y revisar los vínculos y las referencias históricas. Probar un cliente y un proveedor con documentos asociados, restablecer el identificador y guardar los demás campos.
- [ ] Completar en el entorno de pruebas un recorrido de pedido, compra, proforma, venta, despacho, devolución y notas. Verificar que los PDF y las notificaciones se sigan mostrando.
- [ ] Revisar en el navegador de la exposición los modales, el teclado, los filtros históricos y los mensajes de validación a 1365 × 630.
