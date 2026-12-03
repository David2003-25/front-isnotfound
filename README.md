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

## Comandos

| Comando | Uso |
| --- | --- |
| `npm run dev` | Inicia el servidor de desarrollo. |
| `npm run lint` | Revisa el código con Oxlint. |
| `npm run build` | Comprueba los tipos y genera la aplicación en `dist/`. |
| `npm run preview` | Sirve localmente la compilación de `dist/`. |
