// Estructura de los datos guardados: valores iniciales, versión y migraciones.
// Si algún día cambia el formato (o la base de datos), se sube VERSION y migrar() convierte lo antiguo.
import { FORMACION_DEFECTO, FORMACIONES } from "./config.js";
import { posicionesDeFormacion, uid, claveRival, temporadaDe } from "./utils.js";

export const VERSION = 4;

export const VACIO = {
  version: VERSION,
  clubes: [], // { id, nombre, tipo, pais, colores, escudo, formacion, dts, jugadores, alineacion, suplentes }
  clubActivoId: null,
  partidos: [], // partidos guardados (con dtId, dtNombre, competicion, rivalId, resultado y una copia de sus jugadores)
  borradores: {}, // la pizarra en curso de cada club
  formaciones: [], // formaciones propias, compartidas por todos los clubes
  rivales: [], // biblioteca de rivales: { id, nombre, escudo } (se rellena sola al guardar partidos)
  edicion: null, // partido guardado que se está editando en la pizarra: { partidoId, clubId, borrador, jugadores, dtNombre }
  ultimoRespaldo: null,
};

// Pizarra nueva a partir de la plantilla del club
export function borradorDesdeClub(club) {
  const formacion = club.formacion || FORMACION_DEFECTO;
  const pos = posicionesDeFormacion(formacion);
  return {
    formacion,
    dtId: club.dts?.at(-1)?.id ?? "", // el último director técnico cargado
    rival: "",
    rivalId: "", // enlace con la biblioteca de rivales (si el nombre ya se usó antes)
    rivalEscudo: null, // imagen del rival de esta pizarra
    golesFavor: "", // resultado: goles del club y del rival (vacío = sin anotar)
    golesContra: "",
    fecha: "",
    competicion: "",
    titulares: club.alineacion.map((id, i) => ({ id, x: pos[i].x, y: pos[i].y })),
    suplentes: [...club.suplentes],
    notas: {}, // { idJugador o idDT: nota }
  };
}

// Copia mínima de los jugadores de un partido. Así el historial no depende de la plantilla actual:
// si un jugador se quita del club, su nombre sigue apareciendo en los partidos donde jugó.
export function copiaDeJugadores(club, titulares, suplentes, notas) {
  const ids = new Set([...titulares.map((t) => t.id), ...suplentes, ...Object.keys(notas)]);
  const copia = {};
  ids.forEach((id) => {
    const j = club.jugadores.find((x) => x.id === id);
    if (j) copia[id] = { nombre: j.nombre, apellido: j.apellido, dorsal: j.dorsal, posicion: j.posicion };
  });
  return copia; // el director técnico no está aquí: su nombre ya se guarda aparte (dtNombre)
}

// Guarda (o actualiza) un rival en la biblioteca y devuelve su id. Busca sin fijarse en mayúsculas ni acentos.
// Si el rival ya existe y se da una imagen distinta, la imagen se actualiza.
export function conRivalGuardado(rivales, nombre, escudo) {
  const limpio = nombre.trim().replace(/\s+/g, " ");
  const clave = claveRival(limpio);
  const existente = rivales.find((r) => claveRival(r.nombre) === clave);
  if (existente) {
    const nuevos = escudo && escudo !== existente.escudo ? rivales.map((r) => (r.id === existente.id ? { ...r, escudo } : r)) : rivales;
    return { rivales: nuevos, rivalId: existente.id };
  }
  const id = uid();
  return { rivales: [...rivales, { id, nombre: limpio, escudo: escudo ?? null }], rivalId: id };
}

// Imagen del rival de un partido guardado (o null)
export const escudoDeRival = (rivales, partido) => rivales.find((r) => r.id === partido.rivalId)?.escudo ?? null;

// v3 -> v4: biblioteca de rivales (con los nombres que ya usaste, para sugerirlos) y resultado en los partidos
function deV3aV4(d) {
  let rivales = [...(d.rivales ?? [])];
  const partidos = d.partidos.map((p) => {
    let rivalId = p.rivalId ?? "";
    if (!rivalId && p.rival?.trim()) {
      const r = conRivalGuardado(rivales, p.rival, null);
      rivales = r.rivales;
      rivalId = r.rivalId;
    }
    return { golesFavor: null, golesContra: null, ...p, rivalId };
  });
  const borradores = Object.fromEntries(
    Object.entries(d.borradores).map(([clubId, b]) => {
      const conocido = b.rival?.trim() ? rivales.find((r) => claveRival(r.nombre) === claveRival(b.rival)) : null;
      return [clubId, { rivalId: conocido?.id ?? "", rivalEscudo: conocido?.escudo ?? null, golesFavor: "", golesContra: "", ...b }];
    })
  );
  return { ...d, rivales, partidos, borradores };
}

// v2 -> v3: cada partido guarda una copia de sus jugadores (con los datos que tienen hoy en el club)
function deV2aV3(d) {
  const partidos = d.partidos.map((p) => {
    if (p.jugadores) return p;
    const club = d.clubes.find((c) => c.id === p.clubId);
    return { ...p, jugadores: club ? copiaDeJugadores(club, p.titulares ?? [], p.suplentes ?? [], p.notas ?? {}) : {} };
  });
  return { ...d, partidos };
}

