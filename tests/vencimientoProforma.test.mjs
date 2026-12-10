import test from 'node:test';
import assert from 'node:assert/strict';
import { hoyLima, milisegundosHastaMedianocheLima, vencimientoValido } from '../src/features/ventas/vencimientoProforma.ts';

const now = new Date('2026-12-10T02:00:00Z');

test('la fecha de Lima cambia a medianoche en Perú', () => {
  assert.equal(hoyLima(now), '2026-12-09');
  assert.equal(hoyLima(new Date('2026-12-10T04:59:59.999Z')), '2026-12-09');
  assert.equal(hoyLima(new Date('2026-12-10T05:00:00Z')), '2026-12-10');
  assert.equal(milisegundosHastaMedianocheLima(new Date('2026-12-10T04:59:59.999Z')), 1);
  assert.equal(milisegundosHastaMedianocheLima(new Date('2026-12-10T05:00:00Z')), 86_400_000);
  assert.equal(vencimientoValido('2026-12-09', new Date('2026-12-10T05:00:00Z')), false);
});

test('el vencimiento puede quedar vacío, ser hoy o estar en el futuro', () => {
  for (const date of ['', '2026-12-09', '2026-12-10', '2028-02-29']) {
    assert.equal(vencimientoValido(date, now), true);
  }
});

test('el vencimiento rechaza fechas pasadas, inexistentes o con formato incorrecto', () => {
  for (const date of ['2026-12-08', '2026-02-30', '2027-02-29', '2027-02-30', '2027-13-01', '10/12/2026']) {
    assert.equal(vencimientoValido(date, now), false);
  }
});
