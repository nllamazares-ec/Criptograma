const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/juego.js');
require('../js/almacen.js');
const { juego: J, almacen: G } = globalThis.Criptograma;
const F = '2026-12-27';
const memoria = (datos = {}) => ({
  getItem: (k) => (k in datos ? datos[k] : null),
  setItem: (k, v) => { datos[k] = v; },
  removeItem: (k) => { delete datos[k]; },
});
const conTexto = (texto) => G.crearAlmacen(memoria({ [`criptograma:${F}`]: texto }));
const partida = { letras: { 1: 'A', 4: 'Ñ' }, reveladas: [4], segundos: 75, completada: false };

test('guarda y lee por fecha', () => {
  const almacen = G.crearAlmacen(memoria());
  assert.equal(almacen.guardar(F, partida, 8), true);
  assert.deepEqual(almacen.leer(F), partida);
  assert.deepEqual(almacen.leer('2026-12-26'), J.nuevaPartida());
});

test('informa estado y avance', () => {
  const almacen = G.crearAlmacen(memoria());
  assert.deepEqual(almacen.estado(F), { tipo: 'sin-empezar', avance: 0 });
  almacen.guardar(F, partida, 8);
  assert.deepEqual(almacen.estado(F), { tipo: 'empezado', avance: 25 });
  almacen.guardar(F, { ...partida, completada: true }, 8);
  assert.deepEqual(almacen.estado(F), { tipo: 'completado', avance: 100 });
  almacen.borrar(F);
  assert.equal(almacen.estado(F).tipo, 'sin-empezar');
});

test('con datos dañados empieza de cero', () => {
  for (const texto of ['{roto', 'null', '[]', '"x"', '{"letras":5}']) {
    assert.deepEqual(conTexto(texto).leer(F), J.nuevaPartida(), texto);
    assert.equal(conTexto(texto).estado(F).tipo, 'sin-empezar', texto);
  }
});

test('con el almacenamiento bloqueado no rompe', () => {
  const falla = () => { throw new Error('bloqueado'); };
  for (const storage of [null, { getItem: falla, setItem: falla, removeItem: falla }]) {
    const almacen = G.crearAlmacen(storage);
    assert.equal(almacen.guardar(F, partida, 8), false);
    assert.deepEqual(almacen.leer(F), J.nuevaPartida());
    assert.doesNotThrow(() => almacen.borrar(F));
  }
});
