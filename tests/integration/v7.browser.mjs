import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const frontend = new URL(process.env.ISNOTFOUND_TEST_FRONTEND ?? 'http://127.0.0.1:5187');
const backend = new URL(process.env.ISNOTFOUND_TEST_API ?? 'http://127.0.0.1:18087');
for (const url of [frontend, backend]) {
  assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname), 'Usa exclusivamente la instancia local de prueba.');
}
const password = process.env.ISNOTFOUND_TEST_PASSWORD;
const playwright = process.env.PLAYWRIGHT_CORE;
assert.ok(password && playwright, 'Configura ISNOTFOUND_TEST_PASSWORD y PLAYWRIGHT_CORE para el entorno descartable.');
const host = backend.origin;
const artifactPath = resolve(process.env.ISNOTFOUND_TEST_CAPTURES ?? 'codigoNuevo/v7-validacion');
await mkdir(artifactPath, { recursive: true });
const tag = Date.now().toString().slice(-5);
const adminEmail = process.env.ISNOTFOUND_TEST_ADMIN ?? 'admin.v7@example.test';

async function api(path, { session, method = 'GET', data, status } = {}) {
  const response = await fetch(host + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(session ? { Authorization: `Bearer ${session.tokenAcceso}` } : {}) },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const payload = await response.text();
  assert.ok(status ? response.status === status : response.ok, `${method} ${path} devolvió ${response.status} ${payload.slice(0, 500)}`);
  return payload ? JSON.parse(payload) : undefined;
}

const login = correo => api('/api/auth/login', { method: 'POST', data: { correo, passwordPlano: password } });
const admin = await login(adminEmail);
const get = (path, session = admin) => api(path, { session });
const post = (path, data, session = admin) => api(path, { session, method: 'POST', data });
const patch = (path, data, session = admin) => api(path, { session, method: 'PATCH', data });
const [, , catalogo] = await Promise.all([get('/api/empresa'), get('/api/auth/me'), get('/api/rol/modulos')]);
assert.equal(catalogo.length, 7);
const sucursales = () => get('/api/sucursal/listarTodo');
const origen = (await sucursales()).find(row => row.id === admin.usuario.sucursalId);
assert.ok(origen);
const nombreB = `Sucursal Sur ${tag}`;
const nombreC = `Sucursal Inactiva ${tag}`;
await post('/api/sucursal/registrar', { empresaId: origen.empresaId, codigoEstablecimiento: `01${tag}`, nombre: nombreB });
await post('/api/sucursal/registrar', { empresaId: origen.empresaId, codigoEstablecimiento: `02${tag}`, nombre: nombreC });
const branchB = (await sucursales()).find(row => row.nombre === nombreB);
const branchC = (await sucursales()).find(row => row.nombre === nombreC);
await patch(`/api/sucursal/desactivar/${branchC.id}`);

const crearRol = (nombre, codigos) => post('/api/rol/registrar', {
  nombre: `${nombre} ${tag}`, modulosIds: catalogo.filter(modulo => codigos.includes(modulo.codigo)).map(modulo => modulo.id),
});
const rolMixto = await crearRol('Gestión de prueba', ['USUARIOS', 'VENTAS']);
const rolVentas = await crearRol('Ventas de prueba', ['VENTAS']);
const crearUsuario = (nombre, sucursalId, rolId, alias) => post('/api/usuario/registrar', {
  nombre, apellido: tag, correo: `${alias}.${tag}@example.test`, sucursalId, rolId, passwordPlana: password,
});
const responsableB = await crearUsuario('Responsable Sur', branchB.id, rolMixto.id, 'sur');
await crearUsuario('Responsable Origen', origen.id, rolVentas.id, 'origen');
const sesionB = await login(responsableB.correo);

