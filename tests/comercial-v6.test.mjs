import assert from 'node:assert/strict';
import test from 'node:test';
import { codigoAfectacionIgv, etiquetaAfeccionHistorica } from '../src/components/comercial/afectacionIgv.ts';
import { calculateNetLine, calculateNetTotals, calculateTaxTotals, money } from '../src/components/comercial/calculoImportes.ts';
import { distributionAmounts, validDistribution } from '../src/components/comercial/distribucionAlmacen.ts';
import { fechaDocumento, importeDocumento, precioDocumento } from '../src/components/comercial/formatoDocumento.ts';
import { initialProductValues, productPayload } from '../src/features/catalogo/productoFormulario.ts';
import { esCatalogoVenta, productoSinStock, resolveCatalogoVenta } from '../src/features/ventas/catalogoVenta.ts';
import { notaCreditoPayload, notaDebitoPayload, resumirAjustesNota } from '../src/features/ventas/notaFormulario.ts';
import { accionDisponible, proformaRegistradaValida, ventaRegistradaValida } from '../src/features/ventas/registroComercial.ts';
import { esPdfDocumento } from '../src/services/pdfDocumento.ts';
import { compraPayload, pedidoPayload, proformaPayload, ventaPayload } from '../src/services/solicitudesComerciales.ts';

const line = (cantidad = '1', precioUnitario = '100', descuento = '0') => ({ cantidad, precioUnitario, descuento });
const taxLine = (tipoAfectacionIgv, importes = line()) => ({ ...importes, tipoAfectacionIgv });
const json = value => JSON.parse(JSON.stringify(value));

test('compra acepta una distribución exacta y vuelve a validar cuando cambia la cantidad de la línea', () => {
  const warehouses = [{ id: 'principal' }, { id: 'secundario' }];
  const rows = [{ almacenId: 'principal', cantidad: '60' }, { almacenId: 'secundario', cantidad: '40' }];
  assert.equal(validDistribution('100', rows, warehouses), true);
  assert.equal(validDistribution('101', rows, warehouses), false);
  assert.equal(validDistribution('99', rows, warehouses), false);
  assert.deepEqual(distributionAmounts('99', rows), { received: 99000n, assigned: 100000n, difference: -1000n });
});

test('compra rechaza almacenes duplicados o no disponibles y cantidades inválidas', () => {
  const warehouses = [{ id: 'principal' }, { id: 'secundario' }];
  const row = { almacenId: 'principal', cantidad: '50' };
  assert.equal(validDistribution('100', [row, row], warehouses), false);
  assert.equal(validDistribution('100', [row, { almacenId: 'fuera-de-sucursal', cantidad: '50' }], warehouses), false);
  for (const cantidad of ['0', '-50', '50.0001', '']) {
    assert.equal(validDistribution('50', [row, { almacenId: 'secundario', cantidad }], warehouses), false);
  }
});

test('formato de documentos usa fechas de calendario, monedas y cuatro decimales de precio cuando se necesitan', () => {
  assert.equal(fechaDocumento('2026-12-09T00:10:00'), '09/12/2026');
  assert.equal(fechaDocumento('2027-02-03'), '03/02/2027');
  assert.equal(precioDocumento(5.1234, 'PEN'), 'S/ 5.1234');
  assert.equal(precioDocumento(5.125, 'USD'), 'US$ 5.125');
  assert.equal(precioDocumento(5, 'PEN'), 'S/ 5.00');
  assert.equal(importeDocumento(31800n, 'USD'), 'US$ 318.00');
});

test('la confirmación de registro requiere numeración y valores devueltos y admite venta sin factura', () => {
  const base = { id: 'doc-1', numeroCompleto: 'D001-1', clienteRazonSocial: 'Cliente', moneda: 'PEN', detalles: [{ cantidadPendiente: 1 }] };
  const sale = { ...base, estado: 'PENDIENTE_DESPACHO', fechaVenta: '2026-12-09', formaPago: 'CONTADO', importeTotalOriginal: 318, factura: null };
  const quote = { ...base, estado: 'VIGENTE', fechaProforma: '2026-12-09', fechaVencimiento: null, importeTotal: 318 };
  assert.equal(ventaRegistradaValida(sale), true);
  assert.equal(ventaRegistradaValida({ ...sale, factura: { id: 'factura-1' } }), false);
  assert.equal(proformaRegistradaValida(quote), true);
  assert.equal(proformaRegistradaValida({ ...quote, numeroCompleto: '' }), false);
});

