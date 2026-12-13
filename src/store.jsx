// Aquí vive todo el estado de la app (clubes, partidos, pizarra en curso).
// Los cambios se guardan automáticamente en IndexedDB (ver "Guardado automático" más abajo).
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { cargarDatos, guardarDatos, pedirPersistencia, registrarFuente } from "./storage.js";
import { FORMACIONES, ESPERA_GUARDADO_MS } from "./config.js";
import {
  VACIO, VERSION, migrar, borradorDesdeClub, sinFormacion, copiaDeJugadores, conRivalGuardado,
  conEdicionIniciada, conPartidoEditado, conRivalRenombrado, conRivalImagen, conRivalQuitado,
} from "./datos.js";
import { temporadaDe, uid } from "./utils.js";
import { conJugadorNuevo, conDTNuevo, conBloqueo } from "./pizarra.js";

const Contexto = createContext(null);
export const useDatos = () => useContext(Contexto);

export function DatosProvider({ children }) {
  const [datos, setDatos] = useState(VACIO);
  const [cargado, setCargado] = useState(false);
  const [aviso, setAviso] = useState(""); // mensaje breve que se muestra sobre cualquier pantalla (no se guarda)
  const [errorCarga, setErrorCarga] = useState(null); // si no se pueden leer los datos guardados

  // ----- Guardado automático -----
  // estadoGuardado: "guardado" | "pendiente" (hay cambios esperando) | "guardando" | "error"
  const [estadoGuardado, setEstadoGuardado] = useState("guardado");
  const estado = useRef("guardado"); // el mismo estado, legible desde los eventos de la página
  const ultimo = useRef(datos); // siempre los datos más recientes
  ultimo.current = datos;
  const hayPendiente = useRef(false); // hay cambios sin escribir
  const temporizador = useRef(null);
  const reintento = useRef(null);
  const forzar = useRef(false); // el próximo cambio se guarda al instante
  const omitir = useRef(false); // el próximo cambio de estado es la lectura inicial, no una edición
  const cambiarEstado = (e) => {
    estado.current = e;
    setEstadoGuardado(e);
  };

  // Escribe ahora mismo los cambios pendientes. Si falla, lo avisa y reintenta solo.
  const volcar = useRef(async () => {});
  volcar.current = async () => {
    clearTimeout(temporizador.current);
    clearTimeout(reintento.current);
    if (!hayPendiente.current) return;
    hayPendiente.current = false;
    cambiarEstado("guardando");
    try {
      await guardarDatos(ultimo.current);
      cambiarEstado(hayPendiente.current ? "pendiente" : "guardado");
    } catch (error) {
      console.error("No se pudo guardar:", error);
      hayPendiente.current = true;
      cambiarEstado("error");
      setAviso("No se pudo guardar en este navegador. Descarga un respaldo (Respaldo → Descargar respaldo) y reintenta.");
      reintento.current = setTimeout(() => volcar.current(), 8000);
    }
  };
  // Cambia el estado y marca que se guarde al instante (para acciones puntuales)
  const setDatosYa = (cambio) => {
    forzar.current = true;
    setDatos(cambio);
  };

  // Al abrir la web: leer lo guardado (y convertirlo si viene de una versión anterior)
  useEffect(() => {
    cargarDatos().then((guardado) => {
      // Leer no es editar: solo se vuelve a escribir enseguida si hubo que convertir datos de una versión anterior
      const actualizado = !!guardado && (guardado.version ?? 1) !== VERSION;
      omitir.current = !actualizado;
      forzar.current = actualizado;
      if (guardado) setDatos(migrar(guardado));
      setCargado(true);
      pedirPersistencia();
    }).catch((error) => {
      // Datos ilegibles: se muestra la pantalla de error (que ofrece descargar lo guardado tal cual). No se escribe nada.
      const e = error instanceof Error ? error : new Error(String(error));
      e.origen = "carga";
      setErrorCarga(e);
    });
  }, []);

  // La pantalla de error pide los datos más recientes a través de esta función
  useEffect(() => {
    registrarFuente(() => ultimo.current);
  }, []);

  // El aviso se oculta solo
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 4500);
    return () => clearTimeout(t);
  }, [aviso]);

  // Cada vez que cambian los datos: se guardan al instante (acciones puntuales) o tras una breve espera (lo que se repite mucho)
  useEffect(() => {
    if (!cargado) return;
    if (omitir.current) {
      omitir.current = false;
      return;
    }
    hayPendiente.current = true;
    if (forzar.current) {
      forzar.current = false;
      volcar.current();
      return;
    }
    cambiarEstado("pendiente");
    clearTimeout(temporizador.current);
    temporizador.current = setTimeout(() => volcar.current(), ESPERA_GUARDADO_MS);
  }, [datos, cargado]);

  // Al ocultar o cerrar la pestaña se guarda de inmediato lo que esté pendiente
  useEffect(() => {
    const alOcultar = () => document.visibilityState === "hidden" && volcar.current();
    const alSalir = (e) => {
      volcar.current();
      if (estado.current === "error") {
        e.preventDefault(); // hay cambios que no se pudieron guardar: el navegador pregunta antes de cerrar
        e.returnValue = "";
      }
    };
    const alCerrarPagina = () => volcar.current();
    document.addEventListener("visibilitychange", alOcultar);
    window.addEventListener("pagehide", alCerrarPagina);
    window.addEventListener("beforeunload", alSalir);
    return () => {
      volcar.current(); // si la pantalla se desmonta (por ejemplo, por un error), no se pierde lo pendiente
      document.removeEventListener("visibilitychange", alOcultar);
      window.removeEventListener("pagehide", alCerrarPagina);
      window.removeEventListener("beforeunload", alSalir);
      clearTimeout(temporizador.current);
      clearTimeout(reintento.current);
    };
  }, []);

  // Reintento manual (botón del indicador)
  const reintentarGuardado = () => {
    hayPendiente.current = true;
    volcar.current();
  };

  const club = datos.clubes.find((c) => c.id === datos.clubActivoId) || null;
  // Si se está editando un partido guardado de este club, la pizarra muestra esa edición (la pizarra en curso queda aparte)
  const edicion = datos.edicion && club && datos.edicion.clubId === club.id ? datos.edicion : null;
  const borrador = club ? (edicion ? edicion.borrador : datos.borradores[club.id] || borradorDesdeClub(club)) : null;
  const partidosClub = club ? datos.partidos.filter((p) => p.clubId === club.id) : [];
  const todasFormaciones = [...FORMACIONES, ...datos.formaciones]; // las de fábrica + las propias

  // ----- Clubes -----
  const cambiarClub = (id) => setDatosYa((prev) => ({ ...prev, clubActivoId: id }));

  // Crea un club o actualiza uno existente (misma id). Reinicia su pizarra.
  const guardarClub = (clubNuevo) =>
    setDatosYa((prev) => {
      const existe = prev.clubes.some((c) => c.id === clubNuevo.id);
      const clubes = existe
        ? prev.clubes.map((c) => (c.id === clubNuevo.id ? clubNuevo : c))
        : [...prev.clubes, clubNuevo];
      const { [clubNuevo.id]: _descartado, ...borradores } = prev.borradores;
      return { ...prev, clubes, clubActivoId: clubNuevo.id, borradores };
    });

  // Elimina un club con todo su historial
  const eliminarClub = (id) =>
    setDatosYa((prev) => {
      const clubes = prev.clubes.filter((c) => c.id !== id);
      const { [id]: _descartado, ...borradores } = prev.borradores;
      return {
        ...prev,
        clubes,
        borradores,
        partidos: prev.partidos.filter((p) => p.clubId !== id),
        clubActivoId: prev.clubActivoId === id ? clubes[0]?.id ?? null : prev.clubActivoId,
        edicion: prev.edicion?.clubId === id ? null : prev.edicion,
      };
    });

  // ----- Jugadores y directores técnicos del club activo -----
  const editarJugador = (jugadorId, parche) =>
    setDatosYa((prev) => ({
      ...prev,
      clubes: prev.clubes.map((c) =>
        c.id !== prev.clubActivoId
          ? c
          : { ...c, jugadores: c.jugadores.map((j) => (j.id === jugadorId ? { ...j, ...parche } : j)) }
      ),
    }));

  const editarDT = (dtId, parche) =>
    setDatosYa((prev) => ({
      ...prev,
      clubes: prev.clubes.map((c) =>
        c.id !== prev.clubActivoId ? c : { ...c, dts: c.dts.map((d) => (d.id === dtId ? { ...d, ...parche } : d)) }
      ),
    }));

  const agregarJugador = (jugador) => setDatosYa((prev) => conJugadorNuevo(prev, jugador));

  // Bloquea o habilita a un jugador (por lesión, sanción...): bloqueado no se puede valorar
  const bloquearJugador = (jugadorId, bloqueado, motivo) => setDatosYa((prev) => conBloqueo(prev, jugadorId, bloqueado, motivo));

  // ----- Pizarra en curso -----
  const actualizarBorrador = (parche) =>
    setDatos((prev) => {
      const c = prev.clubes.find((x) => x.id === prev.clubActivoId);
      if (!c) return prev;
      if (prev.edicion && prev.edicion.clubId === c.id) {
        return { ...prev, edicion: { ...prev.edicion, borrador: { ...prev.edicion.borrador, ...parche } } };
      }
      const actual = prev.borradores[c.id] || borradorDesdeClub(c);
      return { ...prev, borradores: { ...prev.borradores, [c.id]: { ...actual, ...parche } } };
    });

  // Un DT nuevo entra al club y queda elegido en la pizarra
  const agregarDT = (dt) => {
    setDatosYa((prev) => conDTNuevo(prev, dt));
    actualizarBorrador({ dtId: dt.id });
  };

  // Guarda la pizarra como partido valorado y la deja lista para el siguiente
  const guardarPartido = () =>
    setDatosYa((prev) => {
      const c = prev.clubes.find((x) => x.id === prev.clubActivoId);
      if (!c) return prev;
      const b = prev.borradores[c.id] || borradorDesdeClub(c);
      // El rival entra (o se actualiza) en la biblioteca; el partido guarda su enlace y el resultado
      const { rivales, rivalId } = conRivalGuardado(prev.rivales, b.rival, b.rivalEscudo);
      const numero = (v) => (v === "" || v == null ? null : Number(v));
      const partido = {
        id: uid(),
        clubId: c.id,
        fecha: b.fecha,
        temporada: temporadaDe(b.fecha),
        rival: rivales.find((r) => r.id === rivalId)?.nombre ?? b.rival.trim(), // con el nombre de la biblioteca, para que el historial sea coherente
        rivalId,
        golesFavor: numero(b.golesFavor),
        golesContra: numero(b.golesContra),
        competicion: (b.competicion ?? "").trim(), // solo una anotación
        dtId: b.dtId,
        dtNombre: c.dts?.find((d) => d.id === b.dtId)?.nombre ?? "", // se guarda el nombre por si el DT se quita luego
        formacion: b.formacion,
        titulares: b.titulares,
        suplentes: b.suplentes,
        notas: b.notas,
        jugadores: copiaDeJugadores(c, b.titulares, b.suplentes, b.notas), // el historial no depende de la plantilla actual
      };
      return {
        ...prev,
        rivales,
        partidos: [...prev.partidos, partido],
        borradores: {
          ...prev.borradores,
          [c.id]: { ...b, rival: "", rivalId: "", rivalEscudo: null, golesFavor: "", golesContra: "", fecha: "", competicion: "", notas: {} },
        },
      };
    });

  const eliminarPartido = (id) =>
    setDatosYa((prev) => ({
      ...prev,
      partidos: prev.partidos.filter((p) => p.id !== id),
      edicion: prev.edicion?.partidoId === id ? null : prev.edicion, // si se estaba editando ese partido, la edición se descarta
    }));

  // ----- Editar un partido guardado (en la pizarra, sin tocar la pizarra en curso) -----
  const iniciarEdicion = (partidoId) => setDatosYa((prev) => conEdicionIniciada(prev, partidoId));
  const cancelarEdicion = () => setDatosYa((prev) => ({ ...prev, edicion: null }));
  const guardarEdicion = () => setDatosYa((prev) => conPartidoEditado(prev));

  // ----- Biblioteca de rivales -----
  const renombrarRival = (id, nombre) => setDatosYa((prev) => conRivalRenombrado(prev, id, nombre));
  const cambiarImagenRival = (id, escudo) => setDatosYa((prev) => conRivalImagen(prev, id, escudo));
  const quitarRival = (id) => setDatosYa((prev) => conRivalQuitado(prev, id));

  // ----- Formaciones propias -----
  const agregarFormacion = (clave) =>
    setDatosYa((prev) =>
      FORMACIONES.includes(clave) || prev.formaciones.includes(clave) ? prev : { ...prev, formaciones: [...prev.formaciones, clave] }
    );
  // Quita la formación de la lista y devuelve a una formación normal lo que la usaba (ver sinFormacion)
  const quitarFormacion = (clave) => setDatosYa((prev) => sinFormacion(prev, clave));

  // ----- Respaldo -----
  const importarTodo = (nuevos) => setDatosYa(migrar(nuevos));
  const marcarRespaldo = () => setDatosYa((prev) => ({ ...prev, ultimoRespaldo: new Date().toISOString() }));

  if (errorCarga) throw errorCarga; // lo recoge el ErrorBoundary de main.jsx

  const valor = {
    cargado, datos, club, borrador, edicion, partidosClub, aviso, mostrarAviso: setAviso, estadoGuardado, reintentarGuardado,
    iniciarEdicion, cancelarEdicion, guardarEdicion, renombrarRival, cambiarImagenRival, quitarRival, todasFormaciones, formacionesPropias: datos.formaciones, rivales: datos.rivales,
    cambiarClub, guardarClub, eliminarClub, editarJugador, editarDT, agregarJugador, agregarDT, bloquearJugador,
    actualizarBorrador, guardarPartido, eliminarPartido, agregarFormacion, quitarFormacion, importarTodo, marcarRespaldo,
  };
  return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
