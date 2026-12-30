const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/juego.js');
const ejemplo = require('./ejemplo.js');
const J = globalThis.Criptograma.juego;

const p = J.crearPuzzle(ejemplo);
const resolver = (cambios = {}) => Object.entries({ ...p.solucion, ...cambios })
  .reduce((partida, [casilla, letra]) => J.escribir(p, partida, Number(casilla), letra), J.nuevaPartida());

test('normaliza tildes, conserva la Ñ y descarta lo que no es letra', () => {
  for (const [entrada, salida] of [['á', 'A'], ['Ü', 'U'], ['ñ', 'Ñ'], ['n\u0303', 'Ñ'], ['z', 'Z'], ['7', ''], [' ', ''], ['Enter', ''], ['', '']]) {
    assert.equal(J.normalizarLetra(entrada), salida, entrada);
  }
});

test('crea el puzzle con casillas compartidas entre definiciones y frase', () => {
  assert.equal(p.titulo, 'Añ');
  assert.deepEqual(p.definiciones[0], { id: 'A', texto: 'De gran estatura.', casillas: [2, 1, 6, 5] });
  assert.equal(p.frase[2], null);
  assert.deepEqual(p.frase[3], { casilla: 4, pista: 'B' });
  assert.deepEqual(p.solucion, { 1: 'L', 2: 'A', 4: 'Ñ', 5: 'A', 6: 'T', 7: 'A' });
});

test('rechaza datos con otra forma', () => {
  assert.throws(() => J.crearPuzzle({}));
  assert.throws(() => J.crearPuzzle({ clues: [], book: { title: '', phraseArray: [] } }));
  const roto = structuredClone(ejemplo);
  roto.clues[0].solutionArray[0].position = 99;
  assert.throws(() => J.crearPuzzle(roto));
});

test('escribir devuelve una partida nueva y se puede borrar', () => {
  const inicial = J.nuevaPartida();
  const escrita = J.escribir(p, inicial, 1, 'x');
  assert.deepEqual(inicial.letras, {});
  assert.deepEqual(escrita.letras, { 1: 'X' });
  assert.deepEqual(J.escribir(p, escrita, 1, '').letras, {});
});

test('una letra revelada no se pisa ni se borra', () => {
  const revelada = J.revelar(p, J.nuevaPartida(), 1);
  assert.deepEqual(revelada.reveladas, [1]);
  assert.equal(J.escribir(p, revelada, 1, 'Z').letras[1], 'L');
  assert.equal(J.escribir(p, revelada, 1, '').letras[1], 'L');
  assert.deepEqual(J.revelar(p, revelada, 1).reveladas, [1]);
});

test('errores solo incluye casillas escritas y equivocadas', () => {
  assert.deepEqual(J.errores(p, J.nuevaPartida()), []);
  assert.deepEqual(J.errores(p, J.escribir(p, J.escribir(p, J.nuevaPartida(), 1, 'L'), 2, 'E')), [2]);
});

test('llena con un error no se completa; corregida, sí', () => {
  const conError = resolver({ 7: 'E' });
  assert.equal(J.estaLlena(p, conError), true);
  assert.equal(conError.completada, false);
  const correcta = J.escribir(p, conError, 7, 'A');
  assert.equal(correcta.completada, true);
  assert.deepEqual(J.escribir(p, correcta, 7, ''), correcta);
});

test('revelar la última letra también completa', () => {
  assert.equal(J.revelar(p, resolver({ 7: '' }), 7).completada, true);
});

test('mover se detiene en los extremos', () => {
  assert.equal(J.mover([5, 2, 9], 2, 1), 9);
  assert.equal(J.mover([5, 2, 9], 9, 1), 9);
  assert.equal(J.mover([5, 2, 9], 5, -1), 5);
});

test('el acróstico junta las iniciales en las palabras del título', () => {
  const conTitulo = (title) => J.crearPuzzle({ ...ejemplo, book: { ...ejemplo.book, title } }).acrostico;
  assert.deepEqual(conTitulo('Añ'), [[2, 4]]);
  assert.deepEqual(conTitulo('¡A  ñ!'), [[2], [4]]);
});

test('si el título no coincide con las iniciales, quedan en una sola palabra', () => {
  const conTitulo = (title) => J.crearPuzzle({ ...ejemplo, book: { ...ejemplo.book, title } }).acrostico;
  for (const titulo of ['O tro', 'A ñ o', '', undefined]) assert.deepEqual(conTitulo(titulo), [[2, 4]], titulo);
});