test('los accesos conservan el permiso, el saldo pendiente de despacho y la referencia de factura', () => {
  const sale = { detalles: [{ cantidadPendiente: 1 }], factura: { id: 'factura-1' } };
  assert.equal(accionDisponible(sale, 'gre', true, true), true);
  assert.equal(accionDisponible(sale, 'gre', true, false), false);
  assert.equal(accionDisponible({ ...sale, detalles: [{ cantidadPendiente: 0 }] }, 'gre', true, true), false);
  assert.equal(accionDisponible(sale, 'nc', true, true), true);
  assert.equal(accionDisponible(sale, 'nd', false, true), false);
  assert.equal(accionDisponible({ ...sale, factura: null }, 'nd', true, true), false);
});

test('la descarga PDF comprueba el tipo y la firma de la respuesta', async () => {
  assert.equal(await esPdfDocumento(new Blob(['%PDF-1.4\n'], { type: 'application/pdf' })), true);
  assert.equal(await esPdfDocumento(new Blob(['<html>'], { type: 'application/pdf' })), false);
  assert.equal(await esPdfDocumento(new Blob(['%PDF-1.4\n'], { type: 'text/html' })), false);
  assert.equal(await esPdfDocumento(undefined), false);
});

test('pedido/compra: bruto y descuento de la línea, sin IGV', () => {
  const totals = calculateNetTotals([line('10', '50', '25')]);
  assert.deepEqual(totals, { subtotal: 50000n, descuentos: 2500n, total: 47500n });
  assert.equal(money(totals.total), '475.00');
});

for (const [tipo, igv, total] of [['GRAVADO', 1620n, 10620n], ['EXONERADO', 0n, 9000n], ['INAFECTO', 0n, 9000n]]) {
  test(`${tipo}: aplica la afectación al neto después del descuento monetario`, () => {
    assert.deepEqual(calculateTaxTotals([taxLine(tipo, line('1', '100', '10'))]), {
      subtotal: 10000n, descuentos: 1000n, igv, total,
    });
  });
}

test('documento mixto: acumula las tres afectaciones y mantiene códigos históricos distintos', () => {
  const tipos = ['GRAVADO', 'EXONERADO', 'INAFECTO'];
  assert.deepEqual(calculateTaxTotals(tipos.map(tipo => taxLine(tipo))), {
    subtotal: 30000n, descuentos: 0n, igv: 1800n, total: 31800n,
  });
  assert.deepEqual(tipos.map(codigoAfectacionIgv), ['10', '20', '30']);
  assert.equal(etiquetaAfeccionHistorica('20'), 'Exonerado (0% IGV)');
  assert.equal(etiquetaAfeccionHistorica('30'), 'Inafecto (0% IGV)');
  assert.match(etiquetaAfeccionHistorica(null), /inválido/);
});

test('redondea IGV por línea antes de sumar el documento', () => {
  const item = taxLine('GRAVADO', line('1', '0.03'));
  assert.deepEqual(calculateTaxTotals([item, item]), {
    subtotal: 6n, descuentos: 0n, igv: 2n, total: 8n,
  });
});

test('redondea bruto HALF_UP antes de validar el descuento', () => {
  assert.deepEqual(calculateNetLine(line('0.125', '0.0400')), { subtotal: 1n, descuentos: 0n, total: 1n });
  assert.deepEqual(calculateNetLine(line('0.125', '0.0400', '0.01')), { subtotal: 1n, descuentos: 1n, total: 0n });
  assert.equal(calculateNetLine(line('0.124', '0.0400', '0.01')), null);
});

test('precio cero, descuento igual al bruto y descuento nulo del DTO', () => {
  assert.deepEqual(calculateNetTotals([line('1', '0')]), { subtotal: 0n, descuentos: 0n, total: 0n });
  assert.deepEqual(calculateTaxTotals([taxLine('GRAVADO', line('1', '10', '10'))]), {
    subtotal: 1000n, descuentos: 1000n, igv: 0n, total: 0n,
  });
  assert.deepEqual(calculateNetLine(line('1', '10', null)), { subtotal: 1000n, descuentos: 0n, total: 1000n });
});

