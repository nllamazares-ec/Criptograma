# Criptograma

Página local para jugar a los criptogramas de La Nación.

## Usarla

Abrí `index.html` con doble clic. Necesita internet para traer cada criptograma.

- Escribí con el teclado; cada letra aparece en las definiciones y en la frase.
- Flechas para moverse; Tab y Mayús+Tab para cambiar de definición o de palabra.
- La banda verde muestra el título del libro, que se forma con la inicial de cada definición.
- **Ver todos** muestra los criptogramas disponibles y cuáles completaste.

El progreso queda en el navegador que uses. Se pierde si borrás sus datos, y
puede no aparecer si movés la carpeta.

## Tests

```
node --test
```

## Si algo deja de andar

La API no está documentada y puede cambiar. La dirección, el usuario anónimo y
el calendario de publicación están al principio de `js/api.js`.
