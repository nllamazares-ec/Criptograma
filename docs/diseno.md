# Criptograma: diseño

## Para qué

Jugar a los criptogramas de La Nación en una página más cómoda que la original.
Se juega por separado o juntos en una misma PC, en local.

## Qué hace

- Muestra definiciones y frase a la vez. Cada letra escrita aparece en los dos lados.
- Al elegir una casilla se resalta su par en el otro lado.
- Las iniciales de las definiciones forman el título del libro. Se muestra en una banda
  fija (el "lomo"), separado en palabras, y también se puede escribir ahí.
- El cursor avanza solo. Flechas, Tab y Retroceso permiten moverse y corregir.
- "Revisar" marca los errores; "Pista" revela la letra elegida. Nada se corrige solo.
- Guarda letras y tiempo por fecha, en cada dispositivo.
- Lista todos los criptogramas disponibles, con filtros por estado: sin empezar,
  empezados y completados.
- Al completar muestra la frase, el libro y el tiempo.
- En el celular, la definición activa y un teclado propio quedan fijos abajo.

## Qué no hace

- No sincroniza entre dispositivos ni permite jugar juntos en vivo: requeriría un servidor.
- No envía resultados ni puntajes a La Nación.
- No oculta las soluciones a quien inspeccione la página: la API las manda siempre.

## La API

`GET https://lanacion-api.agilmenteapp.com/api/games/cryptogram/AAAA-MM-DD`

- Encabezado `x-access-token`. Sin él responde `{"error":"NO-USER"}`. Acepta un
  valor anónimo inventado; no se usa el token personal.
- Hay 199 publicados al 2026-12-30: todos los domingos desde 2024-04-21, todos los
  sábados desde 2025-12-13 y tres sábados sueltos (2024-08-03, 2025-05-24 y
  2025-10-18). La lista se calcula con esa regla. Si uno no existe o es futuro responde
  `{"error":"NOT-AVAILABLE"}`.
- Permite llamadas desde cualquier origen (`Access-Control-Allow-Origin: *`).
- Usa `parsedData.clues[]` (`position`, `definition`, `solutionArray[]`) y
  `parsedData.book` (`title`, `phraseArray[]`).
- `solutionArray[].position` coincide con `phraseArray[].index`: ese número
  identifica la casilla en los dos lados.
- En `phraseArray`, un espacio tiene `letter: " "` y `position: null`.
- La primera letra de cada definición, leída en vertical, forma el título del libro.

Comprobado en 8 criptogramas, entre 2025-12-27 y 2026-12-27. Es una API no
documentada: puede cambiar sin aviso.

## Enfoques

| Enfoque | A favor | En contra |
|---|---|---|
| **HTML, CSS y JS sin dependencias (elegido)** | Se abre con doble clic, se publica gratis, nada que instalar | La pantalla se actualiza a mano |
| React + Vite | Actualización de pantalla automática | Instalación y compilación para una sola pantalla |
| Con servidor propio (.NET) | Permitiría jugar juntos y ocultar soluciones | Hay que alojarlo y mantenerlo; hoy no hace falta |

## Decisiones mías, a corregir si no cierran

- Scripts clásicos en lugar de módulos ES, porque los módulos no cargan con doble clic.
- El tiempo se pausa cuando la pestaña no está visible.
- Las letras reveladas quedan fijas y se distinguen visualmente.
- Tema claro y oscuro según el sistema.
- Las casillas de una palabra van unidas, como en un crucigrama impreso, y las iniciales
  llevan el color del lomo.