for (const [name, item] of [
  ['descuento supera el bruto', line('1', '10', '10.01')],
  ['descuento negativo', line('1', '10', '-1')],
  ['descuento de texto vacío', line('1', '10', '')],
  ['cantidad cero', line('0')],
  ['cantidad negativa', line('-1')],
  ['precio negativo', line('1', '-10')],
  ['cantidad con más de tres decimales', line('1.0001')],
  ['precio con más de cuatro decimales', line('1', '1.00001')],
  ['descuento con más de dos decimales', line('1', '1', '0.001')],
  ['valor NaN', line('NaN')],
  ['notación científica en texto', line('1', '1e2')],
  ['cantidad con más de quince enteros', line('1000000000000000')],
  ['precio con más de catorce enteros', line('1', '100000000000000')],
  ['descuento con más de dieciséis enteros', line('1000', '99999999999999', '10000000000000000')],
]) {
  test(`rechaza ${name} sin calcular importes parciales`, () => {
    assert.equal(calculateNetTotals([line(), item]), null);
    assert.equal(calculateTaxTotals([taxLine('GRAVADO', item)]), null);
  });
}

test('conserva la precisión BigInt en los límites de cantidad, precio y descuento', () => {
  assert.equal(calculateNetLine(line('999999999999999.999', '1')).subtotal, 100000000000000000n);
  assert.equal(calculateNetLine(line('1', '99999999999999.9999')).subtotal, 10000000000000000n);
  assert.deepEqual(calculateNetLine(line('100', '99999999999999.9999', '9999999999999999.99')), {
    subtotal: 999999999999999999n, descuentos: 999999999999999999n, total: 0n,
  });
});

test('rechaza afectación comercial ausente, vacía, desconocida o con formato histórico', () => {
  for (const value of [undefined, null, '', 'NO_GRAVADO', '20', 'gravado', 'constructor']) {
    assert.equal(calculateTaxTotals([taxLine(value)]), null);
  }
  assert.equal(calculateTaxTotals([line()]), null);
});

const newProduct = {
  ...initialProductValues(null), codigoProducto: 'P001', nombre: 'Producto de prueba',
  categoriaId: '2', unidadMedidaId: '3', precioUnitarioVenta: '10.1234',
};

test('alta de producto exige un enum exacto y comienza sin valor tributario', () => {
  assert.equal(newProduct.tipoAfectacionIgv, '');
  for (const tipoAfectacionIgv of ['', '10', '20', '30', 'invalido']) {
    assert.throws(() => productPayload({ ...newProduct, tipoAfectacionIgv }, null), /afectación tributaria/);
  }
  for (const tipoAfectacionIgv of ['GRAVADO', 'EXONERADO', 'INAFECTO']) {
    assert.deepEqual(json(productPayload({ ...newProduct, tipoAfectacionIgv, tipoAfeccion: '10' }, null)), {
      codigoProducto: 'P001', nombre: 'Producto de prueba', categoriaId: 2, unidadMedidaId: 3,
      pesoUnitario: null, precioUnitarioVenta: '10.1234', tipoAfectacionIgv, stockMinimo: '0',
    });
  }
});

test('edición de producto conserva la afectación real y omite campos sin cambios', () => {
  const row = { id: 'prod-1', codigoProducto: 'P001', nombre: 'Original', categoriaId: 2, unidadMedidaId: 3, tipoAfectacionIgv: 'INAFECTO', stockMinimo: 2 };
  const draft = initialProductValues(row);
  assert.equal(draft.tipoAfectacionIgv, 'INAFECTO');
  assert.deepEqual(json(productPayload({ ...draft, nombre: 'Cambió' }, row)), { id: 'prod-1', nombre: 'Cambió' });
  assert.equal(initialProductValues({ ...row, tipoAfectacionIgv: '30' }).tipoAfectacionIgv, '');
});

test('cambiar el código de un producto con stock conserva el UUID y omite precio y stock', () => {
  const row = { id: 'prod-1', codigoProducto: 'P001', nombre: 'Original', categoriaId: 2, unidadMedidaId: 3,
    tipoAfectacionIgv: 'INAFECTO', stockMinimo: 2, stockFisico: 15, precioUnitarioVenta: 90 };
  const draft = initialProductValues(row);
  assert.deepEqual(productPayload({ ...draft, codigoProducto: ' sku-015 ' }, row), { id: row.id, codigoProducto: 'SKU-015' });
  assert.throws(() => productPayload({ ...draft, codigoProducto: 'AB-123456' }, row), /8 caracteres/);
});

