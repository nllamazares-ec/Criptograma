# Criptograma: plan de implementación

> **Para quien lo ejecute:** usar superpowers:executing-plans, un paso por vez.
> Al terminar cada paso: frenar, resumir, proponer el mensaje de commit y esperar confirmación.

> **Estado:** implementado de corrido el 2026-12-30, sin commits por paso. La lista
> incluye todos los publicados, no solo los últimos 20, y se agregó "Reiniciar".

**Objetivo:** una página estática para jugar a los criptogramas de La Nación.

**Arquitectura:** el estado de una partida es un objeto simple con las letras por
número de casilla. Las reglas son funciones puras que devuelven una partida nueva;
la pantalla se dibuja a partir de ese estado, por eso definiciones y frase no pueden desincronizarse.

**Tecnología:** HTML, CSS, JavaScript y `node --test` (Node 24, ya instalado).

**Diseño:** [diseno.md](diseno.md)

## Restricciones globales

- Sin dependencias ni compilación. `index.html` funciona con doble clic.
- Scripts clásicos que publican en `globalThis.Criptograma`; los tests los cargan con `require`.
- No incluir el token personal. No enviar nada a la API más que el GET.
- Textos en español rioplatense.
- Los tests usan un criptograma inventado, no contenido de La Nación.

## Casos a cuidar

1. Almacenamiento bloqueado o dañado: se puede jugar igual, sin guardar (paso 4).
2. Cambiar de fecha rápido: una respuesta vieja no pisa a la nueva (paso 3).
3. Tildes y Ñ: `á` cuenta como `A`; `ñ` sigue siendo `Ñ` (paso 1).
4. Todo lleno pero con errores: no termina, y avisa que hay algo mal (paso 5).
5. Es sábado y todavía no se publicó: ofrece ir al anterior (paso 3).

## Archivos

| Archivo | Responsabilidad |
|---|---|
| `js/juego.js` | Reglas, sin pantalla ni red |
| `js/api.js` | Fechas y pedido a la API |
| `js/almacen.js` | Guardado en el dispositivo |
| `js/app.js` | Pantalla y eventos |
| `index.html`, `estilos.css` | Estructura y aspecto |
| `tests/*.test.js`, `tests/ejemplo.js` | Tests y criptograma inventado |

---

### Paso 1: reglas del juego

**Archivos:** `js/juego.js`, `tests/juego.test.js`, `tests/ejemplo.js`

**Produce** (en `Criptograma.juego`):

- `normalizarLetra(texto) → string`: una letra `A-Z` o `Ñ`, o `''`
- `crearPuzzle(parsedData) → Puzzle`
  - `Puzzle = { titulo, definiciones: [{ id, texto, casillas: number[] }], frase: ({ casilla, pista } | null)[], solucion: { [casilla]: letra } }`
  - `null` en `frase` es un espacio
- `nuevaPartida() → { letras: {}, reveladas: [], segundos: 0, completada: false }`
- `escribir(puzzle, partida, casilla, letra) → Partida`: `''` borra; una casilla revelada o una partida completada no cambia
- `revelar(puzzle, partida, casilla) → Partida`
- `errores(puzzle, partida) → number[]`: solo casillas escritas y equivocadas
- `estaLlena(puzzle, partida) → boolean`
- `mover(orden: number[], casilla, delta: 1 | -1) → number`: se detiene en los extremos

`escribir` y `revelar` ponen `completada: true` cuando todas las letras son correctas.

- [ ] Escribir los tests:

```js
assert.equal(normalizarLetra('á'), 'A');
assert.equal(normalizarLetra('ñ'), 'Ñ');
assert.equal(normalizarLetra('7'), '');
// escribir no modifica la partida recibida
assert.deepEqual(inicial.letras, {});
// una letra revelada no se puede pisar ni borrar
assert.equal(escribir(p, revelar(p, inicial, 1), 1, 'Z').letras[1], p.solucion[1]);
// las casillas vacías no son errores
assert.deepEqual(errores(p, inicial), []);
// llena con un error: no se completa
assert.equal(estaLlena(p, conError), true);
assert.equal(conError.completada, false);
// todas correctas: se completa
assert.equal(correcta.completada, true);
assert.equal(mover([5, 2, 9], 2, 1), 9);
assert.equal(mover([5, 2, 9], 9, 1), 9);
```

- [ ] Ejecutar `node --test` y ver que fallan
- [ ] Implementar y ver que pasan
- [ ] Commit propuesto: `feat: reglas del criptograma`

### Paso 2: fechas y API

**Archivos:** `js/api.js`, `tests/api.test.js`

**Consume:** `crearPuzzle`

**Produce** (en `Criptograma.api`):

- `hoyEnArgentina(ahora: Date) → 'AAAA-MM-DD'`
- `ultimaFecha(hoy) → fecha`: el sábado o domingo más reciente, incluido hoy
- `fechaAnterior(fecha) → fecha` y `fechaSiguiente(fecha) → fecha`
- `traerPuzzle(fecha, { fetch, signal }) → Promise<Puzzle>`: lanza un `Error` con `codigo` `'NO-DISPONIBLE'` o `'FALLO'`

