import assert from 'node:assert/strict';
import test from 'node:test';
import { cantidadDocumento, fechaDocumento, fechaHoraDocumento, importeDocumento, nombreMoneda, precioDocumento } from '../src/components/comercial/formatoDocumento.ts';
import { accionesFila } from '../src/components/data/accionesFila.ts';
import { etiquetaMotivoGre, presentacionEstado } from '../src/components/data/estados.ts';
import { transportPayload, validarTransporte } from '../src/features/movimientos/logisticaFormulario.ts';
import { accionDisponible, importeEmitido, importeListado, puedeGestionarProforma, registroDocumento } from '../src/features/ventas/registroComercial.ts';
import { esRucValido, esUbigeoValido, pegarDigitos, soloDigitos } from '../src/utils/identificadores.ts';

test('fechas civiles y LocalDateTime conservan el día y los instantes se muestran en Lima', () => {
  assert.equal(fechaDocumento('2026-12-10'), '10/12/2026');
  assert.equal(fechaHoraDocumento('2026-12-10T00:01:00.123456'), '10/12/2026 · 00:01');
  assert.equal(fechaHoraDocumento('2026-12-10T00:01:38.55Z'), '09/12/2026 · 19:01');
  assert.equal(fechaHoraDocumento('2026-12-10T04:59:59+01:00'), '09/12/2026 · 22:59');
  assert.equal(fechaHoraDocumento('2026-12-10T05:00:00Z'), '10/12/2026 · 00:00');
  assert.equal(fechaDocumento('2026-02-31', '—'), '—');
  assert.equal(fechaDocumento(null, 'Sin vencimiento'), 'Sin vencimiento');
});

test('monedas e importes preservan los conceptos, los miles y la precisión de los centavos', () => {
  assert.equal(importeDocumento(2359878.93, 'PEN'), 'S/ 2,359,878.93');
  assert.equal(importeDocumento(1250, 'USD'), 'US$ 1,250.00');
  assert.equal(importeDocumento(-235987893n, 'PEN'), 'S/ -2,359,878.93');
  assert.equal(importeDocumento(12, 'EUR'), 'EUR 12.00');
  assert.equal(importeDocumento(null, 'PEN'), '—');
  assert.equal(importeDocumento(12, null), '—');
  assert.equal(nombreMoneda('EUR'), 'EUR');
  assert.equal(precioDocumento(2150.1875, 'PEN'), 'S/ 2,150.1875');
  assert.equal(cantidadDocumento(7250.075), '7,250.075');
});

test('estados y motivos se presentan por dominio con un fallback neutral', () => {
  assert.deepEqual(presentacionEstado('venta', 'DESPACHO_PARCIAL'), { label: 'Despacho parcial', tone: 'amber' });
  assert.deepEqual(presentacionEstado('proforma', 'ATENDIDA'), { label: 'Atendida', tone: 'green' });
  assert.deepEqual(presentacionEstado('pedido', 'REGISTRADO'), { label: 'Pendiente', tone: 'amber' });
  assert.deepEqual(presentacionEstado('devolucion', 'EVALUADA'), { label: 'Evaluada', tone: 'green' });
  assert.deepEqual(presentacionEstado('venta', 'ESTADO_FUTURO'), { label: 'Estado futuro', tone: 'gray' });
  assert.equal(etiquetaMotivoGre('TRASLADO_INTERNO'), 'Traslado interno');
});

test('las acciones de cada fila se derivan de las operaciones que realmente están disponibles', () => {
  const edit = () => {};
  const status = () => {};
  const detail = { label: 'Ver detalle', onClick: () => {} };
  assert.deepEqual(accionesFila({ active: true }), []);
  assert.deepEqual(accionesFila({ extra: [detail] }), [detail]);
  assert.deepEqual(accionesFila({ onToggle: status }).map(item => item.label), ['Reactivar']);
  assert.deepEqual(accionesFila({ active: true, extra: [detail], onEdit: edit, onToggle: status }).map(item => item.label),
    ['Ver detalle', 'Editar', 'Desactivar']);
});

