# Isnotfound — Informe de refinamiento visual V7/V7.1

Implementación frontend sobre `develop`, a partir de `b75a413`. Las verificaciones de navegador usaron Chrome con el backend local V7.1 y una base H2 descartable. Las pruebas trabajaron con datos ficticios.

## Confirmaciones y detalles

- **Proforma registrada.** El resumen muestra la razón social autorizada, la sucursal de sesión, el número, el estado, el cliente, la fecha, el vencimiento opcional, la moneda, todos los productos y el desglose económico devuelto por la API. Desde la confirmación se puede volver, registrar otra proforma, consultar el detalle, descargar el PDF o generar una venta cuando la proforma está vigente.
- **Venta registrada.** Comparte el resumen de la proforma y muestra ambos números cuando hay factura. Incluye forma de pago, moneda e importe original. La confirmación quedó con Ver venta, Descargar factura y Generar GRE según disponibilidad. El estado de despacho permanece en el listado y el detalle. La leyenda de simulación permanece en el PDF original.
- **Respuesta de registro incompleta.** Con un identificador se recupera el resumen mediante la consulta de detalle, con carga, error y reintento de lectura. Cuando falta el identificador se indica que el registro fue aceptado y se ofrece regresar al listado. El flujo evita volver al formulario ya enviado por un fallo de lectura.
- **Detalle de venta.** Conserva la distribución, las secciones y los componentes de la pantalla anterior, sin pestañas nuevas. Generar GRE, Nota de crédito, Nota de débito y las consultas y descargas de documentos asociados siguen accesibles con sus condiciones existentes. El enlace a la proforma de origen sigue disponible.

## Inventario de listados y acciones

| Vista | Resultado |
| --- | --- |
| Ventas | Ver venta. Número y factura agrupados, cliente con fecha, estado de despacho y total vigente. |
| Proformas | Ver proforma. Generar venta, cancelar y descargar desde el detalle según estado y permiso. |
| Pedidos | Ver pedido. Registro de compra asociada y cancelación desde el detalle de un pedido pendiente. |
| Compras | Ver compra. El detalle conserva origen, productos e importes. |
| GRE | Ver guía. Fecha y hora, destinatario y motivo en la lista. PDF desde el detalle. |
| Traslados | Ver traslado. Se mantienen origen, destino y la descarga de la GRE asociada desde el detalle. |
| Devoluciones | Ver devolución. Evaluar desde el detalle cuando quedan evaluaciones disponibles. |
| Stock y almacenes operativos | Se conservan las tarjetas de stock y su detalle por almacén. Las cantidades de los detalles se alinean a la derecha. |
| Kardex y ajustes | Ver movimiento y Ver ajuste. Se conservan los filtros y la paginación de Kardex. |
| Auditoría | Ver detalle. Se conservan filtros, actualización y paginación. La fecha visible usa la hora de Lima y el detalle permite consultar identificadores y valores de auditoría. |
| Empresa | Se mantiene la ficha de empresa y su edición. |
| Sucursales y almacenes administrativos | Se mantienen las tarjetas, el alcance administrativo y los menús contextuales de edición y activación. |
| Series | Tabla compartida, correlativos alineados y sustitución según estado y sucursal. |
| Usuarios y roles | Se conserva la consulta de usuario y las acciones administrativas según permisos. Un conjunto de una sola acción contextual se presenta como un botón directo. |
| Categorías, unidades, productos, clientes y proveedores | Se mantienen las tarjetas y acciones existentes. Ver producto, Ver cliente y Ver proveedor siguen disponibles junto a los menús de administración. |
| Tablas dentro de documentos y producto | Se usan la superficie y cabecera compartidas en líneas comerciales, evaluación de devoluciones, despachos, traslados y detalles de producto. |