const camposObsoletos = { tasaImpuesto: '0.18', igv: 18, otrosCargos: '3', subtotal: 500 };
const distribuciones = [
  { almacenId: 'alm-1', cantidad: '6' },
  { almacenId: 'alm-2', cantidad: '4' },
];
const itemPedido = { productoProveedorId: 'asoc-1', ...line('10', '50', '25') };
const compras = {
  proveedorId: 'prov-1', moneda: 'PEN', ...camposObsoletos,
  items: [{
    ...itemPedido, distribuciones: distribuciones.map(d => ({ ...d, codigo: 'UI' })),
    productoId: 'prod-1', nombre: 'UI', codigo: 'UI', unidad: 'UI', total: 475,
  }],
};

test('pedido serializa solo proveedor, moneda, fecha e importes por asociación', () => {
  assert.deepEqual(json(pedidoPayload({ ...compras, fechaEstimada: '2027-01-02', pedidoId: 'sobrante' })), {
    proveedorId: 'prov-1', moneda: 'PEN', fechaEstimada: '2027-01-02', items: [itemPedido],
  });
  assert.equal(json(pedidoPayload({ ...compras, fechaEstimada: null })).fechaEstimada, null);
});

for (const pedidoId of [null, 'pedido-1']) {
  test(`compra ${pedidoId ? 'asociada' : 'directa'} conserva dos almacenes y su descuento por línea`, () => {
    assert.deepEqual(json(compraPayload({ ...compras, pedidoId, fechaEstimada: 'sobrante' })), {
      pedidoId, proveedorId: 'prov-1', moneda: 'PEN', items: [{ ...itemPedido, distribuciones }],
    });
  });
}

const itemVenta = { productoId: 'prod-1', ...line('1', '100', '10') };
const comercial = {
  clienteId: 'client-1', moneda: 'USD', ...camposObsoletos,
  items: [{ ...itemVenta, ...camposObsoletos, tipoAfeccion: '10', tipoAfectacionIgv: 'GRAVADO', nombre: 'UI', unidad: 'UI', stockDisponible: 15 }],
};

test('proforma serializa vencimiento y observaciones, con ítems libres de campos de catálogo', () => {
  assert.deepEqual(json(proformaPayload({
    ...comercial, fechaVencimiento: '2027-01-02', observaciones: 'Prueba',
    formaPago: 'CONTADO', proformaId: 'sobrante',
  })), {
    clienteId: 'client-1', moneda: 'USD', fechaVencimiento: '2027-01-02', observaciones: 'Prueba', items: [itemVenta],
  });
});

for (const proformaId of [null, 'proforma-1']) {
  test(`venta ${proformaId ? 'convertida' : 'directa'} usa su cabecera y sus ítems permitidos`, () => {
    assert.deepEqual(json(ventaPayload({
      ...comercial, proformaId, formaPago: 'CONTADO', fechaVencimiento: 'sobrante', observaciones: 'sobrante',
    })), {
      clienteId: 'client-1', moneda: 'USD', formaPago: 'CONTADO', proformaId, items: [itemVenta],
    });
  });
}

const editable = { ...itemVenta, id: 'detalle-1', nombre: 'Producto de prueba', unidad: 'unidad' };
const gravado = { id: editable.productoId, nombre: editable.nombre, tipoAfectacionIgv: 'GRAVADO' };
const historico = [{ productoId: editable.productoId, tipoAfeccion: '10' }];

test('conversión permite mantener una línea con la misma afectación que la proforma', () => {
  const resolved = resolveCatalogoVenta([editable], [gravado], historico);
  assert.equal(resolved.lines[0].tipoAfectacionIgv, 'GRAVADO');
  assert.equal(calculateTaxTotals(resolved.lines).total, 10620n);
});