test('los identificadores aceptan edición parcial y pegado normalizado sin perder ceros', () => {
  assert.equal(soloDigitos('0a12-٣４567890123456', 11), '01256789012');
  assert.equal(soloDigitos('', 11), '');
  assert.deepEqual(pegarDigitos('', 'RUC 00-12345678999', 0, 0, 11), { valor: '00123456789', caret: 11 });
  assert.deepEqual(pegarDigitos('001234', 'A98765', 2, 4, 6), { valor: '009834', caret: 4 });
  assert.equal(esUbigeoValido('005006'), true);
  assert.equal(esUbigeoValido('05006'), false);
  assert.equal(esRucValido('00123456789'), true);
  assert.equal(esRucValido('0123456789x'), false);
});

test('ambos recorridos logísticos validan la modalidad activa y serializan el RUC como texto', () => {
  const transport = { transportistaRuc: '00123456789', transportistaRazonSocial: 'Transportes', conductorDni: 'incorrecto' };
  assert.doesNotThrow(() => validarTransporte('PUBLICO', transport));
  assert.equal(transportPayload('PUBLICO', transport).transportistaRuc, '00123456789');
  assert.throws(() => validarTransporte('PUBLICO', { ...transport, transportistaRuc: '00012' }), /11 dígitos/);
  assert.throws(() => validarTransporte('PRIVADO', transport), /8 y 15 dígitos/);
  assert.doesNotThrow(() => validarTransporte('PRIVADO', {
    conductorDni: '00001234', placaVehiculo: 'AB-123', conductorNombre: 'Prueba', conductorLicencia: 'L0001',
  }));
});

const lineas = [
  { id: 'uno', productoNombre: 'Aspersor', cantidad: 2, total: 672.60, cantidadPendiente: 1 },
  { id: 'dos', productoNombre: 'Válvula', cantidad: 1, total: 250, cantidadPendiente: 0 },
];
const base = { id: 'documento', numeroCompleto: 'V001-000001', clienteRazonSocial: 'Cliente', moneda: 'PEN',
  subtotal: 820, descuento: 0, igv: 102.60, detalles: lineas };
const venta = { ...base, fechaVenta: '2026-12-10T00:00:00', estado: 'DESPACHO_PARCIAL', formaPago: 'CONTADO',
  importeTotalOriginal: 922.60, importeVigente: 2_359_878.93, factura: { id: 'factura', numeroCompleto: 'F001-000001' } };
const proforma = { ...base, fechaProforma: '2026-12-10', estado: 'VIGENTE', fechaVencimiento: null, importeTotal: 922.60 };

test('el resumen usa datos reales del registro y la lectura de detalle se requiere para una respuesta incompleta', () => {
  assert.deepEqual(registroDocumento({ id: venta.id }, 'venta'), { id: venta.id, documento: null });
  assert.deepEqual(registroDocumento(undefined, 'proforma'), { id: null, documento: null });
  assert.equal(registroDocumento({ ...venta, detalles: [{ id: 'uno' }] }, 'venta').documento, null);
  assert.deepEqual(registroDocumento(venta, 'venta').documento.detalles, lineas);
  assert.equal(registroDocumento(proforma, 'proforma').documento.fechaVencimiento, null);
  assert.equal(registroDocumento({ ...proforma, estado: 'ESTADO_FUTURO' }, 'proforma').documento.estado, 'ESTADO_FUTURO');
});

test('la confirmación y el listado de venta usan conceptos distintos sin sustituir importes', () => {
  assert.equal(importeEmitido(venta), 922.60);
  assert.equal(importeListado(venta), 2_359_878.93);
  assert.equal(importeEmitido(proforma), importeListado(proforma));
  assert.equal(accionDisponible(venta, 'gre', true, true), true);
  assert.equal(accionDisponible(venta, 'gre', true, false), false);
  assert.equal(accionDisponible({ ...venta, detalles: [] }, 'gre', true, true), false);
  assert.equal(accionDisponible(venta, 'nc', true, true), true);
  assert.equal(accionDisponible({ ...venta, factura: null }, 'nd', true, true), false);
  assert.equal(puedeGestionarProforma(proforma, false), false);
  assert.equal(puedeGestionarProforma({ ...proforma, estado: 'ATENDIDA' }, true), false);
});