await post('/api/almacen/registrar', { sucursalId: origen.id, codigo: `A${tag}1`, ubicacion: 'Origen' });
await post('/api/almacen/registrar', { sucursalId: origen.id, codigo: `A${tag}2`, ubicacion: 'Origen duplicado' });
await post('/api/almacen/registrar', { sucursalId: branchB.id, codigo: `B${tag}1`, ubicacion: 'Sur duplicado' });
const almacenes = () => get('/api/almacen/administracion');
const almacenA = (await almacenes()).find(row => row.codigo === `A${tag}1`);
const almacenB = (await almacenes()).find(row => row.codigo === `B${tag}1`);
assert.ok((await get('/api/almacen/listarActivos')).every(row => row.sucursalId === origen.id));
await api(`/api/almacen/buscar/${almacenB.id}`, { session: admin, status: 404 });
await api('/api/almacen/administracion', { session: sesionB, status: 403 });
assert.equal((await get(`/api/almacen/administracion/${almacenB.id}`)).sucursalId, branchB.id);

const seriesA = await get(`/api/serie/listarPorSucursal/${origen.id}`);
for (const [tipoDocumento, prefix] of [['PROFORMA', 'PF'], ['PEDIDO', 'PD']]) {
  if (!seriesA.some(serie => serie.estado && serie.tipoDocumento === tipoDocumento)) {
    await post('/api/serie/registrar', { sucursalId: origen.id, tipoDocumento, serie: prefix + tag });
  }
}
await api(`/api/serie/listarActivasPorTipo/${branchB.id}?tipoDocumento=PROFORMA`, { session: admin, status: 404 });

await post('/api/categoria/registrar', { nombre: `Categoría ${tag}` });
await post('/api/unidad-medida/registrar', { nombre: `Unidad ${tag}`, codigo: `U${tag}` });
const categoria = (await get('/api/categoria/listarTodo')).find(row => row.nombre === `Categoría ${tag}`);
const unidad = (await get('/api/unidad-medida/listarTodo')).find(row => row.codigo === `U${tag}`);
const productCode = `P${tag}1`;
const productName = `Sensor V7 ${tag}`;
const product = await post('/api/producto/registrar', {
  categoriaId: categoria.id, unidadMedidaId: unidad.id, nombre: productName, codigoProducto: productCode,
  precioUnitarioVenta: 95, stockMinimo: 2, tipoAfectacionIgv: 'GRAVADO',
});
await post('/api/inventario/ajuste', { almacenId: almacenA.id, productoId: product.id, tipo: 'EN', cantidad: 4, motivo: 'Prueba en memoria' });

const ruc = index => `02${tag}00${index}`.padEnd(11, '0');
const clientes = () => get('/api/cliente/listarTodo');
const proveedores = () => get('/api/proveedor/listarTodo');
const clienteLibreNombre = `Cliente libre ${tag}`;
const clienteConDocsNombre = `Cliente con proforma ${tag}`;
const proveedorLibreNombre = `Proveedor libre ${tag}`;
const proveedorConDocsNombre = `Proveedor con pedido ${tag}`;
await post('/api/cliente/registrar', { ruc: ruc(1), razonSocial: clienteLibreNombre }, sesionB);
await post('/api/cliente/registrar', { ruc: ruc(2), razonSocial: clienteConDocsNombre });
await post('/api/proveedor/registrar', { tipoDocumento: 'TAX_ID', numeroDocumento: `EX-${tag}-1`, razonSocial: proveedorLibreNombre });
await post('/api/proveedor/registrar', { tipoDocumento: 'TAX_ID', numeroDocumento: `EX-${tag}-2`, razonSocial: proveedorConDocsNombre });
const cliente = (await clientes()).find(row => row.razonSocial === clienteConDocsNombre);
const proveedor = (await proveedores()).find(row => row.razonSocial === proveedorConDocsNombre);
const proforma = await post('/api/proforma/crear', {
  clienteId: cliente.id, moneda: 'PEN', items: [{ productoId: product.id, cantidad: 1, precioUnitario: 95, descuento: 0 }],
});
await post('/api/producto-proveedor/asociar', { productoId: product.id, proveedorId: proveedor.id, moneda: 'PEN', precioReferencial: 95 });
const asociacion = (await get(`/api/producto-proveedor/listarPorProveedor/${proveedor.id}`)).find(row => row.productoId === product.id);
await post('/api/pedido/registrar', {
  proveedorId: proveedor.id, moneda: 'PEN', items: [{ productoProveedorId: asociacion.id, cantidad: 1, precioUnitario: 95, descuento: 0 }],
});
console.log('PASS datos aislados, dos sedes activas, una inactiva, almacenes operativos acotados, stock y documentos asociados');