Las tablas usan un contenedor blanco con borde sutil, filas compactas, superficie desplazable cuando es necesario y números tabulares alineados a la derecha. La navegación lateral compacta que ya usaban las pantallas logísticas se aplica por debajo de 640 px. Los menús contextuales admiten flechas, Inicio, Fin y Escape. Cuando no hay acciones, no se renderiza un disparador.

## Reglas de escritura y contratos revisados

| Campo | Regla aplicada o conservada | Contrato consultado |
| --- | --- | --- |
| RUC de empresa, cliente y proveedor nacional | Solo dígitos ASCII, hasta 11 durante la escritura y el pegado. Se valida la longitud de 11 al guardar. Los ceros iniciales se mantienen en el valor enviado. | Solicitudes de empresa, cliente y proveedor, `IdentificadoresComerciales` y `ProveedorService`. |
| RUC del transportista | Mismo comportamiento en GRE y traslado. La validación aplica al transporte público. | `RegistrarGreVentaRequest`, `RegistrarTrasladoRequest`, `TransporteValidator`. |
| DNI del conductor | En transporte privado, entre 8 y 15 dígitos ASCII. | `TransporteValidator`. |
| Ubigeo de empresa, sucursal, almacén, cliente y llegada GRE | Hasta seis dígitos ASCII. Se mantienen los ceros iniciales y las validaciones existentes del formulario. El ubigeo de llegada GRE conserva su carácter opcional. | DTO de empresa, sucursal, inventario, clientes y GRE. |
| Códigos de almacén, producto y serie | Se conserva el código como texto. Almacén y producto tienen un máximo de ocho. Serie admite de uno a doce caracteres alfanuméricos en mayúsculas. | DTO de almacén y catálogo, `SerieService`. |
| Documentos extranjeros de proveedor | Se conservan letras, separadores y la longitud efectiva de 20 caracteres que valida el servicio. | DTO de proveedor y `ProveedorService.validarDocumento`. |
| Otros datos de transporte | Se aplican los máximos persistidos para razón social, placa, nombre del conductor, licencia, dirección y observaciones. | `GuiaRemision`. |
| Teléfonos, importes, cantidades y fechas | Se mantienen sus propias reglas de entrada y serialización. Los filtros de fecha siguen admitiendo fechas históricas. | DTO y validaciones V7/V7.1. |

En los listados, los estados se etiquetan por dominio y los códigos desconocidos se muestran con tono neutral. Los motivos de GRE se presentan como texto. Las fechas civiles conservan el día, los `LocalDateTime` salen de la convención local de `FechaPeruService` y las fechas con offset se muestran en `America/Lima`. Los importes se formatean con separador de miles y dos decimales. El precio unitario conserva hasta cuatro decimales y las cantidades hasta tres. PEN y USD se muestran como S/ y US$. Las demás monedas usan su código y los valores faltantes usan un guion.

## Importes de venta V001-000001

| Pantalla | Campo de la API | Significado |
| --- | --- | --- |
| Confirmación de venta | `importeTotalOriginal` | Importe original de la operación registrada. |
| Listado de ventas | `importeVigente` | Importe vigente, etiquetado como Total vigente. |
| Detalle de venta | `importeTotalOriginal` e `importeVigente` | Ambos conceptos se muestran por separado. |

`POST /api/venta/registrar`, `GET /api/venta/listarTodo` y `GET /api/venta/buscar/{id}` producen `VentaResponse` a través de `VentaService.mapearVentaResponse`. El valor original procede de la venta. `SaldoVentaService.calcularImporteVigente` toma el total de la factura, suma las notas de débito y resta las notas de crédito. Ambos campos son `BigDecimal` en backend y `number` en el contrato TypeScript actual.

En la prueba local, la venta de prueba **V449799-000008**, en USD y con dos productos, mostró **US$ 1,003,045.65** en la confirmación. Después de una nota de débito de **US$ 118.00** con IGV, los endpoints de listado y detalle devolvieron **US$ 1,003,045.65** como importe original y **US$ 1,003,163.65** como vigente. Chrome verificó ambos valores en sus pantallas. El resultado confirma que los importes pueden diferir legítimamente.

