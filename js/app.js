// Pantalla: dibuja el estado de la partida y traduce los eventos en jugadas.
(() => {
  const { juego, api, almacen: { crearAlmacen } } = globalThis.Criptograma;
  const $ = (id) => document.getElementById(id);

  let storage = null;
  try { storage = window.localStorage; } catch { /* bloqueado por el navegador */ }
  const almacen = crearAlmacen(storage);

  let fechas = api.fechasDisponibles(api.hoyEnArgentina());
  let fecha = null;
  let puzzle = null;
  let partida = null;
  let pedido = null;          // AbortController del pedido en curso
  let casilla = null;         // casilla elegida
  let vista = 'definiciones'; // lado en el que se está escribiendo: uno de LADOS
  let marcadas = new Set();   // errores señalados por "Revisar"
  let sinGuardar = false;
  let filtro = 'todos';
  // La misma casilla puede verse en tres lados; cada uno la agrupa a su manera:
  // por definición, por palabra de la frase o por palabra del título.
  const LADOS = ['definiciones', 'frase', 'titulo'];
  const porLado = (valor) => Object.fromEntries(LADOS.map((lado) => [lado, valor()]));
  let celdas = porLado(() => new Map());
  let grupos = porLado(() => []);

  function crear(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
  }

  function formatear(iso, opciones) {
    return new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', ...opciones }).format(new Date(`${iso}T00:00:00Z`));
  }

  function formatearTiempo(segundos) {
    const dos = (n) => String(n).padStart(2, '0');
    const horas = Math.floor(segundos / 3600);
    const minutos = Math.floor(segundos / 60) % 60;
    return horas ? `${horas}:${dos(minutos)}:${dos(segundos % 60)}` : `${minutos}:${dos(segundos % 60)}`;
  }

  function crearIcono(nombre) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    const uso = document.createElementNS('http://www.w3.org/2000/svg', 'use');
    uso.setAttribute('href', `#i-${nombre}`);
    svg.setAttribute('aria-hidden', 'true');
    svg.append(uso);
    return svg;
  }

  const decir = (texto) => { $('mensaje').textContent = texto; };

  // --- Carga ---------------------------------------------------------------

  async function cargar(nueva) {
    guardar();
    pedido?.abort();
    const actual = pedido = new AbortController();
    fecha = nueva;
    puzzle = partida = casilla = null;
    marcadas = new Set();
    for (const id of ['tablero', 'barra', 'final', 'aviso']) $(id).hidden = true;
    $('titulo').replaceChildren();
    $('titulo').classList.remove('celebrar');
    decir('Cargando…');
    dibujarCabecera();

    try {
      const recibido = await api.traerPuzzle(nueva, { signal: actual.signal });
      if (actual !== pedido) return; // ya se eligió otra fecha
      puzzle = recibido;
    } catch (error) {
      if (actual !== pedido) return;
      decir('');
      mostrarAviso(error.codigo);
      return;
    }

    partida = almacen.leer(nueva);
    decir('');
    construirTablero();
    $('tablero').hidden = false;
    vista = 'definiciones';
    elegir(puzzle.definiciones[0].casillas[0], 'definiciones');
    dibujar();
  }

  function mostrarAviso(codigo) {
    const anterior = fechas[fechas.indexOf(fecha) + 1];
    const irAlAnterior = codigo === 'NO-DISPONIBLE' && anterior;
    $('aviso-texto').textContent = codigo === 'NO-DISPONIBLE'
      ? 'Este criptograma todavía no está disponible.'
      : 'No se pudo cargar el criptograma. Revisá la conexión y probá de nuevo.';
    $('aviso-accion').textContent = irAlAnterior ? 'Ir al anterior' : 'Reintentar';
    $('aviso-accion').onclick = () => (irAlAnterior ? irA(anterior) : cargar(fecha));
    $('aviso').hidden = false;
  }

  function irA(nueva) {
    if (location.hash === `#${nueva}`) cargar(nueva);
    else location.hash = nueva; // dispara hashchange
  }

  function cargarDesdeDireccion() {
    fechas = api.fechasDisponibles(api.hoyEnArgentina());
    const pedida = location.hash.slice(1);
    cargar(fechas.includes(pedida) ? pedida : fechas[0]);
  }

  // --- Tablero -------------------------------------------------------------

  function crearCelda(numero, lado, etiqueta) {
    const boton = crear('button', 'celda');
    boton.type = 'button';
    boton.append(crear('small', '', etiqueta), crear('span'));
    boton.addEventListener('click', () => { elegir(numero, lado); boton.focus({ preventScroll: true }); });
    boton.dataset.nombre = lado === 'titulo' ? `Título, inicial de la definición ${etiqueta}` : `Casilla ${numero}`;
    celdas[lado].set(numero, boton);
    return boton;
  }

  function construirTablero() {
    celdas = porLado(() => new Map());
    grupos = { definiciones: puzzle.definiciones.map((d) => d.casillas), frase: [], titulo: puzzle.acrostico };

    const idPorInicial = new Map(puzzle.definiciones.map((d) => [d.casillas[0], d.id]));
    $('titulo').replaceChildren(...puzzle.acrostico.map((iniciales) => {
      const palabra = crear('div', 'palabra');
      palabra.append(...iniciales.map((c) => crearCelda(c, 'titulo', idPorInicial.get(c))));
      return palabra;
    }));
    [...celdas.titulo.values()].forEach((celda, i) => celda.style.setProperty('--orden', i));

    $('definiciones').replaceChildren(...puzzle.definiciones.map((definicion) => {
      const item = crear('li');
      const texto = crear('p');
      texto.append(crear('b', '', definicion.id), ` ${definicion.texto}`);
      const fila = crear('div', 'palabra');
      fila.append(...definicion.casillas.map((c) => crearCelda(c, 'definiciones', c)));
      fila.firstElementChild.classList.add('inicial');
      item.append(texto, fila);
      return item;
    }));

    const palabras = [];
    let palabra = null;
    for (const lugar of puzzle.frase) {
      if (!lugar) { palabra = null; continue; }
      if (!palabra) {
        palabra = crear('div', 'palabra');
        palabras.push(palabra);
        grupos.frase.push([]);
      }
      palabra.append(crearCelda(lugar.casilla, 'frase', `${lugar.casilla}${lugar.pista ?? ''}`));
      grupos.frase.at(-1).push(lugar.casilla);
    }
    $('frase').replaceChildren(...palabras);
  }

  const grupoDe = (c, lado) => grupos[lado].findIndex((grupo) => grupo.includes(c));

  function elegir(nueva, lado = vista) {
    if (!celdas[lado].has(nueva)) return;
    casilla = nueva;
    vista = lado;
    dibujarSeleccion();
  }

  // Elige una casilla y le da el foco, asegurando que quede a la vista.
  function irACasilla(nueva, lado = vista) {
    elegir(nueva, lado);
    const celda = celdas[vista].get(casilla);
    celda.focus({ preventScroll: true });
    celda.scrollIntoView({ block: 'nearest' });
  }

  function dibujarSeleccion() {
    const activa = grupoDe(casilla, 'definiciones');
    for (const lado of LADOS) {
      for (const [c, celda] of celdas[lado]) {
        celda.classList.toggle('elegida', c === casilla);
        celda.classList.toggle('hermana', lado === 'frase' && grupos.definiciones[activa]?.includes(c));
        celda.tabIndex = c === casilla && lado === vista ? 0 : -1;
      }
    }
    [...$('definiciones').children].forEach((item, i) => item.classList.toggle('activa', i === activa));
    const definicion = puzzle.definiciones[activa];
    $('barra-texto').textContent = definicion ? `${definicion.id}. ${definicion.texto}` : '';
    $('saltar').textContent = vista === 'definiciones' ? 'Ver en la frase' : 'Ver definición';
    dibujarBotones();
  }

  function dibujarCeldas() {
    for (const lado of LADOS) {
      for (const [c, celda] of celdas[lado]) {
        const letra = partida.letras[c] ?? '';
        const revelada = partida.reveladas.includes(c);
        const error = marcadas.has(c);
        celda.lastElementChild.textContent = letra;
        celda.classList.toggle('revelada', revelada);
        celda.classList.toggle('error', error);
        celda.setAttribute('aria-label',
          `${celda.dataset.nombre}, ${letra || 'vacía'}${revelada ? ', revelada' : ''}${error ? ', incorrecta' : ''}`);
      }
    }
  }

  function dibujarBotones() {
    const jugando = Boolean(partida) && !partida.completada;
    $('revisar').disabled = !jugando;
    $('pista').disabled = !jugando || partida.reveladas.includes(casilla);
    $('reiniciar').disabled = !partida || !Object.keys(partida.letras).length;
  }

  function dibujarReloj() {
    $('reloj').textContent = formatearTiempo(partida?.segundos ?? 0);
  }

  function dibujarCabecera() {
    const posicion = fechas.indexOf(fecha);
    const completados = fechas.filter((f) => almacen.estado(f).tipo === 'completado').length;
    $('fecha').textContent = formatear(fecha, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
    $('anterior').disabled = posicion === fechas.length - 1;
    $('siguiente').disabled = posicion === 0;
    $('contador').textContent = `${completados} de ${fechas.length}`;
    dibujarBotones();
    dibujarReloj();
  }

  function dibujarFinal() {
    $('final').hidden = !partida.completada;
    $('barra').hidden = partida.completada;
    if (!partida.completada) return;
    const pistas = partida.reveladas.length;
    $('final-frase').textContent = `“${puzzle.frase.map((l) => (l ? puzzle.solucion[l.casilla] : ' ')).join('')}”`;
    $('final-libro').textContent = `Libro: ${puzzle.titulo}`;
    $('final-datos').textContent =
      `Tiempo: ${formatearTiempo(partida.segundos)} · ${pistas === 0 ? 'Sin pistas' : pistas === 1 ? '1 pista' : `${pistas} pistas`}`;
  }

  function dibujar() {
    dibujarCeldas();
    dibujarCabecera();
    dibujarFinal();
  }

  // --- Jugadas -------------------------------------------------------------

  function guardar() {
    if (!sinGuardar || !partida) return;
    sinGuardar = false;
    if (!almacen.guardar(fecha, partida, Object.keys(puzzle.solucion).length)) {
      decir('No se puede guardar el progreso en este navegador.');
    }
  }

  function aplicar(nueva) {
    if (nueva === partida) return;
    partida = nueva;
    marcadas.delete(casilla);
    sinGuardar = true;
    decir('');
    guardar();
    dibujar();
    if (partida.completada) {
      marcadas.clear();
      $('titulo').classList.add('celebrar');
      $('frase').parentElement.scrollTop = 0;
      $('final').focus({ preventScroll: true });
      $('final').scrollIntoView({ block: 'center' });
    } else if (juego.estaLlena(puzzle, partida)) {
      decir('Está completo, pero hay letras para corregir.');
    }
  }

  function avanzar() {
    // Escribiendo una definición, el cursor no salta a la siguiente.
    const orden = vista === 'definiciones' ? grupos.definiciones[grupoDe(casilla, vista)] : grupos[vista].flat();
    const siguiente = orden.slice(orden.indexOf(casilla) + 1).find((c) => !partida.reveladas.includes(c));
    irACasilla(siguiente ?? casilla);
  }

  function escribir(letra) {
    if (!partida || partida.completada) return;
    aplicar(juego.escribir(puzzle, partida, casilla, letra));
    if (!partida.completada) avanzar();
  }

  function borrar() {
    if (!partida || partida.completada) return;
    if (!partida.letras[casilla] || partida.reveladas.includes(casilla)) {
      irACasilla(juego.mover(grupos[vista].flat(), casilla, -1));
    }
    aplicar(juego.escribir(puzzle, partida, casilla, ''));
  }

  function revisar() {
    const errores = juego.errores(puzzle, partida);
    marcadas = new Set(errores);
    dibujarCeldas();
    if (!Object.keys(partida.letras).length) decir('Todavía no escribiste ninguna letra.');
    else if (!errores.length) decir('Hasta acá, todo bien.');
    else decir(errores.length === 1 ? 'Hay 1 letra para corregir.' : `Hay ${errores.length} letras para corregir.`);
    irACasilla(casilla);
  }

  function pedirPista() {
    aplicar(juego.revelar(puzzle, partida, casilla));
    if (!partida.completada) irACasilla(casilla);
  }

  function reiniciar() {
    if (!confirm('¿Empezar este criptograma de nuevo? Se borran las letras, el tiempo y la marca de completado.')) return;
    almacen.borrar(fecha);
    sinGuardar = false;
    partida = juego.nuevaPartida();
    marcadas = new Set();
    decir('');
    dibujar();
    irACasilla(puzzle.definiciones[0].casillas[0], 'definiciones');
  }

  // --- Teclado -------------------------------------------------------------

  function moverGrupo(delta) {
    const destino = grupos[vista][grupoDe(casilla, vista) + delta];
    if (!destino) return false;
    irACasilla(destino[0]);
    return true;
  }

  // En la frase, arriba y abajo van a la casilla más cercana del renglón vecino.
  function moverRenglon(delta) {
    if (vista === 'definiciones') return moverGrupo(delta);
    if (vista === 'titulo') {
      if (delta > 0) irACasilla(casilla, 'definiciones'); // baja a la definición de esa inicial
      return delta > 0;
    }
    const origen = celdas.frase.get(casilla).getBoundingClientRect();
    let mejor = null;
    for (const [c, celda] of celdas.frase) {
      const caja = celda.getBoundingClientRect();
      const alto = (caja.top - origen.top) * delta;
      if (alto < 5) continue;
      const distancia = alto * 1000 + Math.abs(caja.left - origen.left);
      if (!mejor || distancia < mejor.distancia) mejor = { c, distancia };
    }
    if (mejor) irACasilla(mejor.c);
    return Boolean(mejor);
  }

  document.addEventListener('keydown', (evento) => {
    if (!partida || $('lista').open || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (juego.normalizarLetra(evento.key)) {
      evento.preventDefault();
      escribir(evento.key);
      return;
    }
    const foco = document.activeElement;
    if (foco !== document.body && !foco.classList.contains('celda')) return;
    const orden = grupos[vista].flat();
    const acciones = {
      Backspace: borrar,
      Delete: () => aplicar(juego.escribir(puzzle, partida, casilla, '')),
      ArrowLeft: () => irACasilla(juego.mover(orden, casilla, -1)),
      ArrowRight: () => irACasilla(juego.mover(orden, casilla, 1)),
      ArrowUp: () => moverRenglon(-1),
      ArrowDown: () => moverRenglon(1),
      // En los extremos Tab sigue su curso normal, para poder salir del tablero.
      Tab: () => moverGrupo(evento.shiftKey ? -1 : 1),
    };
    const accion = acciones[evento.key];
    if (accion && accion() !== false) evento.preventDefault();
  });

  function construirTeclado() {
    $('teclado').replaceChildren(...['QWERTYUIOP', 'ASDFGHJKLÑ', 'ZXCVBNM⌫'].map((fila) => {
      const div = crear('div');
      div.append(...[...fila].map((tecla) => {
        const boton = crear('button', '', tecla === '⌫' ? undefined : tecla);
        boton.type = 'button';
        if (tecla === '⌫') {
          boton.setAttribute('aria-label', 'Borrar');
          boton.append(crearIcono('borrar'));
        }
        boton.addEventListener('click', () => (tecla === '⌫' ? borrar() : escribir(tecla)));
        return boton;
      }));
      return div;
    }));
  }

  // --- Lista de criptogramas -----------------------------------------------

  const FILTROS = [['todos', 'Todos'], ['sin-empezar', 'Sin empezar'], ['empezado', 'Empezados'], ['completado', 'Completados']];

  function dibujarLista() {
    const estados = new Map(fechas.map((f) => [f, almacen.estado(f)]));
    const cantidad = (tipo) => (tipo === 'todos' ? fechas.length : [...estados.values()].filter((e) => e.tipo === tipo).length);

    $('filtros').replaceChildren(...FILTROS.map(([tipo, nombre]) => {
      const boton = crear('button', '', `${nombre} (${cantidad(tipo)})`);
      boton.type = 'button';
      boton.setAttribute('aria-pressed', String(filtro === tipo));
      boton.addEventListener('click', () => {
        filtro = tipo;
        dibujarLista();
        $('filtros').querySelector('[aria-pressed="true"]').focus();
      });
      return boton;
    }));

    const contenido = [];
    let anioActual = '';
    let mesActual = '';
    let dias = null;
    for (const f of fechas) {
      const { tipo, avance } = estados.get(f);
      if (filtro !== 'todos' && filtro !== tipo) continue;
      if (f.slice(0, 4) !== anioActual) {
        anioActual = f.slice(0, 4);
        contenido.push(crear('h3', '', anioActual));
      }
      if (f.slice(0, 7) !== mesActual) {
        mesActual = f.slice(0, 7);
        const mes = crear('div', 'mes');
        dias = crear('div', 'dias');
        mes.append(crear('h4', '', formatear(f, { month: 'long' })), dias);
        contenido.push(mes);
      }
      const boton = crear('button', `dia ${tipo}`);
      boton.type = 'button';
      if (f === fecha) boton.setAttribute('aria-current', 'true');
      const estado = { completado: 'completado', empezado: `empezado, ${avance} %`, 'sin-empezar': 'sin empezar' }[tipo];
      boton.setAttribute('aria-label', `${formatear(f, { weekday: 'long', day: 'numeric', month: 'long' })}, ${estado}`);
      boton.append(crear('span', '', formatear(f, { weekday: 'short' })), crear('strong', '', String(Number(f.slice(8)))));
      if (tipo === 'completado') boton.append(crearIcono('hecho'));
      if (tipo === 'empezado') boton.append(crear('small', '', `${avance} %`));
      boton.addEventListener('click', () => { $('lista').close(); if (f !== fecha) irA(f); });
      dias.append(boton);
    }
    if (!contenido.length) contenido.push(crear('p', 'vacio', 'No hay criptogramas en este estado.'));
    $('lista-contenido').replaceChildren(...contenido);
  }

  // --- Eventos -------------------------------------------------------------

  $('anterior').addEventListener('click', () => irA(fechas[fechas.indexOf(fecha) + 1]));
  $('siguiente').addEventListener('click', () => irA(fechas[fechas.indexOf(fecha) - 1]));
  $('revisar').addEventListener('click', revisar);
  $('pista').addEventListener('click', pedirPista);
  $('reiniciar').addEventListener('click', reiniciar);
  $('saltar').addEventListener('click', () => irACasilla(casilla, vista === 'definiciones' ? 'frase' : 'definiciones'));
  $('abrir-lista').addEventListener('click', () => { guardar(); dibujarLista(); $('lista').showModal(); });
  $('cerrar-lista').addEventListener('click', () => $('lista').close());
  $('lista').addEventListener('click', (evento) => { if (evento.target === $('lista')) $('lista').close(); });

  window.addEventListener('hashchange', cargarDesdeDireccion);
  window.addEventListener('pagehide', guardar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) guardar(); });

  setInterval(() => {
    if (!partida || partida.completada || document.hidden) return;
    partida = { ...partida, segundos: partida.segundos + 1 };
    dibujarReloj();
    if (!Object.keys(partida.letras).length) return; // mirar no cuenta como empezar
    sinGuardar = true;
    if (partida.segundos % 5 === 0) guardar();
  }, 1000);

  // La cabecera queda fija y su alto varía: el resto se ubica debajo de ella.
  new ResizeObserver(([{ target }]) => {
    document.documentElement.style.setProperty('--alto-cabecera', `${target.offsetHeight}px`);
  }).observe($('cabecera'));

  construirTeclado();
  cargarDesdeDireccion();
})();
