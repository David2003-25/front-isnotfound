import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const frontend = new URL(process.env.ISNOTFOUND_TEST_FRONTEND ?? 'http://127.0.0.1:5187');
const backend = new URL(process.env.ISNOTFOUND_TEST_API ?? 'http://127.0.0.1:18087');
for (const url of [frontend, backend]) {
  assert.ok(url.protocol === 'http:' && ['127.0.0.1', 'localhost'].includes(url.hostname), 'Usa una instancia local descartable.');
}
const password = process.env.ISNOTFOUND_TEST_PASSWORD;
const playwright = process.env.PLAYWRIGHT_CORE;
assert.ok(password && playwright, 'Configura ISNOTFOUND_TEST_PASSWORD y PLAYWRIGHT_CORE.');
const captures = resolve(process.env.ISNOTFOUND_TEST_CAPTURES ?? 'codigoNuevo/refinamiento-final');
await mkdir(captures, { recursive: true });
const tag = Date.now().toString().slice(-6);
let session;

async function api(path, data) {
  const response = await fetch(new URL(path, backend), {
    method: data === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(session && { Authorization: `Bearer ${session.tokenAcceso}` }) },
    body: data === undefined ? undefined : JSON.stringify(data),
  });
  const body = await response.text();
  assert.ok(response.ok, `${path} devolvió ${response.status} ${body}`);
  return body ? JSON.parse(body) : undefined;
}

session = await api('/api/auth/login', {
  correo: process.env.ISNOTFOUND_TEST_ADMIN ?? 'admin.v7@example.test', passwordPlano: password,
});
const empresa = await api('/api/empresa');
const sucursalId = session.usuario.sucursalId;
const series = await api(`/api/serie/listarPorSucursal/${sucursalId}`);
for (const [tipoDocumento, prefix] of [
  ['PROFORMA', 'P'], ['VENTA', 'V'], ['FACTURA', 'F'], ['NOTA_DEBITO', 'ND'],
  ['NOTA_CREDITO', 'NC'], ['GRE', 'G'], ['TRASLADO', 'T'], ['DEVOLUCION', 'D'], ['PEDIDO', 'PD'], ['COMPRA', 'C'],
]) {
  if (!series.some(row => row.estado && row.tipoDocumento === tipoDocumento)) {
    await api('/api/serie/registrar', { sucursalId, tipoDocumento, serie: prefix + tag });
  }
}
const codes = [`O${tag}`, `D${tag}`];
for (const [index, codigo] of codes.entries()) {
  await api('/api/almacen/registrar', { sucursalId, codigo, ubicacion: `Dirección de prueba ${index + 1}`, ubigeo: '150101' });
}
const warehouses = await api('/api/almacen/listarActivos');
const [origin, destination] = codes.map(code => warehouses.find(row => row.codigo === code));
await api('/api/categoria/registrar', { nombre: `Riego documental ${tag}` });
await api('/api/unidad-medida/registrar', { nombre: `Unidad ${tag}`, codigo: `U${tag}` });
const categoriaId = (await api('/api/categoria/listarTodo')).find(row => row.nombre === `Riego documental ${tag}`).id;
const unidadMedidaId = (await api('/api/unidad-medida/listarTodo')).find(row => row.codigo === `U${tag}`).id;
const nombres = [`Sistema automatizado de riego para grandes extensiones ${tag}`, `Filtro exonerado de prueba ${tag}`];
const products = [];
for (const [index, nombre] of nombres.entries()) {
  const product = await api('/api/producto/registrar', {
    categoriaId, unidadMedidaId, nombre, codigoProducto: `X${tag}${index}`, stockMinimo: 1,
    precioUnitarioVenta: index ? 45.5 : 850000.125, tipoAfectacionIgv: index ? 'EXONERADO' : 'GRAVADO',
  });
  await api('/api/inventario/ajuste', { almacenId: origin.id, productoId: product.id, tipo: 'EN', cantidad: 10, motivo: 'Prueba en memoria' });
  products.push(product);
}
const razonSocial = `Agroexportadora Valle Verde Sociedad Anónima Cerrada ${tag}`;
await api('/api/cliente/registrar', { ruc: `02${tag}913`, razonSocial, direccion: 'Av. de prueba 151', ubigeo: '150101' });
const supplierName = `Proveedor de riego ${tag}`;
await api('/api/proveedor/registrar', { tipoDocumento: 'TAX_ID', numeroDocumento: `EXT-${tag}-001`, razonSocial: supplierName });
const supplier = (await api('/api/proveedor/listarTodo')).find(row => row.razonSocial === supplierName);
await api('/api/producto-proveedor/asociar', {
  productoId: products[0].id, proveedorId: supplier.id, moneda: 'PEN', precioReferencial: 750,
});
const link = (await api(`/api/producto-proveedor/listarPorProveedor/${supplier.id}`)).find(row => row.productoId === products[0].id);
const pedido = await api('/api/pedido/registrar', {
  proveedorId: supplier.id, moneda: 'PEN', items: [{ productoProveedorId: link.id, cantidad: 2, precioUnitario: 750, descuento: 0 }],
});