Los valores reportados para **V001-000001**, de **S/ 672.60** y **S/ 2,359,878.93**, quedaron sin corroborar. Para determinar su causa se necesitan la venta, su factura y las notas correspondientes al momento de las capturas. Esta entrega conserva la fuente económica de cada pantalla y hace explícito el concepto mostrado.

## Archivos y componentes

| Área | Archivos |
| --- | --- |
| Presentación compartida | `src/components/comercial/{DocumentItemsTable.tsx,formatoDocumento.ts}`, `src/components/data/{DataTable.tsx,RecordCards.tsx,StatusBadge.tsx,TableActions.tsx,accionesFila.ts,estados.ts}`, `src/components/ui/Button.tsx`, `src/types/ui.types.ts`, `src/hooks/useAnchoredPopover.ts`, `src/layouts/MainLayout.tsx`, `src/index.css`. |
| Identificadores | `src/components/forms/identificadorInput.ts`, `src/utils/identificadores.ts`, `src/features/configuracion/{AlmacenesView.tsx,EmpresaView.tsx,SucursalesView.tsx}`, `src/features/ventas/ClientesView.tsx`, `src/features/compras/ProveedoresView.tsx`. |
| Ventas y proformas | `src/features/ventas/{DocumentoRegistrado.tsx,DocumentoVentaDetalle.tsx,DocumentosVentaView.tsx,VentaForm.tsx,registroComercial.ts}`. |
| Compras y pedidos | `src/features/compras/{CompraDetalle.tsx,DocumentosView.tsx,PedidoDetalleView.tsx,PedidoNuevoView.tsx}`. |
| Logística e inventario | `src/features/movimientos/{LogisticaListView.tsx,LogisticaNuevoView.tsx,MovimientoFields.tsx,logisticaFormulario.ts}`, `src/features/reportes/{AuditoriaView.tsx,InventarioView.tsx}`. |
| Catálogo y administración | `src/features/catalogo/{PresentacionesPanel.tsx,ProductCard.tsx,ProductoDetalleModal.tsx,ProveedoresPanel.tsx}`, `src/features/configuracion/SeriesView.tsx`, `src/features/usuarios/UsuariosView.tsx`. |
| Pruebas | `tests/refinamiento-visual.test.mjs`, `tests/integration/refinamiento.browser.mjs` y `tests/integration/v7.browser.mjs`. |

Se reutilizaron `Breadcrumbs`, `PageContainer`, `DataTable`, `RecordCards`, `TableActions`, `StatusBadge`, `Button`, `DocumentItemsTable`, `DatePicker`, `ConfirmDialog`, `useResource` y las descargas PDF existentes.

## Verificación

| Comando | Resultado |
| --- | --- |
| `npm run test` | 84 aprobadas, 0 fallidas, 0 omitidas. Se conservaron las 76 pruebas anteriores y se agregaron ocho. |
| `npm run lint` | Código de salida 0, siete advertencias preexistentes. Fast Refresh en `AuthContext`, `ToastContext`, `AdvancedFilters` y `FilterBar` (dos). Estado actualizado dentro de efectos en `ProductForm` y `EmpresaView`. |
| `npm run build` | Compilación de TypeScript y Vite completada. Permanece el aviso preexistente por chunk de más de 500 kB. JavaScript de entrada de 641.55 kB y 186.83 kB comprimidos. |

