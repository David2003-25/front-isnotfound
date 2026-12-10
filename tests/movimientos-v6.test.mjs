import assert from 'node:assert/strict';
import test from 'node:test';
import {
  changeSale, changeWarehouse, collectQuantities, evaluationPayload, movementRows, physicalEligible,
  quantityError, salesFromGuides, transportPayload,
} from '../src/features/movimientos/logisticaFormulario.ts';

test('el transporte serializa solo los campos de la modalidad activa', () => {
  const values = { transportistaRuc: '123', transportistaRazonSocial: 'Transporte', placaVehiculo: 'ABC-123', conductorDni: '12345678', conductorNombre: 'Ana', conductorLicencia: 'LIC' };
  assert.deepEqual(transportPayload('PUBLICO', values), {
    modalidadTransporte: 'PUBLICO', transportistaRuc: '123', transportistaRazonSocial: 'Transporte',
  });
  assert.deepEqual(transportPayload('PRIVADO', values), {
    modalidadTransporte: 'PRIVADO', placaVehiculo: 'ABC-123', conductorDni: '12345678', conductorNombre: 'Ana', conductorLicencia: 'LIC',
  });
});

test('el transporte conserva nulos en los campos activos sin valor y omite la modalidad inactiva', () => {
  assert.deepEqual(transportPayload('PUBLICO', { transportistaRuc: '', placaVehiculo: 'ABC-123' }), {
    modalidadTransporte: 'PUBLICO', transportistaRuc: null, transportistaRazonSocial: null,
  });
});

test('un cambio de venta restablece las cantidades y permite la dirección y el ubigeo de la nueva venta', () => {
  const previous = { ...changeSale('venta-1'), quantities: { line: '2' }, address: 'Editada', ubigeo: '150101' };
  assert.deepEqual(changeSale('venta-2'), { saleId: 'venta-2', quantities: {} });
  assert.deepEqual(previous.quantities, { line: '2' });
});

test('un cambio de origen retira las líneas y solo conserva un destino distinto', () => {
  assert.deepEqual(changeWarehouse('a', 'b'), { origin: 'a', destination: 'b', quantities: {} });
  assert.deepEqual(changeWarehouse('b', 'b'), { origin: 'b', destination: '', quantities: {} });
});

test('físico apto usa stock físico menos stock en revisión y conserva milésimas', () => {
  const stock = { stockFisico: 0.3, stockRevision: 0.1, stockDisponible: 0 };
  assert.equal(physicalEligible(stock), 0.2);
  assert.equal(physicalEligible({ stockFisico: 1, stockRevision: 2 }), 0);
  assert.equal(quantityError('0.200', physicalEligible(stock)), '');
  assert.match(quantityError('0.201', physicalEligible(stock)), /Máximo/);
});

test('GRE y devolución serializan solo cantidades positivas válidas de detalles que aún tienen saldo', () => {
  const details = [
    { detalleVentaId: 'a', nombreProducto: 'Caño PVC', pendiente: 3.125, devolvible: 0 },
    { detalleVentaId: 'b', nombreProducto: 'Conector', pendiente: 2, devolvible: 1 },
    { detalleVentaId: 'c', nombreProducto: 'Cinta', pendiente: 0, devolvible: 0.75 },
  ];
  const pending = movementRows(details, 'pendiente');
  assert.deepEqual(collectQuantities(pending, { a: '0.125', b: '0', c: '1' }, 'detalleVentaId'), [{ detalleVentaId: 'a', cantidad: '0.125' }]);
  for (const invalid of ['0.1251', '-1', '3.126', '1e0']) {
    assert.throws(() => collectQuantities(pending, { a: invalid, b: '1' }, 'detalleVentaId'), /Caño PVC/);
  }
  assert.deepEqual(collectQuantities(movementRows(details, 'devolvible'), { b: '', c: '0.750' }, 'detalleVentaId'), [{ detalleVentaId: 'c', cantidad: '0.750' }]);
});

test('traslado exige cantidad positiva para cada producto agregado y conserva el identificador de producto', () => {
  const rows = [{ id: 'producto', name: 'Cinta', limit: 0.075 }];
  assert.deepEqual(collectQuantities(rows, { producto: '0.075' }, 'productoId', false), [{ productoId: 'producto', cantidad: '0.075' }]);
  assert.throws(() => collectQuantities(rows, {}, 'productoId', false), /Cinta/);
  assert.throws(() => collectQuantities(rows, { producto: '0' }, 'productoId', false), /Cinta/);
});

test('devoluciones identifica la venta por GRE, deduplica y descarta guías de traslado', () => {
  assert.deepEqual(salesFromGuides([
    { id: 'gre-1', ventaId: 'venta-1', numeroCompleto: 'T-1', destinatarioRazonSocial: 'Cliente' },
    { id: 'gre-2', ventaId: 'venta-1', numeroCompleto: 'T-2', destinatarioRazonSocial: 'Cliente' },
    { id: 'gre-3', ventaId: null, numeroCompleto: 'T-3', destinatarioRazonSocial: 'Traslado' },
  ]), [{ id: 'venta-1', label: 'T-2 — Cliente' }]);
});

test('evaluación admite una parte de la devolución y excluye filas ya evaluadas o con ambas cantidades vacías', () => {
  const rows = [
    { id: 'a', nombreProducto: 'Caño PVC', cantidadRecibida: 0.3 },
    { id: 'b', nombreProducto: 'Conector', cantidadRecibida: 0.5 },
    { id: 'c', nombreProducto: 'Cinta', cantidadRecibida: 1, fechaEvaluacion: '2026-12-09' },
  ];
  const values = { a: { apta: '0.10', baja: '0.200', obs: 'Revisado' }, b: { apta: '', baja: '', obs: 'Pendiente' }, c: { apta: '1', baja: '0', obs: '' } };
  assert.deepEqual(evaluationPayload(rows, values), { detalles: [{ detalleDevolucionId: 'a', cantidadApta: '0.10', cantidadBaja: '0.200', observacion: 'Revisado' }] });
  for (const newA of [{ apta: '0.1', baja: '0.1' }, { apta: '0.3', baja: '' }, { apta: '0.1000', baja: '0.2' }]) {
    assert.throws(() => evaluationPayload(rows, { ...values, a: { ...newA, obs: '' } }), /Caño PVC/);
  }
  assert.throws(() => evaluationPayload(rows, { b: values.b, c: values.c }), /al menos un detalle/);
});