test('conversión bloquea un cambio incluso entre tipos de IGV cero y nombra el producto', () => {
  const result = resolveCatalogoVenta(
    [editable], [{ ...gravado, tipoAfectacionIgv: 'INAFECTO' }],
    [{ productoId: editable.productoId, tipoAfeccion: '20' }],
  );
  assert.equal(result.lines, undefined);
  assert.match(result.error, /Producto de prueba.*difiere/);
  assert.match(resolveCatalogoVenta([editable], [gravado], [{ ...historico[0], tipoAfeccion: null }]).error, /difiere/);
});

test('conversión deja quitar el producto conflictivo y usa catálogo vigente en una línea nueva', () => {
  const nuevo = { id: 'prod-2', nombre: 'Nuevo producto', tipoAfectacionIgv: 'INAFECTO' };
  const result = resolveCatalogoVenta(
    [{ ...editable, productoId: nuevo.id, nombre: nuevo.nombre }],
    [{ ...gravado, tipoAfectacionIgv: 'EXONERADO' }, nuevo], historico,
  );
  assert.equal(result.error, undefined);
  assert.equal(result.lines[0].tipoAfectacionIgv, 'INAFECTO');
});

test('conversión bloquea por catálogo ausente, producto faltante o afectación actual inválida', () => {
  assert.equal(esCatalogoVenta(null), false);
  assert.equal(esCatalogoVenta([null]), false);
  assert.equal(esCatalogoVenta([gravado]), true);
  assert.match(resolveCatalogoVenta([editable], null, historico).error, /catálogo.*no está disponible/);
  assert.match(resolveCatalogoVenta([editable], [], historico).error, /Producto de prueba.*catálogo activo/);
  for (const tipoAfectacionIgv of [undefined, '', '10', 'NO_GRAVADO']) {
    assert.match(resolveCatalogoVenta([editable], [{ ...gravado, tipoAfectacionIgv }], historico).error, /Producto de prueba.*inválida/);
  }
});

test('conversión valida cada snapshot histórico cuando una proforma repite un producto', () => {
  const detalles = [{ ...historico[0], tipoAfeccion: '20' }, historico[0]];
  assert.match(resolveCatalogoVenta([editable], [gravado], detalles).error, /Producto de prueba.*difiere/);
});

test('venta compara stock con la cantidad acumulada por producto', () => {
  const product = { ...gravado, stockDisponible: 1.001 };
  assert.equal(productoSinStock([{ product, cantidad: '0.5' }, { product, cantidad: '0.501' }]), undefined);
  assert.equal(productoSinStock([{ product, cantidad: '0.5' }, { product, cantidad: '0.502' }]), product.nombre);
});

const nota = {
  facturaId: 'factura-1', observaciones: 'Prueba',
  detalles: [{ id: 'detalle-factura-1', detalleVentaId: 'detalle-venta-1', nombreProducto: 'Producto de prueba' }],
  valores: { 'detalle-factura-1': '20' }, ...camposObsoletos,
};

test('débito emite solo corrección de precio y referencia el detalle de factura', () => {
  assert.deepEqual(json(notaDebitoPayload({ ...nota, motivo: 'CARGOS_ADICIONALES', devolucionId: 'sobrante' })), {
    facturaId: 'factura-1', observaciones: 'Prueba', motivo: 'CORRECCION_PRECIO',
    detalles: [{ detalleFacturaId: 'detalle-factura-1', montoAjuste: '20' }],
  });
  assert.throws(() => notaCreditoPayload(nota, 'CARGOS_ADICIONALES', ''), /Motivo no válido/);
});

test('crédito por cantidad conserva la devolución solo si corresponde y omite el monto de ajuste', () => {
  const base = { facturaId: 'factura-1', observaciones: 'Prueba', detalles: [{ detalleFacturaId: 'detalle-factura-1', cantidad: '20' }] };
  assert.deepEqual(json(notaCreditoPayload(nota, 'CANCELACION_PARCIAL', 'sobrante')), {
    ...base, motivo: 'CANCELACION_PARCIAL',
  });
  assert.deepEqual(json(notaCreditoPayload(nota, 'DEVOLUCION', 'dev-1')), {
    ...base, motivo: 'DEVOLUCION', devolucionId: 'dev-1',
  });
  assert.throws(() => notaCreditoPayload(nota, 'DEVOLUCION', ''), /Selecciona una devolución/);
});

