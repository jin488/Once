import { promedio } from "./utils.js";
import { DT_SUMA_AL_GLOBAL } from "./config.js";

// Media de un partido: promedio de las notas de los jugadores valorados
// Si DT_SUMA_AL_GLOBAL es false, la nota del director técnico no entra en la media.
export const mediaPartido = (partido) =>
  promedio(
    Object.entries(partido.notas)
      .filter(([id]) => DT_SUMA_AL_GLOBAL || id !== partido.dtId)
      .map(([, nota]) => nota)
  );

// Media de un club: promedio de las medias de sus partidos
export const mediaClub = (partidos) => promedio(partidos.map(mediaPartido));

// Ficha de un jugador en un partido: la actual del club si sigue en la plantilla (así se corrigen erratas);
// si ya no está, la copia que guardó el partido. Devuelve null si no se puede recuperar.
export const fichaEnPartido = (club, partido, id) => {
  const actual = club?.jugadores.find((j) => j.id === id);
  if (actual) return actual;
  const copia = partido.jugadores?.[id];
  return copia ? { id, ...copia } : null;
};

// Ranking de jugadores: nota media y partidos valorados. Incluye a quienes ya no están en la plantilla.
export function rankingJugadores(partidos, club) {
  const acumulado = {};
  partidos.forEach((p) =>
    Object.entries(p.notas).forEach(([id, nota]) => {
      const e = (acumulado[id] ||= { notas: [], copia: null, fecha: "" });
      e.notas.push(nota);
      if (p.jugadores?.[id] && p.fecha >= e.fecha) { e.copia = { id, ...p.jugadores[id] }; e.fecha = p.fecha; } // la copia más reciente
    })
  );
  return Object.entries(acumulado)
    .map(([id, e]) => {
      const actual = club.jugadores.find((j) => j.id === id);
      return { jugador: actual ?? e.copia, fuera: !actual, partidos: e.notas.length, media: promedio(e.notas) };
    })
    .filter((r) => r.jugador) // el director técnico no es un jugador: se queda fuera
    .sort((a, b) => b.media - a.media);
}

// Resumen de un partido para el comparador: notas por jugador (de mayor a menor) y cifras clave
export function resumenPartido(partido, club) {
  const filas = Object.entries(partido.notas)
    .map(([id, nota]) => ({ id, nota, jugador: fichaEnPartido(club, partido, id) }))
    .filter((f) => f.jugador)
    .sort((a, b) => b.nota - a.nota);
  return { filas, media: mediaPartido(partido), valorados: filas.length };
}

// Solo para dos partidos del mismo club: cuánto cambió cada jugador de A a B (B − A).
// Se incluyen únicamente los jugadores valorados en los dos partidos.
export function cambiosEntrePartidos(a, b, club) {
  return Object.keys(a.notas)
    .filter((id) => b.notas[id] != null)
    .map((id) => ({ id, jugador: fichaEnPartido(club, b, id) ?? fichaEnPartido(club, a, id), notaA: a.notas[id], notaB: b.notas[id], dif: b.notas[id] - a.notas[id] }))
    .filter((f) => f.jugador)
    .sort((x, y) => y.dif - x.dif);
}

// Ranking de directores técnicos: partidos dirigidos y media de sus propias notas
export function rankingDT(partidos, club) {
  const porDT = {};
  partidos.forEach((p) => {
    if (!p.dtId) return;
    const nombre = club.dts?.find((d) => d.id === p.dtId)?.nombre ?? p.dtNombre;
    const e = (porDT[p.dtId] ||= { id: p.dtId, nombre, dirigidos: 0, notas: [] });
    e.dirigidos += 1;
    if (p.notas[p.dtId] != null) e.notas.push(p.notas[p.dtId]);
  });
  return Object.values(porDT)
    .map((e) => ({ ...e, foto: club.dts?.find((d) => d.id === e.id)?.foto ?? null, media: promedio(e.notas) }))
    .sort((a, b) => (b.media ?? -1) - (a.media ?? -1));
}

// Resultado de un partido: "g" (ganó), "e" (empató), "p" (perdió) o null si no se anotó
export function resultadoDe(partido) {
  if (partido.golesFavor == null || partido.golesContra == null) return null;
  return partido.golesFavor > partido.golesContra ? "g" : partido.golesFavor < partido.golesContra ? "p" : "e";
}

// Ganados, empatados y perdidos (solo cuentan los partidos con resultado anotado)
export function registroGEP(partidos) {
  const r = { g: 0, e: 0, p: 0 };
  partidos.forEach((p) => {
    const k = resultadoDe(p);
    if (k) r[k] += 1;
  });
  return { ...r, total: r.g + r.e + r.p };
}
