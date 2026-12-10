import assert from 'node:assert/strict';
import test from 'node:test';
import { deSucursal, opcionesSucursales, responsablesActivos } from '../src/features/configuracion/sucursales.ts';
import { actualizarUsuarioPayload, inicializarUsuario } from '../src/features/usuarios/usuarioFormulario.ts';
import { almacenService, listarSeriesEmpresa, serieService, sucursalService } from '../src/services/configuracionService.ts';
import { comprasService } from '../src/services/comprasService.ts';
import { AUTH_EXPIRED_EVENT, AUTH_PERMISSIONS_EVENT, HttpError, httpClient } from '../src/services/httpClient.ts';
import { almacenAdministracionUrl, almacenesAdministracionUrl } from '../src/services/rutasAdministrativas.ts';
import { usuarioService } from '../src/services/seguridadService.ts';
import { ventasService } from '../src/services/ventasService.ts';
import { abarcaCatalogo, puedeDelegar } from '../src/utils/delegacion.ts';
import { codigoComercial, esRucValido, validarIdentificador } from '../src/utils/identificadores.ts';

function mockHttp(t, respond) {
  const requests = [];
  const tokens = new Map([['tokenAcceso', 'prueba'], ['usuario', '{}'], ['fechaExpiracion', '2030-01-01']]);
  t.mock.method(globalThis, 'fetch', async (url, request) => {
    const path = new URL(url).pathname;
    const body = request.body ? JSON.parse(request.body) : undefined;
    requests.push({ path, method: request.method ?? 'GET', body });
    return respond(path, request, body);
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: key => tokens.get(key) ?? null, removeItem: key => tokens.delete(key) },
  });
  Object.defineProperty(globalThis, 'window', { configurable: true, value: new EventTarget() });
  t.after(() => { delete globalThis.localStorage; delete globalThis.window; });
  return { requests, tokens };
}

test('el selector y el filtro de sucursal conservan activas, inactivas y ceros iniciales', () => {
  const options = opcionesSucursales([
    { id: 'a', codigoEstablecimiento: '0000', nombre: 'Lima', estado: true },
    { id: 'b', codigoEstablecimiento: '0042', nombre: 'Sur', estado: false },
  ], 'Todas las sucursales');
  assert.deepEqual(options.map(option => option.label), ['Todas las sucursales', '0000 · Lima', '0042 · Sur (inactiva)']);
  const usuarios = [{ id: '1', sucursalId: 'a', estado: true }, { id: '2', sucursalId: 'b', estado: true }, { id: '3', sucursalId: 'b', estado: false }];
  assert.deepEqual(deSucursal(usuarios, '').map(user => user.id), ['1', '2', '3']);
  assert.deepEqual(deSucursal(usuarios, 'b').map(user => user.id), ['2', '3']);
  assert.deepEqual(responsablesActivos(usuarios, 'b').map(user => user.id), ['2']);
});

test('delegación y catálogo completo dependen de los UUID de módulos y funcionan con nombres distintos', () => {
  const catalogo = [{ id: 'usuarios' }, { id: 'ventas' }, { id: 'otro' }];
  const roles = [{ nombre: 'Coordinación', modulos: catalogo }, { nombre: 'Operaciones', modulos: catalogo.slice().reverse() }];
  for (const rol of roles) assert.equal(abarcaCatalogo(rol.modulos, catalogo), true);
  assert.equal(abarcaCatalogo(catalogo, []), false);
  assert.equal(puedeDelegar([catalogo[0]], [catalogo[0]]), true);
  assert.equal(puedeDelegar([catalogo[0]], [catalogo[1]]), false);
  assert.equal(abarcaCatalogo(catalogo.slice(0, 2), catalogo), false);
});

test('usuario inicia en la sucursal correcta y el alta y edición respetan la sucursal elegida', async t => {
  const { requests } = mockHttp(t, () => new Response(null, { status: 204 }));
  const original = { id: '1', nombre: 'Julia', apellido: 'Torres', correo: 'julia@example.test', rolId: 'r', sucursalId: 'b' };
  assert.equal(inicializarUsuario(null, 'a').sucursalId, 'a');
  const edit = inicializarUsuario(original, 'a');
  assert.equal(edit.sucursalId, 'b');
  const unchanged = actualizarUsuarioPayload(original, edit);
  assert.equal(Object.hasOwn(unchanged, 'sucursalId'), false);
  await usuarioService.actualizar(actualizarUsuarioPayload(original, { ...edit, sucursalId: 'a' }));
  await usuarioService.crear({ ...edit, passwordPlana: 'prueba temporal' });
  assert.deepEqual(requests.map(request => [request.path, request.method, request.body.sucursalId]), [
    ['/api/usuario/actualizar', 'PATCH', 'a'], ['/api/usuario/registrar', 'POST', 'b'],
  ]);
  assert.equal(requests[0].body.usuarioId, '1');
});