test('crédito monetario usa monto de ajuste y anulación usa detalles vacíos', () => {
  assert.deepEqual(json(notaCreditoPayload(nota, 'DESCUENTO', '')), {
    facturaId: 'factura-1', observaciones: 'Prueba', motivo: 'DESCUENTO',
    detalles: [{ detalleFacturaId: 'detalle-factura-1', montoAjuste: '20' }],
  });
  assert.deepEqual(json(notaCreditoPayload(nota, 'ANULACION_OPERACION', 'sobrante')), {
    facturaId: 'factura-1', observaciones: 'Prueba', motivo: 'ANULACION_OPERACION', detalles: [],
  });
  assert.throws(() => notaDebitoPayload({ ...nota, valores: {} }), /al menos un detalle/);
  assert.throws(() => notaDebitoPayload({ ...nota, valores: { 'detalle-factura-1': '0.001' } }), /monto de ajuste/);
});

test('corrección de precio calcula el IGV histórico y acumula los ajustes al editar', () => {
  const detalles = ['10', '20', '30'].map(tipoAfeccion => ({ id: tipoAfeccion, tipoAfeccion }));
  const valores = { 10: '100.00', 20: '100.00', 30: '100.00' };
  const resumen = resumirAjustesNota(detalles, valores);
  assert.deepEqual([...resumen.lineas.values()], [
    { igv: 1800n, total: 11800n }, { igv: 0n, total: 10000n }, { igv: 0n, total: 10000n },
  ]);
  assert.equal(resumen.total, 31800n);

  const editado = resumirAjustesNota(detalles, { ...valores, 10: '50.00', 30: '' });
  assert.deepEqual(editado.lineas.get('10'), { igv: 900n, total: 5900n });
  assert.deepEqual(editado.lineas.get('30'), { igv: 0n, total: 0n });
  assert.equal(editado.total, 15900n);
  assert.equal(resumirAjustesNota(detalles, {}).total, 0n);
});

test('corrección de precio acepta las denominaciones tributarias del backend', () => {
  for (const [tipoAfeccion, igv] of [[' gravado ', 1800n], ['exonerado', 0n], ['INAFECTO', 0n], ['NO_GRAVADO', 0n]]) {
    const { lineas } = resumirAjustesNota([{ id: 'a', tipoAfeccion }], { a: '100.00' });
    assert.deepEqual(lineas.get('a'), { igv, total: 10000n + igv });
  }
});

test('corrección de precio redondea HALF_UP por línea y conserva la precisión en montos grandes', () => {
  const detalles = ['a', 'b', 'empate', 'grande'].map(id => ({ id, tipoAfeccion: '10' }));
  const { lineas, total } = resumirAjustesNota(detalles, { a: '0.03', b: '0.03', empate: '0.25', grande: '9999999999999999.99' });
  assert.deepEqual([...lineas.values()], [
    { igv: 1n, total: 4n }, { igv: 1n, total: 4n }, { igv: 5n, total: 30n },
    { igv: 180000000000000000n, total: 1179999999999999999n },
  ]);
  assert.equal(total, 1180000000000000037n);
});

test('corrección de precio deja el total pendiente si un ajuste o su afectación es inválido', () => {
  for (const [valor, tipoAfeccion] of [['100.001', '10'], ['-1', '10'], ['100.00', null], ['100.00', '99']]) {
    const { lineas, total } = resumirAjustesNota([{ id: 'a', tipoAfeccion }], { a: valor });
    assert.equal(lineas.get('a'), null);
    assert.equal(total, null);
  }
  assert.equal(resumirAjustesNota([{ id: 'a', tipoAfeccion: null }], {}).total, 0n);
});

test('crédito y débito por corrección de precio envían el ajuste sin IGV', () => {
  const detalle = { ...nota.detalles[0], tipoAfeccion: '10' };
  const draft = { ...nota, detalles: [detalle], valores: { [detalle.id]: '100.00' } };
  assert.equal(resumirAjustesNota(draft.detalles, draft.valores).total, 11800n);
  const detallesEsperados = [{ detalleFacturaId: detalle.id, montoAjuste: '100.00' }];
  assert.deepEqual(notaCreditoPayload(draft, 'CORRECCION_PRECIO', '').detalles, detallesEsperados);
  assert.deepEqual(notaDebitoPayload(draft).detalles, detallesEsperados);
});
