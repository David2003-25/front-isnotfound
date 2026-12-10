import test from 'node:test';
import assert from 'node:assert/strict';
import { esTipoDocumentoProveedor, tiposDocumentoProveedor, validarDocumentoProveedor } from '../src/features/compras/documentoProveedor.ts';

test('el alta de proveedores ofrece RUC por defecto y admite identificadores extranjeros', () => {
  assert.equal(tiposDocumentoProveedor[0].value, 'RUC');
  assert.deepEqual(tiposDocumentoProveedor.map(tipo => tipo.value), ['RUC', 'TAX_ID', 'OTRO']);
  for (const { value } of tiposDocumentoProveedor) assert.equal(esTipoDocumentoProveedor(value), true);
});

test('el número de proveedor respeta su tipo registrado y conserva los ceros del RUC', () => {
  assert.equal(validarDocumentoProveedor(' ruc ', ' 02012345678 '), '02012345678');
  assert.equal(validarDocumentoProveedor('TAX_ID', ' US-A123 '), 'US-A123');
  assert.equal(validarDocumentoProveedor('REG_LEGACY', 'ID Á-13'), 'ID Á-13');
  assert.throws(() => validarDocumentoProveedor('RUC', '12345'), /11 dígitos/);
  assert.throws(() => validarDocumentoProveedor('OTRO', 'A'.repeat(21)), /20 caracteres/);
  assert.throws(() => validarDocumentoProveedor(null, 'PA-210AB'), /tipo de documento/);
});

test('el alta rechaza tipos de documento vacíos, desconocidos o con otra capitalización', () => {
  for (const value of ['', 'PASAPORTE', 'tax_id', 'RUC EXTRA']) assert.equal(esTipoDocumentoProveedor(value), false);
});