test('almacenes administrativos y operativos conservan rutas independientes y se consultan series por sucursal', async t => {
  const { requests } = mockHttp(t, path => new Response(JSON.stringify(
    path.startsWith('/api/serie/') ? [{ sucursalId: path.split('/').at(-1) }] : [],
  )));
  assert.equal(almacenAdministracionUrl('abc'), '/api/almacen/administracion/abc');
  await httpClient(almacenesAdministracionUrl);
  await httpClient('/api/almacen/listarActivos');
  const series = await listarSeriesEmpresa('a,b', new AbortController().signal);
  assert.deepEqual(series, [{ sucursalId: 'a' }, { sucursalId: 'b' }]);
  assert.deepEqual(requests.map(request => request.path), [
    '/api/almacen/administracion', '/api/almacen/listarActivos', '/api/serie/listarPorSucursal/a', '/api/serie/listarPorSucursal/b',
  ]);
});

test('escrituras administrativas conservan sucursal y códigos de texto en sus DTO', async t => {
  const { requests } = mockHttp(t, () => new Response(null, { status: 204 }));
  const codigo = validarIdentificador('0042', 12, 'El código de establecimiento');
  assert.throws(() => validarIdentificador('   ', 12, 'El código de establecimiento'), /12 caracteres/);
  await sucursalService.actualizar({ id: 'a', codigoEstablecimiento: codigo });
  await almacenService.crear({ sucursalId: 'b', responsableId: 'u-b', codigo: codigoComercial(' alm-008 ') });
  await almacenService.actualizar({ id: 'alm-b', codigo: codigoComercial('alm-009') });
  await serieService.crear({ sucursalId: 'b', tipoDocumento: 'PEDIDO', serie: 'PB01' });
  await serieService.sustituir('anterior', { sucursalId: 'b', tipoDocumento: 'PEDIDO', serie: 'PB02' });
  assert.deepEqual(requests.map(r => r.body), [
    { id: 'a', codigoEstablecimiento: '0042' },
    { sucursalId: 'b', responsableId: 'u-b', codigo: 'ALM-008' },
    { id: 'alm-b', codigo: 'ALM-009' },
    { sucursalId: 'b', tipoDocumento: 'PEDIDO', serie: 'PB01' },
    { sucursalId: 'b', tipoDocumento: 'PEDIDO', serie: 'PB02' },
  ]);
});

test('los PATCH comerciales respetan el DTO, el mensaje por documentos y el conflicto 409', async t => {
  const { requests } = mockHttp(t, (path, _request, body) => {
    if (body.ruc) return Response.json({ message: 'El cliente tiene documentos comerciales asociados.' }, { status: 400 });
    if (body.numeroDocumento) return Response.json({ message: 'Ya existe un proveedor con el documento.' }, { status: 409 });
    return new Response(null, { status: 204 });
  });
  assert.equal(esRucValido('02012345678'), true);
  assert.equal(esRucValido('X2012345678'), false);
  await assert.rejects(ventasService.actualizarCliente({ id: 'cliente', ruc: '02012345678', direccion: 'Av. Lima' }),
    { status: 400, message: 'El cliente tiene documentos comerciales asociados.' });
  await ventasService.actualizarCliente({ id: 'cliente', direccion: 'Av. Lima' });
  await assert.rejects(comprasService.actualizarProveedor({ id: 'proveedor', numeroDocumento: 'EX-40' }),
    { status: 409, message: 'Ya existe un proveedor con el documento.' });
  assert.deepEqual(requests.map(request => [request.path, request.body]), [
    ['/api/cliente/actualizar', { id: 'cliente', ruc: '02012345678', direccion: 'Av. Lima' }],
    ['/api/cliente/actualizar', { id: 'cliente', direccion: 'Av. Lima' }],
    ['/api/proveedor/actualizar', { id: 'proveedor', numeroDocumento: 'EX-40' }],
  ]);
});

test('el cliente HTTP distingue permisos de expiración y evita reintentos recursivos de /me', async t => {
  const { tokens } = mockHttp(t, path => Response.json({ message: 'Mensaje de backend' }, {
    status: path.endsWith('/caducada') || path.endsWith('/login') ? 401 : 403,
  }));
  const events = [];
  window.addEventListener(AUTH_EXPIRED_EVENT, () => events.push('401'));
  window.addEventListener(AUTH_PERMISSIONS_EVENT, () => events.push('403'));
  await assert.rejects(httpClient('/api/auth/login', { authenticated: false }), { status: 401 });
  await assert.rejects(httpClient('/api/auth/me'), { status: 403 });
  await assert.rejects(httpClient('/api/restringida'), { name: HttpError.name, status: 403, message: 'Mensaje de backend' });
  assert.equal(tokens.get('tokenAcceso'), 'prueba');
  await assert.rejects(httpClient('/api/caducada'), { status: 401 });
  assert.equal(tokens.size, 0);
  assert.deepEqual(events, ['403', '401']);
});