// v1 -> v2: el DT pasa de texto a ficha (con foto y nota), los clubes reciben tipo y país,
// y los partidos reciben la competición (vacía).
function deV1aV2(d) {
  const clubes = d.clubes.map((c) => ({ ...c, tipo: c.tipo ?? "club", pais: c.pais ?? "", dts: [...(c.dts ?? [])] }));

  // Un DT por cada nombre distinto usado en el historial de cada club
  const idDelDT = (clubId, nombre) => {
    const limpio = (nombre || "").trim();
    const club = clubes.find((c) => c.id === clubId);
    if (!limpio || !club) return "";
    let dt = club.dts.find((x) => x.nombre.toLowerCase() === limpio.toLowerCase());
    if (!dt) {
      dt = { id: uid(), nombre: limpio, foto: null };
      club.dts.push(dt);
    }
    return dt.id;
  };

  const partidos = d.partidos.map(({ dt, ...p }) => {
    const dtId = idDelDT(p.clubId, dt);
    const nombre = clubes.find((c) => c.id === p.clubId)?.dts.find((x) => x.id === dtId)?.nombre;
    return { ...p, dtId, dtNombre: nombre ?? (dt || "").trim(), competicion: p.competicion ?? "" };
  });
  const borradores = Object.fromEntries(
    Object.entries(d.borradores).map(([clubId, { dt, ...b }]) => [clubId, { ...b, dtId: idDelDT(clubId, dt), competicion: b.competicion ?? "" }])
  );
  return { ...d, clubes, partidos, borradores };
}

// Quita una formación propia de la lista. Lo que la estaba usando vuelve a una formación normal:
//  · la formación habitual de los clubes que la tenían
//  · las pizarras en curso que la usaban (los jugadores se recolocan)
// Los partidos ya guardados NO se tocan: conservan la formación tal como se usó.
export function sinFormacion(datos, clave) {
  const clubes = datos.clubes.map((c) => (c.formacion === clave ? { ...c, formacion: FORMACION_DEFECTO } : c));
  const borradores = Object.fromEntries(
    Object.entries(datos.borradores).map(([clubId, b]) => {
      if (b.formacion !== clave) return [clubId, b];
      const nueva = clubes.find((c) => c.id === clubId)?.formacion ?? FORMACION_DEFECTO;
      const pos = posicionesDeFormacion(nueva);
      return [clubId, { ...b, formacion: nueva, titulares: b.titulares.map((t, i) => (pos[i] ? { ...t, x: pos[i].x, y: pos[i].y } : t)) }];
    })
  );
  return { ...datos, formaciones: datos.formaciones.filter((f) => f !== clave), clubes, borradores };
}

// Completa y actualiza datos guardados o importados desde un respaldo
export function migrar(datos) {
  let d = { ...VACIO, ...datos };
  if ((datos.version ?? 1) < 2) d = deV1aV2(d);
  if ((datos.version ?? 1) < 3) d = deV2aV3(d);
  if ((datos.version ?? 1) < 4) d = deV3aV4(d);

  // Limpieza: una pizarra o un club que use una formación que ya no está en la lista vuelve a una normal
  const validas = new Set([...FORMACIONES, ...d.formaciones]);
  const huerfanas = new Set(
    [...d.clubes.map((c) => c.formacion), ...Object.values(d.borradores).map((b) => b.formacion)].filter((f) => f && !validas.has(f))
  );
  huerfanas.forEach((f) => (d = sinFormacion(d, f)));

  return { ...d, version: VERSION };
}

// ---------- Editar un partido ya guardado ----------

// Pizarra (borrador) a partir de un partido guardado, para poder corregirlo con las mismas herramientas
export function borradorDesdePartido(p, rivales) {
  const texto = (v) => (v == null ? "" : String(v));
  return {
    formacion: p.formacion,
    dtId: p.dtId ?? "",
    rival: p.rival ?? "",
    rivalId: p.rivalId ?? "",
    rivalEscudo: escudoDeRival(rivales, p),
    golesFavor: texto(p.golesFavor),
    golesContra: texto(p.golesContra),
    fecha: p.fecha ?? "",
    competicion: p.competicion ?? "",
    titulares: p.titulares.map((t) => ({ ...t })),
    suplentes: [...p.suplentes],
    notas: { ...p.notas },
  };
}

// Empieza a editar un partido. La pizarra en curso del club NO se toca: la edición vive aparte.
export function conEdicionIniciada(datos, partidoId) {
  const p = datos.partidos.find((x) => x.id === partidoId);
  if (!p) return datos;
  return {
    ...datos,
    clubActivoId: p.clubId,
    edicion: { partidoId: p.id, clubId: p.clubId, borrador: borradorDesdePartido(p, datos.rivales), jugadores: p.jugadores ?? {}, dtNombre: p.dtNombre ?? "" },
  };
}

