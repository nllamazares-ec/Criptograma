// Fechas publicadas y pedido a la API de La Nación.
(() => {
  const URL_BASE = 'https://lanacion-api.agilmenteapp.com/api/games/cryptogram/';
  // La API exige un usuario, pero acepta uno anónimo cualquiera.
  const USUARIO = 'ANONYMOUS-00000000000000000000000000000000-ANONYMOUS';

  // Calendario comprobado contra la API el 30/12/2026.
  const PRIMER_DOMINGO = '2024-04-21';
  const PRIMER_SABADO = '2025-12-13';
  const SABADOS_SUELTOS = ['2024-08-03', '2025-05-24', '2025-10-18'];

  const hoyEnArgentina = (ahora = new Date()) =>
    new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit',
    }).format(ahora);

  function sePublico(fecha) {
    const dia = new Date(`${fecha}T00:00:00Z`).getUTCDay();
    if (dia === 0) return true;
    return dia === 6 && (fecha >= PRIMER_SABADO || SABADOS_SUELTOS.includes(fecha));
  }

  function fechasDisponibles(hoy) {
    const fechas = [];
    const dia = new Date(`${hoy}T00:00:00Z`);
    for (;;) {
      const fecha = dia.toISOString().slice(0, 10);
      if (fecha < PRIMER_DOMINGO) return fechas;
      if (sePublico(fecha)) fechas.push(fecha);
      dia.setUTCDate(dia.getUTCDate() - 1);
    }
  }

  const falla = (codigo, cause) => Object.assign(new Error(codigo, { cause }), { codigo });

  async function traerPuzzle(fecha, { fetch = globalThis.fetch, signal } = {}) {
    let datos;
    try {
      const respuesta = await fetch(URL_BASE + fecha, { headers: { 'x-access-token': USUARIO }, signal });
      datos = await respuesta.json();
      if (datos.error !== 'NOT-AVAILABLE') return globalThis.Criptograma.juego.crearPuzzle(datos.parsedData);
    } catch (error) {
      throw falla('FALLO', error);
    }
    throw falla('NO-DISPONIBLE');
  }

  globalThis.Criptograma = {
    ...globalThis.Criptograma,
    api: { hoyEnArgentina, fechasDisponibles, traerPuzzle },
  };
})();
