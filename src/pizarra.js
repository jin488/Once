// Cambios posibles sobre la pizarra. Cada función recibe el borrador y devuelve
// solo lo que cambia ({ titulares, suplentes }), listo para actualizarBorrador().
// titulares: [{ id, x, y }]  ·  suplentes: [id, id, ...]

// Mueve a un jugador del campo a otro punto
export const moverEnCampo = (b, id, x, y) => ({
  titulares: b.titulares.map((t) => (t.id === id ? { ...t, x, y } : t)),
});

// Dos jugadores del campo intercambian sus posiciones
export function intercambiarEnCampo(b, idA, idB) {
  const a = b.titulares.find((t) => t.id === idA);
  const o = b.titulares.find((t) => t.id === idB);
  return {
    titulares: b.titulares.map((t) =>
      t.id === idA ? { ...t, x: o.x, y: o.y } : t.id === idB ? { ...t, x: a.x, y: a.y } : t
    ),
  };
}

// Un suplente entra por un jugador del campo: ocupa su lugar y el otro pasa al banquillo
export const reemplazarTitular = (b, idBanca, idCampo) => ({
  titulares: b.titulares.map((t) => (t.id === idCampo ? { ...t, id: idBanca } : t)),
  suplentes: b.suplentes.map((id) => (id === idBanca ? idCampo : id)),
});

// Un suplente entra al campo en un punto libre
export const entrarAlCampo = (b, id, x, y) => ({
  titulares: [...b.titulares, { id, x, y }],
  suplentes: b.suplentes.filter((s) => s !== id),
});

// Un jugador del campo pasa al banquillo
export const salirAlBanquillo = (b, id) => ({
  titulares: b.titulares.filter((t) => t.id !== id),
  suplentes: [...b.suplentes, id],
});

// Agrega un jugador nuevo al club activo (queda en su plantilla para los próximos partidos)
// y al banquillo de la pizarra en curso. Recibe y devuelve todos los datos.
export function conJugadorNuevo(datos, jugador) {
  const club = datos.clubes.find((c) => c.id === datos.clubActivoId);
  if (!club) return datos;
  const clubNuevo = { ...club, jugadores: [...club.jugadores, jugador], suplentes: [...club.suplentes, jugador.id] };
  // Si la pizarra ya existe se actualiza; si todavía no, se armará desde el club y ya lo incluirá
  const borrador = datos.borradores[club.id];
  const borradores = borrador
    ? { ...datos.borradores, [club.id]: { ...borrador, suplentes: [...borrador.suplentes, jugador.id] } }
    : datos.borradores;
  // Si se está editando un partido de este club, el jugador nuevo también entra a su banquillo
  const e = datos.edicion;
  const edicion = e && e.clubId === club.id ? { ...e, borrador: { ...e.borrador, suplentes: [...e.borrador.suplentes, jugador.id] } } : e;
  return { ...datos, clubes: datos.clubes.map((c) => (c.id === club.id ? clubNuevo : c)), borradores, edicion };
}

// Agrega un director técnico nuevo al club activo
export function conDTNuevo(datos, dt) {
  return {
    ...datos,
    clubes: datos.clubes.map((c) => (c.id === datos.clubActivoId ? { ...c, dts: [...(c.dts ?? []), dt] } : c)),
  };
}

// Bloquea o habilita a un jugador del club activo. Un jugador bloqueado no se puede valorar.
// Al bloquearlo se descarta la nota que tuviera en la pizarra en curso. Los partidos ya guardados no se tocan.
export function conBloqueo(datos, jugadorId, bloqueado, motivo = "") {
  const club = datos.clubes.find((c) => c.id === datos.clubActivoId);
  if (!club) return datos;
  const clubes = datos.clubes.map((c) =>
    c.id !== club.id
      ? c
      : { ...c, jugadores: c.jugadores.map((j) => (j.id === jugadorId ? { ...j, bloqueado, motivoBloqueo: bloqueado ? motivo : "" } : j)) }
  );
  let borradores = datos.borradores;
  const b = borradores[club.id];
  if (bloqueado && b && b.notas[jugadorId] != null) {
    const notas = { ...b.notas };
    delete notas[jugadorId];
    borradores = { ...borradores, [club.id]: { ...b, notas } };
  }
  return { ...datos, clubes, borradores };
}
