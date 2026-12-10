import test from 'node:test';
import assert from 'node:assert/strict';
import {
  acotarFecha, esFechaIso, fechaConTecla, fechaDesdeTexto, fechaEnRango, fechaVisible,
  finDeMes, hoyLima, inicioDeMes, semanasDelMes, sumarDias, sumarMeses,
} from '../src/utils/fechas.ts';

test('el campo muestra dd/mm/yyyy y normaliza texto, pegado ISO y entrada numérica a yyyy-MM-dd', () => {
  assert.equal(fechaVisible('2024-02-09'), '09/02/2024');
  for (const text of ['09/02/2024', '9/2/2024', '09022024', ' 2024-02-09 ']) {
    assert.equal(fechaDesdeTexto(text), '2024-02-09');
  }
});

test('el campo detecta fechas civiles incompletas, imposibles y años fuera del rango ISO de cuatro dígitos', () => {
  for (const text of ['29/02/2023', '31/04/2024', '01/13/2024', '09/02/', '0000-01-01', '10000-01-01']) {
    assert.equal(fechaDesdeTexto(text), null);
  }
  assert.equal(esFechaIso('2024-02-29'), true);
  assert.equal(esFechaIso('2024-02-30'), false);
  assert.equal(fechaVisible('2024-02-30'), '');
});

test('los límites son inclusivos y el selector admite fechas históricas sin un mínimo', () => {
  const range = { min: '2024-05-10', max: '2024-05-15' };
  assert.equal(fechaEnRango('1997-01-01', {}), true);
  for (const value of ['2024-05-10', '2024-05-15']) assert.equal(fechaEnRango(value, range), true);
  for (const value of ['2024-05-09', '2024-05-16']) assert.equal(fechaEnRango(value, range), false);
  assert.equal(acotarFecha('2024-04-30', range), '2024-05-10');
  assert.equal(acotarFecha('2024-05-16', range), '2024-05-15');
});

test('la cuadrícula comienza el lunes y tiene las semanas necesarias para el mes', () => {
  const febrero = semanasDelMes('2024-02-10');
  assert.deepEqual(febrero[0], [null, null, null, '2024-02-01', '2024-02-02', '2024-02-03', '2024-02-04']);
  assert.equal(febrero.at(-1)[3], '2024-02-29');
  assert.equal(semanasDelMes('2021-02-01').length, 4);
  assert.equal(semanasDelMes('2026-03-01').length, 6);
  assert.equal(semanasDelMes('0001-01-01')[0][0], '0001-01-01');
});

test('la navegación por teclado cruza meses y acota el día al cambiar de mes o año', () => {
  assert.equal(fechaConTecla('2024-03-01', 'ArrowLeft', false), '2024-02-29');
  assert.equal(fechaConTecla('2024-03-01', 'ArrowDown', false), '2024-03-08');
  assert.equal(fechaConTecla('2024-03-01', 'Home', false), '2024-02-26');
  assert.equal(fechaConTecla('2024-03-01', 'End', false), '2024-03-03');
  assert.equal(fechaConTecla('2024-03-31', 'PageUp', false), '2024-02-29');
  assert.equal(fechaConTecla('2024-02-29', 'PageDown', true), '2025-02-28');
  assert.equal(fechaConTecla('2024-02-29', 'Enter', false), null);
  assert.equal(sumarMeses('9999-12-31', 1), '9999-12-31');
});

test('el día de Lima y los meses de los filtros respetan los cambios de día y de año', () => {
  const today = hoyLima(new Date('2027-01-01T04:59:59Z'));
  assert.equal(today, '2026-12-31');
  assert.equal(sumarDias(today, 1), '2027-01-01');
  const previous = sumarMeses(hoyLima(new Date('2027-01-01T05:00:00Z')), -1);
  assert.equal(inicioDeMes(previous), '2026-12-01');
  assert.equal(finDeMes(previous), '2026-12-31');
});
