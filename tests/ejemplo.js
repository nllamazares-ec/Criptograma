// Criptograma inventado. Frase: "LA ÑATA". Definiciones: ALTA y ÑA.
const letras = ['L', 'á', ' ', 'ñ', 'a', 't', 'a'];
const pistas = ['A', 'A', null, 'B', 'A', 'A', 'B'];
const celdas = (casillas) => casillas.map((position, i) => ({ letter: letras[position - 1], index: i + 1, position }));

module.exports = {
  clues: [
    { position: 'A', definition: 'De gran estatura.', solutionArray: celdas([2, 1, 6, 5]) },
    { position: 'B', definition: 'Doña, abreviado.', solutionArray: celdas([4, 7]) },
  ],
  book: {
    title: 'Añ',
    phraseArray: letras.map((letter, i) => ({
      letter, index: i + 1, position: letter === ' ' ? null : i + 1, cluePosition: pistas[i],
    })),
  },
};
