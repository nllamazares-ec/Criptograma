const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/juego.js');
require('../js/api.js');
const ejemplo = require('./ejemplo.js');
const A = globalThis.Criptograma.api;
const traer = (cuerpo) => A.traerPuzzle('2026-12-27', { fetch: async () => ({ json: async () => cuerpo }) });

test('usa la fecha de Argentina, no la del equipo', () => {
  assert.equal(A.hoyEnArgentina(new Date('2026-12-28T01:00:00Z')), '2026-12-27');
  assert.equal(A.hoyEnArgentina(new Date('2026-12-28T03:00:00Z')), '2026-12-28');
});

test('lista los publicados, del más nuevo al más viejo', () => {
  const fechas = A.fechasDisponibles('2026-12-30');
  assert.equal(fechas.length, 199);
  assert.equal(fechas[0], '2026-12-27');
  assert.equal(fechas[1], '2026-12-26');
  assert.equal(fechas.at(-1), '2024-04-21');
  assert.equal(A.fechasDisponibles('2026-12-26')[0], '2026-12-26');
});

test('antes del 13/12/2025 solo hay domingos, salvo tres sábados', () => {
  const fechas = A.fechasDisponibles('2026-12-30');
  assert.ok(fechas.includes('2025-12-13'));
  assert.ok(!fechas.includes('2025-12-06'));
  for (const f of ['2025-10-18', '2025-05-24', '2024-08-03']) assert.ok(fechas.includes(f), f);
});

test('trae el puzzle', async () => {
  assert.equal((await traer({ parsedData: ejemplo })).titulo, 'Añ');
});

test('distingue no disponible de una falla', async () => {
  await assert.rejects(traer({ error: 'NOT-AVAILABLE' }), { codigo: 'NO-DISPONIBLE' });
  await assert.rejects(traer({ error: 'NO-USER' }), { codigo: 'FALLO' });
  await assert.rejects(traer({ inesperado: true }), { codigo: 'FALLO' });
  await assert.rejects(traer(null), { codigo: 'FALLO' });
  await assert.rejects(A.traerPuzzle('2026-12-27', { fetch: async () => { throw new TypeError('sin red'); } }), { codigo: 'FALLO' });
});