// Aplica la edición sobre el partido original (mismo id, mismo lugar en el historial) y la cierra
export function conPartidoEditado(datos) {
  const e = datos.edicion;
  if (!e) return datos;
  const club = datos.clubes.find((c) => c.id === e.clubId);
  const original = datos.partidos.find((p) => p.id === e.partidoId);
  if (!club || !original) return { ...datos, edicion: null };
  const b = e.borrador;
  const { rivales, rivalId } = conRivalGuardado(datos.rivales, b.rival, b.rivalEscudo);
  const numero = (v) => (v === "" || v == null ? null : Number(v));

  // Copia de jugadores: la ficha actual del club o, si ya no está, la copia que el partido ya tenía
  const ids = new Set([...b.titulares.map((t) => t.id), ...b.suplentes, ...Object.keys(b.notas)]);
  const jugadores = {};
  ids.forEach((id) => {
    const j = club.jugadores.find((x) => x.id === id);
    const antes = original.jugadores?.[id];
    if (j) jugadores[id] = { nombre: j.nombre, apellido: j.apellido, dorsal: j.dorsal, posicion: j.posicion };
    else if (antes) jugadores[id] = antes;
  });

  const partido = {
    ...original,
    fecha: b.fecha,
    temporada: temporadaDe(b.fecha),
    rival: rivales.find((r) => r.id === rivalId)?.nombre ?? b.rival.trim(),
    rivalId,
    competicion: (b.competicion ?? "").trim(),
    golesFavor: numero(b.golesFavor),
    golesContra: numero(b.golesContra),
    dtId: b.dtId,
    dtNombre: club.dts?.find((d) => d.id === b.dtId)?.nombre ?? (b.dtId === original.dtId ? original.dtNombre : ""),
    formacion: b.formacion,
    titulares: b.titulares,
    suplentes: b.suplentes,
    notas: b.notas,
    jugadores,
  };
  return { ...datos, rivales, partidos: datos.partidos.map((p) => (p.id === original.id ? partido : p)), edicion: null };
}

// ---------- Biblioteca de rivales: gestionar ----------

export const usosDeRival = (datos, rivalId) => datos.partidos.filter((p) => p.rivalId === rivalId).length;

// Aplica un cambio a las pizarras (y a la edición) que usan ese rival, para que no queden copias desactualizadas
function sobreRival(datos, rivalId, cambio) {
  const borradores = Object.fromEntries(Object.entries(datos.borradores).map(([k, b]) => [k, b.rivalId === rivalId ? cambio(b) : b]));
  const edicion = datos.edicion && datos.edicion.borrador.rivalId === rivalId ? { ...datos.edicion, borrador: cambio(datos.edicion.borrador) } : datos.edicion;
  return { borradores, edicion };
}

// Cambia el nombre de un rival en todos sus partidos. Si el nombre nuevo ya es de otro rival, se UNEN:
// los partidos pasan al que ya existía (que conserva su imagen o, si no tiene, toma la del que se une).
export function conRivalRenombrado(datos, rivalId, nombre) {
  const origen = datos.rivales.find((r) => r.id === rivalId);
  const limpio = nombre.trim().replace(/\s+/g, " ");
  if (!origen || !limpio) return datos;
  const destino = datos.rivales.find((r) => r.id !== rivalId && claveRival(r.nombre) === claveRival(limpio));
  if (!destino) {
    return {
      ...datos,
      rivales: datos.rivales.map((r) => (r.id === rivalId ? { ...r, nombre: limpio } : r)),
      partidos: datos.partidos.map((p) => (p.rivalId === rivalId ? { ...p, rival: limpio } : p)),
      ...sobreRival(datos, rivalId, (b) => ({ ...b, rival: limpio })),
    };
  }
  const escudo = destino.escudo ?? origen.escudo;
  return {
    ...datos,
    rivales: datos.rivales.filter((r) => r.id !== rivalId).map((r) => (r.id === destino.id ? { ...r, escudo } : r)),
    partidos: datos.partidos.map((p) => (p.rivalId === rivalId ? { ...p, rival: destino.nombre, rivalId: destino.id } : p)),
    ...sobreRival(datos, rivalId, (b) => ({ ...b, rival: destino.nombre, rivalId: destino.id, rivalEscudo: escudo })),
  };
}

// Cambia la imagen de un rival (null la quita). Las pizarras que lo usan se actualizan para no pisarla al guardar.
export function conRivalImagen(datos, rivalId, escudo) {
  if (!datos.rivales.some((r) => r.id === rivalId)) return datos;
  return {
    ...datos,
    rivales: datos.rivales.map((r) => (r.id === rivalId ? { ...r, escudo } : r)),
    ...sobreRival(datos, rivalId, (b) => ({ ...b, rivalEscudo: escudo })),
  };
}

// Quita un rival de la biblioteca, solo si ningún partido lo usa
export function conRivalQuitado(datos, rivalId) {
  if (usosDeRival(datos, rivalId) > 0) return datos;
  return { ...datos, rivales: datos.rivales.filter((r) => r.id !== rivalId), ...sobreRival(datos, rivalId, (b) => ({ ...b, rivalId: "" })) };
}
