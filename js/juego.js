// Reglas del criptograma. Funciones puras: no tocan la pantalla ni la red.
// Cada casilla se identifica por su número en la frase, y ese mismo número
// se usa en las definiciones: por eso hay una sola letra guardada por casilla.
(() => {
  function normalizarLetra(texto) {
    const letra = String(texto).normalize('NFC').toUpperCase();
    if (letra === 'Ñ') return 'Ñ';
    const base = letra.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    return /^[A-Z]$/.test(base) ? base : '';
  }

  // Las iniciales de las definiciones forman el título del libro. Las agrupa en
  // palabras; si no coinciden con el título, las deja todas juntas.
  function agruparIniciales(titulo, iniciales, solucion) {
    const palabras = String(titulo ?? '').split(/\s+/)
      .map((palabra) => [...palabra].map(normalizarLetra).join(''))
      .filter(Boolean);
    if (palabras.join('') !== iniciales.map((c) => solucion[c]).join('')) return [iniciales];
    let desde = 0;
    return palabras.map((palabra) => iniciales.slice(desde, desde += palabra.length));
  }

  function crearPuzzle(datos) {
    const solucion = {};
    const frase = datos.book.phraseArray.map(({ letter, index, cluePosition }) => {
      const letra = normalizarLetra(letter);
      if (!letra) return null;
      solucion[index] = letra;
      return { casilla: index, pista: cluePosition };
    });
    const definiciones = datos.clues.map(({ position, definition, solutionArray }) => ({
      id: position,
      texto: definition,
      casillas: solutionArray.map((celda) => celda.position),
    }));

    const casillas = definiciones.flatMap((d) => d.casillas);
    if (!casillas.length || casillas.some((c) => !solucion[c])) {
      throw new Error('El criptograma tiene un formato desconocido');
    }
    const acrostico = agruparIniciales(datos.book.title, definiciones.map((d) => d.casillas[0]), solucion);
    return { titulo: datos.book.title, definiciones, frase, solucion, acrostico };
  }

  const nuevaPartida = () => ({ letras: {}, reveladas: [], segundos: 0, completada: false });

  const casillasDe = (puzzle) => Object.keys(puzzle.solucion).map(Number);

  function conLetras(puzzle, partida, letras, reveladas = partida.reveladas) {
    const completada = casillasDe(puzzle).every((c) => letras[c] === puzzle.solucion[c]);
    return { ...partida, letras, reveladas, completada };
  }

  function escribir(puzzle, partida, casilla, texto) {
    if (partida.completada || partida.reveladas.includes(casilla)) return partida;
    const letras = { ...partida.letras };
    const letra = normalizarLetra(texto);
    if (letra) letras[casilla] = letra;
    else delete letras[casilla];
    return conLetras(puzzle, partida, letras);
  }

  function revelar(puzzle, partida, casilla) {
    if (partida.completada || partida.reveladas.includes(casilla)) return partida;
    const letras = { ...partida.letras, [casilla]: puzzle.solucion[casilla] };
    return conLetras(puzzle, partida, letras, [...partida.reveladas, casilla]);
  }

  const errores = (puzzle, partida) =>
    casillasDe(puzzle).filter((c) => partida.letras[c] && partida.letras[c] !== puzzle.solucion[c]);

  const estaLlena = (puzzle, partida) => casillasDe(puzzle).every((c) => partida.letras[c]);

  function mover(orden, casilla, delta) {
    const destino = orden.indexOf(casilla) + delta;
    return orden[Math.max(0, Math.min(orden.length - 1, destino))];
  }

  globalThis.Criptograma = {
    ...globalThis.Criptograma,
    juego: { normalizarLetra, crearPuzzle, nuevaPartida, escribir, revelar, errores, estaLlena, mover },
  };
})();