const { chromium } = await import(pathToFileURL(resolve(playwright)).href);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const errors = [];

async function start(session) {
  const context = await browser.newContext({ viewport: { width: 1365, height: 630 } });
  await context.addInitScript(session => {
    if (localStorage.getItem('pruebaInicializada')) return;
    localStorage.setItem('pruebaInicializada', '1');
    localStorage.setItem('tokenAcceso', session.tokenAcceso);
    localStorage.setItem('fechaExpiracion', session.fechaExpiracion);
  }, session);
  await context.route('**/*', route => [frontend.origin, backend.origin].includes(new URL(route.request().url()).origin)
    ? route.continue() : route.abort());
  const page = await context.newPage();
  page.setDefaultTimeout(6500);
  page.on('pageerror', error => errors.push(error.message));
  return page;
}

const navigate = (page, path) => page.goto(frontend.origin + path);
const button = (container, name) => container.getByRole('button', { name, exact: typeof name === 'string' });
const modal = (page, name) => page.getByRole('dialog', { name, exact: true });
const label = (container, name) => container.getByLabel(new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*\\*?$`));
const text = (container, value) => container.getByText(value, { exact: typeof value === 'string' });
const card = (page, value) => page.locator('article').filter({ hasText: value });
const tableRow = (page, value) => page.getByRole('row').filter({ hasText: value });
const shot = (page, name) => page.screenshot({ path: resolve(artifactPath, name), animations: 'disabled' });

async function choose(page, container, name, option) {
  await container.getByRole('combobox', { name, exact: true }).click();
  await page.getByRole('option', { name: option, exact: typeof option === 'string' }).click();
}

async function action(page, row, name = 'Editar') {
  const trigger = button(row, 'Acciones');
  await trigger.scrollIntoViewIfNeeded();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await trigger.click();
  await button(page, name).click();
}

async function submit(_page, dialog, name = 'Guardar cambios') {
  await button(dialog, name).click();
  await dialog.waitFor({ state: 'hidden' });
}

let page;
try {
  page = await start(admin);
  await navigate(page, '/configuracion/sucursales');
  await text(page, nombreC).waitFor();
  await text(card(page, nombreC), 'Inactivo').waitFor();
  await action(page, card(page, nombreB));
  let dialog = modal(page, 'Editar sucursal');
  const code = label(dialog, 'Código de establecimiento');
  const codeB = `00${tag}`;
  await code.fill(`02${tag}`);
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /ya existe/i).waitFor();
  assert.equal(await code.getAttribute('aria-invalid'), 'true');
  await code.fill(codeB);
  await shot(page, '01-sucursal.png');
  await submit(page, dialog);
  await text(card(page, nombreB), codeB).waitFor();
  console.log('PASS sucursales, inactivas, duplicidad, ceros iniciales y recarga');

  await navigate(page, '/usuarios');
  await text(card(page, 'Responsable Sur'), nombreB).waitFor();
  await text(page, 'Más filtros').click();
  await choose(page, page, 'Sucursal', `${codeB} · ${nombreB}`);
  assert.equal(await card(page, 'Responsable Origen').count(), 0);
  await button(page, 'Cerrar').click();
  await button(page, 'Nuevo usuario').click();
  dialog = modal(page, 'Nuevo usuario');
  assert.match(await dialog.getByRole('combobox', { name: 'Sucursal' }).inputValue(), new RegExp(origen.nombre));
  await choose(page, dialog, 'Sucursal', `${codeB} · ${nombreB}`);
  await choose(page, dialog, 'Rol', rolVentas.nombre);
  const nuevoCorreo = `nuevo.${tag}@example.test`;
  await label(dialog, 'Nombres').fill('Usuario Nuevo V7');
  await label(dialog, 'Apellidos').fill(tag);
  await label(dialog, 'Correo electrónico').fill(nuevoCorreo);
  await label(dialog, 'Contraseña').fill(password);
  await label(dialog, 'Confirmar contraseña').fill(password);
  await shot(page, '02-nuevo-usuario.png');
  await submit(page, dialog, 'Registrar usuario');
  const nuevo = (await get('/api/usuario/listarTodo')).find(row => row.correo === nuevoCorreo);
  assert.equal(nuevo.sucursalId, branchB.id);
  const sesionAnterior = await login(nuevoCorreo);
  await button(card(page, nuevoCorreo), 'Ver usuario').click();
  dialog = modal(page, 'Detalle de usuario');
  await text(dialog, 'VENTAS').waitFor();
  await shot(page, '03-detalle-usuario.png');
  await button(dialog, 'Cerrar ventana').click();
  await action(page, card(page, nuevoCorreo));
  dialog = modal(page, 'Editar usuario');
  assert.match(await dialog.getByRole('combobox', { name: 'Sucursal' }).inputValue(), new RegExp(nombreB));
  await choose(page, dialog, 'Sucursal', `${origen.codigoEstablecimiento} · ${origen.nombre}`);
  await text(dialog, /cerrará las sesiones activas/).waitFor();
  await submit(page, dialog);
  await api('/api/auth/me', { session: sesionAnterior, status: 401 });
  assert.equal((await login(nuevoCorreo)).usuario.sucursalId, origen.id);
  await button(page, 'Actualizar listado').click();
  await action(page, card(page, adminEmail));
  dialog = modal(page, 'Editar usuario');
  await choose(page, dialog, 'Rol', rolVentas.nombre);
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /administrador efectivo/i).waitFor();
  await button(dialog, 'Cancelar').click();
  await button(page, 'Descartar cambios').click();
  console.log('PASS usuarios de ambas sucursales, filtro, alta ajena, edición, revocación y protección del último administrador');

  await navigate(page, '/configuracion/roles');
  await button(page, 'Nuevo rol').click();
  dialog = modal(page, 'Nuevo rol');
  await label(dialog, 'Nombre del rol').fill(`Rol de interfaz ${tag}`);
  await label(dialog, catalogo.find(modulo => modulo.codigo === 'VENTAS').nombre).check();
  await shot(page, '04-roles.png');
  await submit(page, dialog, 'Registrar rol');
  await text(page, `ROL DE INTERFAZ ${tag}`).waitFor();

  await navigate(page, '/configuracion/almacenes');
  await text(card(page, `B${tag}1`), nombreB).waitFor();
  await choose(page, page, 'Sucursal', `${codeB} · ${nombreB}`);
  assert.equal(await card(page, `A${tag}1`).count(), 0);
  await choose(page, page, 'Sucursal', 'Todas las sucursales');
  await button(page, 'Nuevo almacén').click();
  dialog = modal(page, 'Nuevo almacén');
  await choose(page, dialog, 'Responsable', `Responsable Origen ${tag}`);
  await choose(page, dialog, 'Sucursal', `${codeB} · ${nombreB}`);
  const responsableSelect = dialog.getByRole('combobox', { name: 'Responsable' });
  await responsableSelect.click();
  assert.equal(await responsableSelect.inputValue(), 'Sin asignar');
  await page.getByRole('option', { name: `Responsable Sur ${tag}` }).waitFor();
  assert.equal(await page.getByRole('option', { name: `Responsable Origen ${tag}` }).count(), 0);
  await page.getByRole('option', { name: `Responsable Sur ${tag}` }).click();
  await label(dialog, 'Código').fill(`b${tag}2`);
  await shot(page, '05-almacen.png');
  await submit(page, dialog, 'Registrar almacén');
  assert.equal((await almacenes()).find(row => row.codigo === `B${tag}2`).responsableId, responsableB.id);
  assert.ok(!(await get('/api/almacen/listarActivos')).some(row => row.sucursalId === branchB.id));
  await action(page, card(page, `A${tag}1`));
  dialog = modal(page, 'Editar almacén');
  await label(dialog, 'Código').fill(`A${tag}2`);
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /ya existe/i).waitFor();
  assert.equal(await label(dialog, 'Código').getAttribute('aria-invalid'), 'true');
  await label(dialog, 'Código').fill(`A${tag}3`);
  await submit(page, dialog);
  assert.equal((await get(`/api/almacen/administracion/${almacenA.id}`)).codigo, `A${tag}3`);
  const stock = await get(`/api/inventario/stock/almacen/${almacenA.id}`);
  assert.ok(stock.some(row => row.productoId === product.id && Number(row.stockFisico) === 4));
  console.log('PASS almacenes, responsables por sede, carga administrativa, alcance operativo y cambio de código con stock');

  await navigate(page, '/configuracion/series');
  await button(page, 'Nueva serie').click();
  dialog = modal(page, 'Nueva serie');
  await choose(page, dialog, 'Sucursal', `${codeB} · ${nombreB}`);
  await choose(page, dialog, 'Tipo de documento', 'Proforma');
  await label(dialog, 'Serie').fill(`PS${tag}`);
  await submit(page, dialog, 'Registrar serie');
  await action(page, tableRow(page, `PS${tag}`), 'Sustituir serie');
  dialog = modal(page, 'Sustituir serie');
  assert.equal(await label(dialog, 'Sucursal').inputValue(), nombreB);
  assert.equal(await label(dialog, 'Sucursal').getAttribute('readonly'), '');
  await label(dialog, 'Serie').fill(`QT${tag}`);
  await label(dialog, `Confirmo desactivar PS${tag} y utilizar la nueva serie.`).check();
  await shot(page, '06-serie.png');
  await submit(page, dialog, 'Confirmar cambio');
  const seriesB = await get(`/api/serie/listarPorSucursal/${branchB.id}`);
  assert.ok(seriesB.some(row => row.serie === `QT${tag}` && row.estado && row.ultimoCorrelativo === 0));
  assert.ok(seriesB.some(row => row.serie === `PS${tag}` && !row.estado));
  await choose(page, page, 'Sucursal', `${codeB} · ${nombreB}`);
  await tableRow(page, `QT${tag}`).waitFor();
  assert.ok(!(await page.getByRole('row').allTextContents()).some(row => row.includes(origen.nombre)));
  console.log('PASS alta y sustitución de serie en otra sucursal con correlativo inicial del backend');

  await navigate(page, '/productos');
  await button(card(page, productName), 'Ver producto').click();
  const detail = modal(page, 'Detalle del producto');
  for (const tab of ['Información general', 'Presentaciones', 'Proveedores', 'Existencias']) await button(detail, tab).waitFor();
  await button(detail, 'Editar producto').click();
  dialog = modal(page, 'Editar producto');
  const nuevoCodigo = `P${tag}2`;
  await label(dialog, 'Código').fill(nuevoCodigo.toLowerCase());
  await shot(page, '07-producto.png');
  await submit(page, dialog);
  await text(detail, nuevoCodigo).waitFor();
  const actualizado = await get(`/api/producto/buscar/${product.id}`);
  assert.equal(actualizado.codigoProducto, nuevoCodigo);
  assert.equal(actualizado.precioUnitarioVenta, 95);
  assert.equal(actualizado.stockFisico, 4);
  const historia = await get(`/api/proforma/buscar/${proforma.id}`);
  assert.equal(historia.detalles[0].productoCodigo, productCode);
  await button(detail, 'Cerrar').click();
  await text(card(page, productName), new RegExp(nuevoCodigo)).waitFor();
  console.log('PASS modificación de producto, cuatro pestañas, stock, precio, UUID, detalle/lista y código histórico de proforma');

  await navigate(page, '/clientes');
  await action(page, card(page, clienteLibreNombre));
  dialog = modal(page, 'Editar cliente');
  await label(dialog, 'RUC').fill(ruc(2));
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /ya existe/i).waitFor();
  assert.equal(await label(dialog, 'RUC').getAttribute('aria-invalid'), 'true');
  await label(dialog, 'RUC').fill(ruc(3));
  await submit(page, dialog);
  assert.equal((await clientes()).find(row => row.razonSocial === clienteLibreNombre).ruc, ruc(3));
  await action(page, card(page, clienteConDocsNombre));
  dialog = modal(page, 'Editar cliente');
  await label(dialog, 'RUC').fill(ruc(4));
  await label(dialog, 'Dirección').fill('Av. Prueba 123');
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /documentos comerciales asociados/i).waitFor();
  assert.equal(await label(dialog, 'Dirección').inputValue(), 'Av. Prueba 123');
  await shot(page, '08-cliente.png');
  await button(dialog, 'Restablecer RUC original').click();
  await submit(page, dialog);
  assert.equal((await clientes()).find(row => row.id === cliente.id).direccion, 'Av. Prueba 123');

  await navigate(page, '/proveedores');
  await action(page, card(page, proveedorLibreNombre));
  dialog = modal(page, 'Editar proveedor');
  assert.equal(await dialog.getByRole('combobox', { name: 'Tipo de documento' }).isDisabled(), true);
  await label(dialog, 'Número de documento').fill(`EX-${tag}-2`);
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /ya existe/i).waitFor();
  assert.equal(await label(dialog, 'Número de documento').getAttribute('aria-invalid'), 'true');
  await label(dialog, 'Número de documento').fill(`EX-${tag}-9`);
  await submit(page, dialog);
  assert.equal((await proveedores()).find(row => row.razonSocial === proveedorLibreNombre).numeroDocumento, `EX-${tag}-9`);
  await action(page, card(page, proveedorConDocsNombre));
  dialog = modal(page, 'Editar proveedor');
  await label(dialog, 'Número de documento').fill(`OT-${tag}`);
  await label(dialog, 'Persona de contacto').fill('Contacto V7');
  await button(dialog, 'Guardar cambios').click();
  await text(dialog, /documentos comerciales asociados/i).waitFor();
  assert.equal(await label(dialog, 'Persona de contacto').inputValue(), 'Contacto V7');
  await shot(page, '09-proveedor.png');
  await button(dialog, 'Restablecer documento original').click();
  await submit(page, dialog);
  assert.equal((await proveedores()).find(row => row.id === proveedor.id).contacto, 'Contacto V7');
  console.log('PASS identificadores comerciales, duplicados y restauración sin perder otros cambios');

  const auditoria = await get(`/api/auditoria/listar?usuarioId=${responsableB.id}`);
  assert.ok(auditoria.content.some(row => row.entidad === 'Cliente'));
  assert.ok(auditoria.content.every(row => !Object.hasOwn(row, 'sucursalId')));
  await navigate(page, '/reportes/auditoria');
  await text(page, 'Periodo').click();
  await button(page, 'Abrir calendario de Desde').click();
  const calendar = modal(page, 'Calendario de Desde');
  await calendar.getByRole('grid').waitFor();
  await page.keyboard.press('Escape');
  await calendar.waitFor({ state: 'hidden' });
  await button(page, 'Cerrar').click();
  await button(page, 'Ver detalle').first().click();
  await modal(page, 'Detalle de auditoría').waitFor();
  await shot(page, '10-auditoria.png');

  const restricted = await start(sesionB);
  await navigate(restricted, '/usuarios');
  await action(restricted, card(restricted, adminEmail));
  dialog = modal(restricted, 'Editar usuario');
  const denied = restricted.waitForResponse(response => response.url().endsWith('/api/usuario/actualizar') && response.status() === 403);
  await button(dialog, 'Guardar cambios').click();
  const deniedBody = await (await denied).json();
  await text(dialog.getByRole('alert'), deniedBody.mensaje ?? deniedBody.message ?? 'No tienes permisos para esta operación.').waitFor();
  assert.ok(await restricted.evaluate(() => !!localStorage.getItem('tokenAcceso')));
  await button(dialog, 'Cancelar').click();
  await patch('/api/rol/actualizar', { id: rolMixto.id, nombre: rolMixto.nombre, modulosIds: rolVentas.modulos.map(modulo => modulo.id) });
  await button(restricted, 'Actualizar listado').click();
  await restricted.getByRole('heading', { name: 'Acceso denegado', exact: true }).waitFor();
  assert.ok(await restricted.evaluate(() => !!localStorage.getItem('tokenAcceso')));
  const vigente = await get('/api/auth/me', sesionB);
  assert.deepEqual(vigente.modulos.map(modulo => modulo.codigo), ['VENTAS']);
  await patch(`/api/usuario/cambiarContrasena/${responsableB.id}`, { passwordPlano: password });
  await restricted.evaluate(() => window.dispatchEvent(new Event('focus')));
  await restricted.waitForURL('**/login');
  assert.equal(await restricted.evaluate(() => localStorage.getItem('tokenAcceso')), null);
  console.log('PASS auditoría de empresa, calendario, 403 conserva sesión, /me actualiza módulos y 401 redirige');
  assert.deepEqual(errors, []);
} catch (error) {
  if (page) await shot(page, 'diagnostico.png');
  throw error;
} finally {
  await browser.close();
}
