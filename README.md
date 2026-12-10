# Sistema IsNotFound

Interfaz web para gestionar usuarios, productos, compras, ventas, almacenes y reportes. Está desarrollada con React, TypeScript y Vite.

## Instalación

1. Instala Node.js 24 con npm.
2. Ejecuta `npm ci` desde la raíz del repositorio.
3. Crea un archivo `.env` en la raíz e indica la URL del backend. Si el backend se ejecuta en tu equipo en el puerto 8080, usa esta configuración.

   ```dotenv
   VITE_API_BASE_URL=http://localhost:8080
   ```

4. Ejecuta `npm run dev` y abre la dirección que muestra Vite. Inicia sesión con una cuenta del backend configurado.

## HTTPS en producción

Publica la API con un certificado válido en un dominio HTTPS mediante el proxy inverso o balanceador del despliegue. Configura `VITE_API_BASE_URL` en el entorno de compilación o en `.env.production` con el origen público de la API. Las rutas del cliente ya incluyen `/api`, por lo que la variable lleva solo el origen. Vite incorpora ese valor al generar `dist/`. [Variables de entorno de Vite](https://vite.dev/guide/env-and-mode)

```powershell
$env:VITE_API_BASE_URL = 'https://api.example.com'
npm run build
```

Si la API usa otro origen, incluye la URL HTTPS exacta del frontend en `CORS_ALLOWED_ORIGINS` del entorno de producción. Comprueba que las solicitudes `OPTIONS` permitan los métodos usados y las cabeceras `Authorization` y `Content-Type`. Un proxy bajo el mismo origen también puede reenviar `/api/*` y las rutas públicas de `/storage/*` al backend. [Configuración de CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CORS)

Antes de publicar, comprueba en el navegador el inicio de sesión, una consulta autenticada y la carga de archivos en un entorno de prueba. El `.env` local y el valor de reserva del cliente pueden apuntar a HTTP. Un frontend servido por HTTPS recibe un bloqueo de contenido mixto si usa ese transporte para la API. [Contenido mixto en el navegador](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Mixed_content)

## Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run lint` | Revisa el código con Oxlint. |
| `npm run build` | Comprueba los tipos y genera la aplicación en `dist/`. |
| `npm run test` | Comprueba el cálculo y los payloads de V6 con Node 24, sin red. |
| `npm run preview` | Sirve localmente la compilación de `dist/`. |

## Prueba manual de V6

Usa un backend V6 aislado o respuestas simuladas con datos de prueba. La comprobación visual y los siguientes recorridos quedan pendientes de ejecución en ese entorno.

| Recorrido | Resultado esperado |
| --- | --- |
| Alta, edición y detalle de producto | El alta exige una afectación explícita. Prueba las tres opciones y edita el nombre sin cambiar la afectación. Verifica el valor guardado, la etiqueta de precio sin IGV, la foto y las cuatro pestañas. |
| Pedido en PEN y compra directa en USD | Con 10 × 50 y descuento 25, comprueba subtotal 500.00, descuentos 25.00 y total 475.00. Revisa los tres pasos de Pedido, la fecha estimada y la ausencia de filas tributarias en ambos documentos. |
| Compra desde pedido pendiente | Verifica que se precarguen proveedor, moneda y líneas. Distribuye una línea de 10 en dos almacenes activos de la sucursal, 6 y 4. Comprueba que 6 y 3 bloquean el avance y que 6 y 4 conservan el descuento y permiten registrar. |
| Proforma y venta mixtas | En PEN y USD, agrega una línea de 100 por cada afectación. Verifica subtotal 300.00, IGV 18.00 y total 318.00. Comprueba la afectación de solo lectura, el bloqueo de stock solo en Venta y los importes persistidos al abrir el detalle. |
| Conversión de proforma | Con afectación vigente igual a la histórica, verifica que la venta conserve el ID de origen. Cambia la afectación de un producto y verifica el bloqueo con su nombre. Quita esa línea y verifica que se pueda continuar con las demás o agregar una nueva. |
| Notas, históricos y PDF | Emite débito por corrección de precio y crédito por cancelación parcial o devolución. Comprueba que se mantenga el importe original y se actualice el vigente. Revisa afectación, IGV y total históricos en proforma, venta y comprobante, descarga los PDF existentes y comprueba que GRE y devoluciones sigan accesibles. |
| Errores y comportamiento visual | Simula catálogo en carga, error de red, producto ausente y afectación inválida. Comprueba bloqueo, mensaje y recuperación al recargar o retirar la línea según el caso. Simula un error de registro y verifica que se conserven los datos y se muestre el mensaje del servidor. Con latencia, haz doble clic al confirmar y verifica una sola solicitud de escritura. Revisa navegación, ancho de las tablas y modales en escritorio y pantalla estrecha. |