- **Chrome con backend local.** Se ejecutó `tests/integration/refinamiento.browser.mjs` con registro de dos productos para una proforma y su venta en USD. Se verificaron la recuperación de una respuesta parcial con un fallo temporal de la consulta y un solo POST, la descarga de factura, el efecto de una nota de débito, el despacho parcial, la compra asociada con dos almacenes, el traslado, la evaluación de devolución, la escritura y el pegado de RUC, el menú por teclado, la vista de 390 px y los filtros históricos y la paginación de auditoría.
- **Regresión de V7/V7.1 en Chrome.** Se ejecutó `tests/integration/v7.browser.mjs` con dos sucursales activas y una inactiva. Se verificaron usuarios, series, almacenes, aislamiento operativo, cambio de código de producto con stock, duplicados, restauración de identificadores, auditoría, calendario, 403, revocación y 401.

Los dos scripts de navegador se ejecutan con `node` y requieren una instancia local descartable, una cuenta de prueba, `ISNOTFOUND_TEST_PASSWORD`, `PLAYWRIGHT_CORE` y, para usar Chrome instalado, `CHROME_PATH`. Sus valores predeterminados de frontend y API apuntan a los puertos locales 5187 y 18087.

### Capturas locales

Capturas de Chrome con un viewport de 1365 × 630. Las confirmaciones completas incluyen el contenido al que se llega desplazando la página. La captura móvil usa 390 × 844.

- [Proforma registrada](../codigoNuevo/refinamiento-final/01-proforma-registrada.png)
- [Venta registrada](../codigoNuevo/refinamiento-final/02-venta-registrada.png) y [vista móvil](../codigoNuevo/refinamiento-final/03-venta-registrada-movil.png)
- [GRE de venta](../codigoNuevo/refinamiento-final/04-gre-de-venta.png), [traslado](../codigoNuevo/refinamiento-final/09-traslado.png) y [listado de traslados](../codigoNuevo/refinamiento-final/09b-listado-traslados.png)
- Listados de [ventas](../codigoNuevo/refinamiento-final/05-listado-ventas.png), [proformas](../codigoNuevo/refinamiento-final/06-listado-proformas.png), [pedidos](../codigoNuevo/refinamiento-final/07-listado-pedidos.png), [compras](../codigoNuevo/refinamiento-final/07b-listado-compras.png), [GRE](../codigoNuevo/refinamiento-final/08-listado-gre.png) y [devoluciones](../codigoNuevo/refinamiento-final/10-listado-devoluciones.png)
- [Maestro de clientes](../codigoNuevo/refinamiento-final/11-maestro-clientes.png) y [capturas de V7/V7.1](../codigoNuevo/refinamiento-final/regresion-v7/)

### Checklist manual previo a publicación

- [ ] Comprobar las confirmaciones con la configuración real de empresa y sucursales. Revisar un usuario con `VENTAS` sin `EMPRESA`.
- [ ] Comparar facturación, despacho y notas de venta con sus permisos reales. Verificar el PDF original y la disponibilidad de acciones en cada estado.
- [ ] Revisar las fechas límite en proformas, filtros históricos y paginación de auditoría y Kardex con los volúmenes habituales.
- [ ] Revisar en los navegadores soportados los diálogos, el teclado, los filtros desplegables y los listados estrechos.
- [ ] Contrastar V001-000001 con una lectura autorizada de su factura y notas si se necesita cerrar la investigación histórica.

## Límites de la integración

- El detalle de comprobante permite usar la razón social real del emisor de una venta para el módulo VENTAS. En proformas, la razón social y el nombre comercial se muestran si el operador puede leer `/api/empresa`. Para una sesión sin ese permiso se muestra la sucursal de sesión disponible. El contrato actual de proforma no incluye datos del emisor.
- El API de GRE identifica la venta o traslado por UUID. Se omitió la referencia secundaria cuando el contrato no trae su numeración comercial.
- La evidencia de navegador corresponde a Chrome y datos aislados. Las capturas se guardaron en el directorio local ignorado `codigoNuevo/refinamiento-final`.
- El backend, los datos de producción, los contratos API, los PDFs, la infraestructura y los workflows quedaron sin modificaciones. No se realizaron commit, push, merge ni despliegue.
