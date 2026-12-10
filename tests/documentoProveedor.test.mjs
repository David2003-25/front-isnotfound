import test from 'node:test';
import assert from 'node:assert/strict';
import { esTipoDocumentoProveedor, tiposDocumentoProveedor } from '../src/features/compras/documentoProveedor.ts';

test('el alta de proveedores ofrece RUC por defecto y admite identificadores extranjeros', () => {
  assert.equal(tiposDocumentoProveedor[0].value, 'RUC');
  assert.deepEqual(tiposDocumentoProveedor.map(tipo => tipo.value), ['RUC', 'TAX_ID', 'OTRO']);
  for (const { value } of tiposDocumentoProveedor) assert.equal(esTipoDocumentoProveedor(value), true);
});

test('el alta rechaza tipos de documento vacíos, desconocidos o con otra capitalización', () => {
  for (const value of ['', 'PASAPORTE', 'tax_id', 'RUC EXTRA']) assert.equal(esTipoDocumentoProveedor(value), false);
});