const { chromium } = await import(pathToFileURL(resolve(playwright)).href);
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
const context = await browser.newContext({ viewport: { width: 1365, height: 630 } });
await context.addInitScript(value => {
  localStorage.setItem('tokenAcceso', value.tokenAcceso);
  localStorage.setItem('fechaExpiracion', value.fechaExpiracion);
}, session);
await context.route('**/*', route => [frontend.origin, backend.origin].includes(new URL(route.request().url()).origin)
  ? route.continue() : route.abort());
const page = await context.newPage();
page.setDefaultTimeout(9000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const go = path => page.goto(new URL(path, frontend).href);
const button = (name, scope = page) => scope.getByRole('button', { name, exact: typeof name === 'string' });
const dialog = (name) => page.getByRole('dialog', { name, exact: true });
const label = (name) => page.getByLabel(new RegExp(`^${name}\\s*\\*?$`));
const findText = (name, scope = page) => scope.getByText(name, { exact: typeof name === 'string' });
const row = value => page.getByRole('row').filter({ hasText: value });
const shot = (name, fullPage = false) => page.screenshot({
  path: resolve(captures, `${name}.png`), animations: 'disabled', fullPage,
});
const amount = (value, currency = 'US$') => `${currency} ${value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

async function choose(name, value) {
  await page.getByRole('combobox', { name, exact: true }).click();
  await page.getByRole('option', { name: value, exact: typeof value === 'string' }).click();
}

async function submit(title, action, path) {
  await button('Continuar').click();
  const response = page.waitForResponse(event => event.request().method() === 'POST' && new URL(event.url()).pathname === path);
  await button(action, dialog(title)).click();
  const result = await response;
  assert.ok(result.ok(), `${path} devolvió ${result.status()} ${await result.text()}`);
  return result;
}

async function checkRuc() {
  const field = label('RUC transportista');
  assert.equal(await field.getAttribute('maxlength'), '11');
  await field.fill('');
  await field.pressSequentially('0x01234y567890123');
  assert.equal(await field.inputValue(), '00123456789');
  await field.press('Backspace');
  assert.equal(await field.inputValue(), '0012345678');
  await field.selectText();
  await field.evaluate(input => {
    const clipboardData = new DataTransfer();
    clipboardData.setData('text/plain', '00-123x45.6789 2026');
    input.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
  });
  assert.equal(await field.inputValue(), '00123456789');
  await field.selectText();
  await field.press('Backspace');
  assert.equal(await field.inputValue(), '');
  await field.pressSequentially('0012');
  assert.equal(await field.inputValue(), '0012');
}

try {
  await go('/proformas/nuevo');
  await choose('Cliente', new RegExp(tag));
  await choose('Moneda', /USD|Dólares/);
  await button('Agregar productos').click();
  for (const name of nombres) await dialog('Agregar productos').getByRole('checkbox', { name: new RegExp(name) }).check();
  await button('Agregar productos', dialog('Agregar productos')).click();
  let writes = 0;
  let reads = 0;
  let receiptId;
  let failReceiptRead = true;
  await page.route('**/api/proforma/buscar/*', async route => {
    if (new URL(route.request().url()).pathname.endsWith(`/${receiptId}`)) {
      reads++;
      if (failReceiptRead) {
        await route.fulfill({ status: 503, json: { mensaje: 'Consulta temporalmente indisponible.' } });
        return;
      }
    }
    await route.continue();
  });
  await page.route('**/api/proforma/crear', async route => {
    writes++;
    const response = await route.fetch();
    if (!response.ok()) return route.fulfill({ response });
    const saved = await response.json();
    receiptId = saved.id;
    await route.fulfill({ response, json: { id: saved.id } });
  });
  const partial = await (await submit('Confirmar proforma', 'Registrar proforma', '/api/proforma/crear')).json();
  await button('Reintentar').waitFor();
  const initialReads = reads;
  failReceiptRead = false;
  await button('Reintentar').click();
  await page.getByRole('heading', { name: 'Proforma registrada correctamente' }).waitFor();
  const proforma = await api(`/api/proforma/buscar/${partial.id}`);
  for (const value of [proforma.numeroCompleto, empresa.razonSocial, razonSocial, 'Sin vencimiento', 'Vigente', amount(proforma.importeTotal)]) {
    await findText(value).first().waitFor();
  }
  assert.equal(writes, 1);
  assert.ok(initialReads > 0 && reads > initialReads);
  const items = page.getByRole('table', { name: 'Productos del documento' });
  assert.equal(await items.getByRole('row').count(), 3);
  await button('Descargar PDF').waitFor();
  await shot('01-proforma-registrada', true);
  await button('Generar venta').click();
  const response = await submit('Confirmar venta', 'Registrar venta', '/api/venta/registrar');
  const venta = await response.json();
  await page.getByRole('heading', { name: 'Venta registrada correctamente' }).waitFor();
  for (const value of [venta.factura.numeroCompleto, `Venta ${venta.numeroCompleto}`, empresa.razonSocial, 'Contado', amount(venta.importeTotalOriginal)]) {
    await findText(value).first().waitFor();
  }
  assert.equal(await items.getByRole('row').count(), 3);
  assert.equal(await findText(/Pendiente de despacho|Despacho parcial|sin validez tributaria/).count(), 0);
  assert.equal(await button(/nota de débito|nota de crédito/i).count(), 0);
  await shot('02-venta-registrada', true);
  const download = page.waitForEvent('download');
  await button('Descargar factura').click();
  assert.match((await download).suggestedFilename(), /\.pdf$/i);
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot('03-venta-registrada-movil', true);
  await page.setViewportSize({ width: 1365, height: 630 });
  await button('Ver venta').click();
  await button('Nota de débito').waitFor();
  assert.equal(await page.getByRole('tablist').count(), 0);
  assert.equal(await button(/nota de débito/i).count(), 1);
  assert.equal(await button(/nota de crédito/i).count(), 1);

  const invoice = await api(`/api/comprobante/buscar/${venta.factura.id}`);
  await api('/api/comprobante/notaDebito', {
    facturaId: invoice.id, motivo: 'CORRECCION_PRECIO',
    detalles: [{ detalleFacturaId: invoice.detalles[0].id, montoAjuste: '100.00' }],
  });
  const updated = await api(`/api/venta/buscar/${venta.id}`);
  const listed = (await api('/api/venta/listarTodo')).find(value => value.id === venta.id);
  assert.equal(listed.importeTotalOriginal, updated.importeTotalOriginal);
  assert.equal(updated.importeTotalOriginal, venta.importeTotalOriginal);
  assert.equal(listed.importeVigente, updated.importeVigente);
  assert.ok(updated.importeVigente > updated.importeTotalOriginal);
  console.log(`PASS total original ${amount(venta.importeTotalOriginal)}, total vigente ${amount(listed.importeVigente)} (${venta.numeroCompleto})`);

  await button('Generar GRE').click();
  await choose('Almacén de origen', new RegExp(origin.codigo));
  await checkRuc();
  await label('Razón social transportista').fill('Transportista de prueba SAC');
  await page.getByRole('spinbutton', { name: `Cantidad de ${nombres[0]}`, exact: true }).fill('1');
  await button('Continuar').click();
  assert.equal(await label('RUC transportista').evaluate(input => input.validity.patternMismatch), true);
  assert.equal(await dialog('Registrar GRE').count(), 0);
  await label('RUC transportista').fill('00123456789');
  await shot('04-gre-de-venta');
  const greResponse = await submit('Registrar GRE', 'Registrar GRE', '/api/gre/registrar');
  assert.equal(greResponse.request().postDataJSON().transportistaRuc, '00123456789');
  const guia = (await api('/api/gre/listarTodo')).find(record => record.ventaId === venta.id);
  assert.ok(guia);

  await go('/ventas');
  const saleRow = row(venta.numeroCompleto);
  await findText('Despacho parcial', saleRow).waitFor();
  await findText(amount(updated.importeVigente), saleRow).waitFor();
  assert.deepEqual(await saleRow.getByRole('button').allTextContents(), ['Ver venta']);
  await shot('05-listado-ventas');
  await button('Ver venta', saleRow).click();
  await findText(amount(updated.importeTotalOriginal)).first().waitFor();
  await findText(amount(updated.importeVigente)).first().waitFor();
  await go('/proformas');
  const proformaRow = row(proforma.numeroCompleto);
  await findText('Atendida', proformaRow).waitFor();
  assert.deepEqual(await proformaRow.getByRole('button').allTextContents(), ['Ver proforma']);
  await shot('06-listado-proformas');
  await button('Ver proforma', proformaRow).click();
  await button('Descargar PDF').waitFor();
  assert.equal(await button('Generar venta').count(), 0);
  assert.equal(await button('Cancelar proforma').count(), 0);
  await go('/pedidos');
  const pedidoRow = row(pedido.numeroCompleto);
  await button('Ver pedido', pedidoRow).waitFor();
  assert.deepEqual(await pedidoRow.getByRole('button').allTextContents(), ['Ver pedido']);
  await shot('07-listado-pedidos');
  await button('Ver pedido', pedidoRow).click();
  await button('Registrar compra').waitFor();
  await button('Cancelar pedido').waitFor();
  const compra = await api('/api/compra/registrar', {
    pedidoId: pedido.id, proveedorId: supplier.id, moneda: 'PEN',
    items: [{ productoProveedorId: link.id, cantidad: 2, precioUnitario: 750, descuento: 0,
      distribuciones: [{ almacenId: origin.id, cantidad: 1 }, { almacenId: destination.id, cantidad: 1 }] }],
  });
  await go('/compras');
  const purchaseRow = row(compra.numeroCompleto);
  await button('Ver compra', purchaseRow).waitFor();
  assert.deepEqual(await purchaseRow.getByRole('button').allTextContents(), ['Ver compra']);
  await shot('07b-listado-compras');
  await button('Ver compra', purchaseRow).click();
  await page.getByRole('heading', { name: 'Resumen de compra' }).waitFor();
  await findText(nombres[0]).waitFor();
  const compraGuardada = await api(`/api/compra/buscar/${compra.id}`);
  assert.deepEqual(new Set(compraGuardada.distribucionesPorProducto.map(item => item.almacenId)), new Set([origin.id, destination.id]));

  await go('/movimientos/gre');
  const greRow = row(guia.numeroCompleto);
  await button('Ver guía', greRow).waitFor();
  assert.deepEqual(await greRow.getByRole('button').allTextContents(), ['Ver guía']);
  await shot('08-listado-gre');
  await button('Ver guía', greRow).click();
  await button('Descargar GRE', dialog(guia.numeroCompleto)).waitFor();
  await go('/movimientos/traslados/nuevo');
  await choose('Almacén de origen', new RegExp(origin.codigo));
  await choose('Almacén de destino', new RegExp(destination.codigo));
  await checkRuc();
  await label('Razón social transportista').fill('Transportista de prueba SAC');
  await button('Agregar productos').click();
  await dialog('Agregar productos').getByRole('checkbox', { name: new RegExp(nombres[1]) }).check();
  await button('Agregar productos', dialog('Agregar productos')).click();
  await button('Continuar').click();
  assert.equal(await label('RUC transportista').evaluate(input => input.validity.patternMismatch), true);
  assert.equal(await dialog('Registrar traslado').count(), 0);
  await label('RUC transportista').fill('00123456789');
  await shot('09-traslado');
  const trasladoResponse = await submit('Registrar traslado', 'Registrar traslado', '/api/traslado/registrar');
  assert.equal(trasladoResponse.request().postDataJSON().transportistaRuc, '00123456789');
  const traslado = await trasladoResponse.json();
  const transferRow = row(traslado.numeroCompleto);
  await button('Ver traslado', transferRow).waitFor();
  await shot('09b-listado-traslados');
  await button('Ver traslado', transferRow).click();
  await button('Descargar GRE', dialog(traslado.numeroCompleto)).waitFor();

  const devolucion = await api('/api/devolucion/registrar', {
    ventaId: venta.id, almacenId: origin.id, motivo: 'Devolución de prueba',
    detalles: [{ detalleVentaId: venta.detalles.find(item => item.productoId === products[0].id).id, cantidad: 1 }],
  });
  await go('/movimientos/devoluciones');
  const returnRow = row(devolucion.numeroCompleto);
  await button('Ver devolución', returnRow).waitFor();
  assert.deepEqual(await returnRow.getByRole('button').allTextContents(), ['Ver devolución']);
  await shot('10-listado-devoluciones');
  await button('Ver devolución', returnRow).click();
  await button('Evaluar devolución', dialog(devolucion.numeroCompleto)).click();
  const evaluation = dialog('Evaluar devolución');
  await evaluation.getByRole('spinbutton', { name: `Apta de ${nombres[0]}`, exact: true }).fill('1');
  await evaluation.getByRole('spinbutton', { name: `Baja de ${nombres[0]}`, exact: true }).fill('0');
  const evaluationSaved = page.waitForResponse(event => event.request().method() === 'PATCH'
    && new URL(event.url()).pathname === `/api/devolucion/evaluar/${devolucion.id}`);
  await button('Guardar evaluación', evaluation).click();
  assert.ok((await evaluationSaved).ok());
  await evaluation.waitFor({ state: 'hidden' });
  await findText('Evaluada', dialog(devolucion.numeroCompleto)).waitFor();
  assert.equal(await button('Evaluar devolución', dialog(devolucion.numeroCompleto)).count(), 0);

  await go('/clientes');
  const client = page.locator('article').filter({ hasText: razonSocial });
  const trigger = button('Acciones', client);
  await trigger.focus();
  await trigger.press('ArrowDown');
  const menu = page.getByRole('menu', { name: 'Acciones' });
  const edit = menu.getByRole('menuitem', { name: 'Editar' });
  await edit.waitFor();
  assert.equal(await edit.evaluate(field => document.activeElement === field), true);
  await edit.press('End');
  assert.equal(await menu.getByRole('menuitem').last().evaluate(field => document.activeElement === field), true);
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert.equal(await trigger.evaluate(field => document.activeElement === field), true);
  await shot('11-maestro-clientes');
  await go('/reportes/auditoria');
  const nextPage = button('Página siguiente');
  await nextPage.waitFor();
  const secondPage = page.waitForResponse(event => {
    const request = new URL(event.url());
    return request.pathname === '/api/auditoria/listar' && request.searchParams.get('page') === '1';
  });
  await nextPage.click();
  assert.equal((await (await secondPage).json()).number, 1);
  await findText(/^2 \/ \d+$/).waitFor();
  await findText('Periodo').click();
  await label('Desde').fill('01/01/2024');
  assert.equal(await label('Desde').getAttribute('aria-invalid'), null);
  await button('Abrir calendario de Desde').click();
  await page.getByRole('grid').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('grid').waitFor({ state: 'hidden' });
  assert.equal(await label('Desde').inputValue(), '01/01/2024');
  assert.deepEqual(errors, []);
  console.log('PASS confirmaciones, PDF, detalle de venta, despacho parcial, pedidos, compras, logística, RUC, teclado, móvil, filtros y paginación');
} catch (error) {
  await shot('diagnostico');
  console.error('URL de la falla:', page.url());
  throw error;
} finally {
  await browser.close();
}
