// Progreso guardado en este navegador, una entrada por fecha.
// Si el almacenamiento falla o está dañado, se puede jugar igual.
(() => {
  const clave = (fecha) => `criptograma:${fecha}`;
  const esObjeto = (valor) => valor !== null && typeof valor === 'object' && !Array.isArray(valor);

  function crearAlmacen(storage) {
    function leerDatos(fecha) {
      try {
        const datos = JSON.parse(storage.getItem(clave(fecha)));
        return esObjeto(datos) && esObjeto(datos.letras) ? datos : null;
      } catch {
        return null;
      }
    }

    function leer(fecha) {
      const datos = leerDatos(fecha);
      if (!datos) return globalThis.Criptograma.juego.nuevaPartida();
      return {
        letras: datos.letras,
        reveladas: Array.isArray(datos.reveladas) ? datos.reveladas : [],
        segundos: Number(datos.segundos) || 0,
        completada: datos.completada === true,
      };
    }

    function guardar(fecha, partida, total) {
      try {
        storage.setItem(clave(fecha), JSON.stringify({ ...partida, total }));
        return true;
      } catch {
        return false;
      }
    }

    function borrar(fecha) {
      try {
        storage.removeItem(clave(fecha));
      } catch { /* sin almacenamiento no hay nada que borrar */ }
    }

    function estado(fecha) {
      const datos = leerDatos(fecha);
      if (datos?.completada === true) return { tipo: 'completado', avance: 100 };
      const escritas = datos ? Object.keys(datos.letras).length : 0;
      if (!escritas) return { tipo: 'sin-empezar', avance: 0 };
      return { tipo: 'empezado', avance: Math.round((escritas / datos.total) * 100) || 0 };
    }

    return { leer, guardar, borrar, estado };
  }

  globalThis.Criptograma = { ...globalThis.Criptograma, almacen: { crearAlmacen } };
})();