- [ ] Escribir los tests:

```js
assert.equal(hoyEnArgentina(new Date('2026-12-28T01:00:00Z')), '2026-12-27');
assert.equal(ultimaFecha('2026-12-30'), '2026-12-27');
assert.equal(ultimaFecha('2026-12-26'), '2026-12-26');
assert.equal(fechaAnterior('2026-12-26'), '2026-12-20');
assert.equal(fechaSiguiente('2026-12-27'), '2027-01-02');
await assert.rejects(traer({ error: 'NOT-AVAILABLE' }), { codigo: 'NO-DISPONIBLE' });
await assert.rejects(traer({ error: 'NO-USER' }), { codigo: 'FALLO' });
await assert.rejects(traer({ inesperado: true }), { codigo: 'FALLO' });
```

- [ ] Ver que fallan, implementar y ver que pasan
- [ ] Commit propuesto: `feat: obtener criptogramas por fecha`

### Paso 3: tablero jugable

**Archivos:** `index.html`, `estilos.css`, `js/app.js`

**Consume:** todo lo de los pasos 1 y 2

- [ ] Mostrar definiciones y frase lado a lado; las palabras de la frase no se cortan entre renglones
- [ ] Selección y escritura:
  - clic elige la casilla y define si el cursor avanza por la definición o por la frase
  - letra: escribe y avanza; Retroceso: borra, o retrocede si está vacía
  - izquierda/derecha: casilla; arriba/abajo y Tab/Mayús+Tab: definición
  - ignorar combinaciones con Ctrl, Alt o Meta
- [ ] Resaltar la casilla elegida, su par y la definición activa
- [ ] Flechas ‹ › para cambiar de fecha; cancelar el pedido anterior con `AbortController`
- [ ] Mensajes: "Este criptograma todavía no está disponible" con botón "Ir al anterior", y "No se pudo cargar" con botón "Reintentar"
- [ ] Verificar en el navegador con el del 2026-12-27: escribir en ambos lados, cambiar de fecha rápido y abrir una fecha futura
- [ ] Commit propuesto: `feat: tablero jugable`

### Paso 4: progreso, fechas y tiempo

**Archivos:** `js/almacen.js`, `tests/almacen.test.js`; modifica `index.html`, `estilos.css`, `js/app.js`

**Produce** (en `Criptograma.almacen`):

- `crearAlmacen(storage) → { leer(fecha), guardar(fecha, partida), estado(fecha) }`
- `leer` devuelve una partida nueva si no hay datos o están dañados
- `estado` devuelve `'sin-empezar' | 'empezada' | 'terminada'`
- Clave: `criptograma:AAAA-MM-DD`

- [ ] Escribir los tests:

```js
assert.deepEqual(almacen.leer('2026-12-27'), partidaGuardada);
assert.deepEqual(conJsonRoto.leer('2026-12-27'), nuevaPartida());
assert.doesNotThrow(() => almacenBloqueado.guardar('2026-12-27', partida));
assert.equal(almacen.estado('2026-12-20'), 'sin-empezar');
```

- [ ] Ver que fallan, implementar y ver que pasan
- [ ] Guardar en cada cambio, y el tiempo cada 5 segundos y al ocultar la pestaña
- [ ] Reloj que se pausa con la pestaña oculta o la partida terminada
- [ ] Lista con las últimas 20 fechas y su estado; las flechas permiten ir más atrás
- [ ] Verificar en el navegador: recargar conserva letras y tiempo
- [ ] Commit propuesto: `feat: guardar progreso y elegir fecha`

### Paso 5: ayudas y final

**Archivos:** modifica `index.html`, `estilos.css`, `js/app.js`

- [ ] "Revisar" marca errores con color y un signo; la marca se va al cambiar la letra. Sin errores: "Hasta acá, todo bien"
- [ ] "Pista" revela la casilla elegida
- [ ] Al llenar todo con errores: "Está completo, pero hay letras para corregir"
- [ ] Al completar: panel con frase, libro, tiempo y cantidad de pistas
- [ ] Verificar los cuatro casos en el navegador
- [ ] Commit propuesto: `feat: revisar, pistas y pantalla final`

### Paso 6: celular y accesibilidad

**Archivos:** modifica `index.html`, `estilos.css`, `js/app.js`; crea `README.md`

- [ ] Hasta 800 px: una columna, con definición activa y teclado `QWERTYUIOP / ASDFGHJKLÑ / ZXCVBNM ⌫` fijos abajo
- [ ] La casilla elegida siempre queda visible por encima del teclado
- [ ] Casillas con etiqueta para lectores de pantalla, foco visible y contraste AA en tema claro y oscuro
- [ ] Verificar a 375 × 812 y en computadora, en ambos temas
- [ ] `README.md`: cómo abrirlo, cómo correr los tests y cómo publicarlo
- [ ] Commit propuesto: `feat: versión para celular`
