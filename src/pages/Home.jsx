import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDatos } from "../store.jsx";
import { MAX_CAMPO, COMPETICIONES_SUGERIDAS, FORMACION_DEFECTO, MOTIVOS_BLOQUEO, RESULTADO_OBLIGATORIO } from "../config.js";
import { posicionesDeFormacion, formatoNota, claveRival } from "../utils.js";
import { describirLineas, lineasDe } from "../formaciones.js";
import { crearImagen, descargarImagen, nombreArchivo, copiarImagen } from "../exportar.js";
import Pizarra from "../components/Pizarra.jsx";
import BarraClub from "../components/BarraClub.jsx";
import FotoEditable from "../components/FotoEditable.jsx";
import SinClub from "../components/SinClub.jsx";
import AgregarJugador from "../components/AgregarJugador.jsx";
import AgregarDT from "../components/AgregarDT.jsx";
import FormacionesModal from "../components/FormacionesModal.jsx";
import Candado from "../components/Candado.jsx";
import PestanaLateral from "../components/PestanaLateral.jsx";
import IconoMenu from "../components/IconoMenu.jsx";
import ListaRivales from "../components/ListaRivales.jsx";
import { usosDeRival } from "../datos.js";

// Panel de la derecha: datos del jugador (o DT) elegido, su nota y el bloqueo
function PanelJugador({ jugador, nota, alConfirmar, alCambiarFoto, alBloquear, sinBloqueo }) {
  const [valor, setValor] = useState(nota ?? "");
  const [motivo, setMotivo] = useState(null); // null = no se está bloqueando; si no, el motivo elegido

  function confirmar() {
    if (valor === "") return alConfirmar(undefined); // sin nota
    const n = Number(valor);
    if (isNaN(n) || n < 0 || n > 10) return;
    alConfirmar(Math.round(n * 10) / 10);
  }

  return (
    <div className="seleccionado">
      <div className="fila">
        {jugador.fuera ? (
          <div className="foto estatica"><span>{jugador.esDT ? "DT" : jugador.dorsal}</span></div>
        ) : (
          <FotoEditable src={jugador.foto} etiqueta={jugador.esDT ? "DT" : "Foto"} alCambiar={alCambiarFoto} />
        )}
        <div>
          <strong>{jugador.nombre} {jugador.apellido}</strong>
          <p className="suave">{jugador.esDT ? "Director técnico" : `#${jugador.dorsal} · ${jugador.posicion}`}</p>
          {jugador.fuera && <p className="suave">Ya no está en la plantilla del club.</p>}
        </div>
      </div>
      {jugador.notaExtra && <p className="suave">{jugador.notaExtra}</p>}

      {jugador.bloqueado ? (
        <>
          <p className="aviso-bloqueo">
            <Candado tam={14} /> Bloqueado{jugador.motivoBloqueo ? ` · ${jugador.motivoBloqueo}` : ""}. No se puede valorar.
          </p>
          <button className="boton ancho" onClick={() => alBloquear(false)}>Habilitar jugador</button>
        </>
      ) : (
        <>
          <label>
            Valoración personal (0 a 10)
            <input type="number" min="0" max="10" step="0.5" value={valor} onChange={(e) => setValor(e.target.value)} />
          </label>
          <p className="suave">Sin nota no cuenta como 0.</p>
          <button className="boton primario ancho" onClick={confirmar}>Confirmar valoración</button>

          {!jugador.esDT && !sinBloqueo &&
            (motivo === null ? (
              <button className="boton chico" onClick={() => setMotivo(MOTIVOS_BLOQUEO[0])}>Bloquear jugador</button>
            ) : (
              <div className="bloqueo-opciones">
                <label>Motivo del bloqueo
                  <select value={motivo} onChange={(e) => setMotivo(e.target.value)}>
                    {MOTIVOS_BLOQUEO.map((m) => <option key={m}>{m}</option>)}
                  </select>
                </label>
                <div className="acciones">
                  <button className="boton chico primario" onClick={() => alBloquear(true, motivo)}>Bloquear</button>
                  <button className="boton chico" onClick={() => setMotivo(null)}>Cancelar</button>
                </div>
              </div>
            ))}
        </>
      )}
    </div>
  );
}

// El panel de formación recuerda si lo dejaste abierto o cerrado (por defecto, cerrado)
const CLAVE_PANEL = "panel-formacion";
function leerPanel() {
  try {
    return localStorage.getItem(CLAVE_PANEL) === "1";
  } catch {
    return false;
  }
}

export default function Home() {
  const {
    datos, club, borrador, partidosClub, todasFormaciones, formacionesPropias, rivales,
    actualizarBorrador, guardarPartido, editarJugador, editarDT, agregarJugador, agregarDT, agregarFormacion, quitarFormacion, bloquearJugador, edicion, guardarEdicion, cancelarEdicion, mostrarAviso,
  } = useDatos();
  const navigate = useNavigate();
  const [seleccion, setSeleccion] = useState(null);
  const [mensaje, setMensaje] = useState("");
  const [listaRivales, setListaRivales] = useState(false); // lista desplegable de rivales ya cargados
  const [ventana, setVentana] = useState(null); // "jugador" | "dt" | "formacion" | null
  const [completa, setCompleta] = useState(false); // modo pantalla completa
  const [panelAbierto, setPanelAbierto] = useState(leerPanel); // panel de formación (pestaña lateral)

  // ----- Pantalla completa: oculta lo demás y, si el navegador deja, usa su pantalla completa -----
  function entrarCompleta() {
    setCompleta(true);
    Promise.resolve(document.documentElement.requestFullscreen?.()).catch(() => {});
  }
  function salirCompleta() {
    setCompleta(false);
    if (document.fullscreenElement) Promise.resolve(document.exitFullscreen?.()).catch(() => {});
  }
  useEffect(() => {
    if (!completa) return;
    const alTeclear = (e) => e.key === "Escape" && salirCompleta();
    // Si el navegador sale de su pantalla completa (por ejemplo con Esc), salimos también
    const alCambiarPantalla = () => !document.fullscreenElement && setCompleta(false);
    window.addEventListener("keydown", alTeclear);
    document.addEventListener("fullscreenchange", alCambiarPantalla);
    return () => {
      window.removeEventListener("keydown", alTeclear);
      document.removeEventListener("fullscreenchange", alCambiarPantalla);
    };
  }, [completa]);
  // Recordar si el panel quedó abierto o cerrado
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_PANEL, panelAbierto ? "1" : "0");
    } catch {
      /* sin almacenamiento: no pasa nada */
    }
  }, [panelAbierto]);
  // Si se abandona la pantalla estando en pantalla completa, se sale de ella
  useEffect(() => () => {
    if (document.fullscreenElement) Promise.resolve(document.exitFullscreen?.()).catch(() => {});
  }, []);

  // El globo de rivales se cierra al tocar o pulsar en cualquier sitio de fuera
  useEffect(() => {
    if (!listaRivales) return;
    const alTocarFuera = (e) => {
      if (!e.target.closest(".lista-rivales, .entrada-con-flecha")) setListaRivales(false);
    };
    document.addEventListener("pointerdown", alTocarFuera);
    return () => document.removeEventListener("pointerdown", alTocarFuera);
  }, [listaRivales]);

  if (!club) return <SinClub />;

  const enEdicion = !!edicion; // se está corrigiendo un partido ya guardado
  // Al editar un partido pasado: el bloqueo (que es un estado actual) no cuenta, y un jugador que ya no está
  // en la plantilla se toma de la copia que guardó el partido.
  const obtener = (id) => {
    const j = club.jugadores.find((x) => x.id === id);
    if (!enEdicion) return j;
    if (j) return { ...j, bloqueado: false };
    const copia = edicion.jugadores?.[id];
    return copia ? { id, ...copia, foto: null, notaExtra: "", bloqueado: false, fuera: true } : undefined;
  };
  const dtClub = club.dts?.find((d) => d.id === borrador.dtId) ?? null;
  const dt = dtClub ?? (enEdicion && borrador.dtId && edicion.dtNombre ? { id: borrador.dtId, nombre: edicion.dtNombre, foto: null, fuera: true } : null);
  const opcionesDT = dt && !dtClub ? [...(club.dts ?? []), dt] : club.dts ?? []; // incluye al DT del partido aunque ya no esté en el club
  // El DT se trata como un jugador más a la hora de elegirlo y valorarlo
  const fichaDT = dt && { id: dt.id, nombre: dt.nombre, apellido: "", dorsal: "DT", posicion: "DT", foto: dt.foto, notaExtra: "", esDT: true, fuera: !!dt.fuera };
  // Imagen del partido: al editar se incluye la copia de jugadores del partido (y no se dibujan candados)
  const partidoParaImagen = enEdicion ? { ...borrador, id: edicion.partidoId, jugadores: edicion.jugadores, dtNombre: edicion.dtNombre } : borrador;
  const elegido = seleccion ? obtener(seleccion) ?? (fichaDT && seleccion === fichaDT.id ? fichaDT : null) : null;
  const notaDT = dt ? borrador.notas[dt.id] : null;

  // Competiciones sugeridas: las de fábrica más las que ya usaste
  const competiciones = [...new Set([...COMPETICIONES_SUGERIDAS, ...partidosClub.map((p) => p.competicion).filter(Boolean)])];
  // Si la formación de la pizarra ya no está en la lista (se quitó), se sigue mostrando
  const opcionesFormacion = todasFormaciones.includes(borrador.formacion) ? todasFormaciones : [...todasFormaciones, borrador.formacion];

  // La formación solo recoloca a los jugadores del campo; después se pueden arrastrar
  function cambiarFormacion(formacion) {
    const pos = posicionesDeFormacion(formacion);
    actualizarBorrador({
      formacion,
      titulares: borrador.titulares.map((t, i) => (pos[i] ? { ...t, x: pos[i].x, y: pos[i].y } : t)),
    });
  }

  // Quita una formación propia. Si la pizarra la está usando, vuelve a la formación habitual del club.
  function quitarFormacionPropia(clave) {
    const vuelta = club.formacion !== clave ? club.formacion : FORMACION_DEFECTO;
    const enUso = borrador.formacion === clave;
    if (enUso && !confirm(`«${clave}» está en uso en esta pizarra. Volverá a ${vuelta} y los jugadores se recolocarán. Los partidos ya guardados conservan su formación. ¿Quitarla?`)) return;
    quitarFormacion(clave);
    setMensaje(enUso ? `Formación ${clave} quitada. La pizarra volvió a ${vuelta}.` : `Formación ${clave} quitada de la lista.`);
  }

  // Escribir el nombre del rival: si ya se usó antes se enlaza con la biblioteca y aparece su imagen;
  // si estaba enlazado a otro rival, la imagen anterior se quita; si no, se conserva la que se haya cargado a mano.
  function cambiarRival(nombre) {
    const clave = claveRival(nombre);
    const conocido = clave ? rivales.find((r) => claveRival(r.nombre) === clave) : null;
    // Si el rival no tiene imagen: se conserva la que se cargó a mano, pero no la de OTRO rival de la biblioteca
    const imagenDeOtro = borrador.rivalId && borrador.rivalId !== conocido?.id;
    if (conocido) actualizarBorrador({ rival: nombre, rivalId: conocido.id, rivalEscudo: conocido.escudo ?? (imagenDeOtro ? null : borrador.rivalEscudo) ?? null });
    else if (borrador.rivalId) actualizarBorrador({ rival: nombre, rivalId: "", rivalEscudo: null });
    else actualizarBorrador({ rival: nombre });
  }

  // Elegir un rival de la lista desplegable: queda enlazado con la biblioteca (nombre e imagen) y la lista se pliega
  function elegirRival(r) {
    cambiarRival(r.nombre);
    setListaRivales(false);
  }

  function cambiarDT(nuevoId) {
    const notas = { ...borrador.notas };
    delete notas[borrador.dtId]; // la nota del DT anterior no pasa al nuevo
    actualizarBorrador({ dtId: nuevoId, notas });
    setSeleccion(null);
  }

  function confirmarNota(id, nota) {
    if (obtener(id)?.bloqueado) return; // un jugador bloqueado no se puede valorar
    const notas = { ...borrador.notas };
    if (nota === undefined) delete notas[id];
    else notas[id] = nota;
    actualizarBorrador({ notas });
  }

  // Bloquear o habilitar a un jugador (lesión, sanción...)
  function alBloquear(j, bloqueado, motivo) {
    bloquearJugador(j.id, bloqueado, motivo);
    setMensaje(bloqueado ? `${j.nombre} ${j.apellido} bloqueado (${motivo}). No se puede valorar hasta habilitarlo.` : `${j.nombre} ${j.apellido} habilitado.`);
  }

  // ----- Exportar y copiar la imagen -----
  async function exportar() {
    try {
      descargarImagen(await crearImagen({ club, partido: partidoParaImagen }), nombreArchivo(club, borrador));
      setMensaje("Imagen exportada. Revisa tu carpeta de descargas.");
    } catch {
      setMensaje("No se pudo generar la imagen.");
    }
  }
  async function copiar() {
    try {
      await copiarImagen(crearImagen({ club, partido: partidoParaImagen }));
      setMensaje("Imagen copiada. Pégala con Ctrl+V donde quieras.");
    } catch {
      setMensaje("Tu navegador no permitió copiar la imagen. Usa Exportar imagen para descargarla.");
    }
  }

  // ----- Ventanas -----
  function alAgregarJugador(jugador) {
    agregarJugador(jugador);
    setSeleccion(jugador.id);
    setPanelAbierto(true); // para poder valorarlo enseguida
    setVentana(null);
    setMensaje(`${jugador.nombre} ${jugador.apellido} agregado al banquillo.`);
  }
  function alAgregarDT(nuevo) {
    agregarDT(nuevo);
    setSeleccion(nuevo.id);
    setPanelAbierto(true);
    setVentana(null);
    setMensaje(`${nuevo.nombre} agregado como director técnico de esta pizarra.`);
  }
  function alAgregarFormacion(clave) {
    agregarFormacion(clave);
    cambiarFormacion(clave);
    setVentana(null);
    setMensaje(`Formación ${clave} añadida y aplicada a esta pizarra.`);
  }

  // Tocar un jugador abre el panel para valorarlo. En el móvil, además, se desplaza la página para que
  // la hoja (que sube desde abajo) no tape al jugador tocado.
  function alTocarJugador() {
    setPanelAbierto(true);
    if (!window.matchMedia("(max-width: 700px)").matches) return;
    setTimeout(() => {
      const ficha = document.querySelector(".jugador.elegido:not(.fantasma)");
      const hoja = document.querySelector(".panel-envoltorio");
      if (!ficha || !hoja) return;
      const r = ficha.getBoundingClientRect();
      const arribaDeLaHoja = window.innerHeight - hoja.offsetHeight; // dónde empieza la hoja en la pantalla
      if (r.bottom + 12 > arribaDeLaHoja) window.scrollBy({ top: r.bottom + 12 - arribaDeLaHoja, behavior: "smooth" });
      else if (r.top < 8) window.scrollBy({ top: r.top - 8, behavior: "smooth" });
    }, 120);
  }

  function salirDeLaEdicion() {
    if (!confirm("¿Salir sin guardar los cambios de este partido?")) return;
    cancelarEdicion();
    navigate("/anteriores");
  }

  function guardar() {
    const faltan = [];
    if (!borrador.dtId) faltan.push("director técnico");
    if (!borrador.rival.trim()) faltan.push("equipo rival");
    if (!borrador.fecha) faltan.push("fecha del partido");
    if (RESULTADO_OBLIGATORIO && (borrador.golesFavor ?? "") === "") faltan.push("resultado");
    if (faltan.length) return setMensaje(`Falta completar: ${faltan.join(", ")}.`);
    if (((borrador.golesFavor ?? "") === "") !== ((borrador.golesContra ?? "") === "")) return setMensaje("Completa los dos lados del resultado o deja ambos vacíos.");
    if (enEdicion) {
      guardarEdicion(); // el partido se actualiza en su mismo lugar del historial
      mostrarAviso("Partido actualizado. Los cambios ya están en Plantillas anteriores.");
      navigate("/anteriores");
      return;
    }
    guardarPartido();
    setSeleccion(null);
    setMensaje("Pizarra guardada. Puedes verla en Plantillas anteriores.");
  }

  return (
    <div className={completa ? "home completa" : "home"}>
      {completa && (
        <div className="barra-completa">
          <div className="acciones">
            <button className="boton chico" onClick={copiar}>Copiar imagen</button>
            <button className="boton chico" onClick={exportar}>Exportar imagen</button>
            <button className="boton chico primario" onClick={salirCompleta}>Salir de pantalla completa (Esc)</button>
          </div>
        </div>
      )}

      <div className="titulo-fila oculto-completa">
        <div>
          <h1>{enEdicion ? "Editar partido" : "Valora a tu equipo por tu cuenta"}</h1>
          <p className="suave">{enEdicion ? "Corrige lo que necesites con las mismas herramientas de la pizarra." : "Lleva una valoración propia de tu equipo según lo que viste en el partido."}</p>
        </div>
        <div className="acciones">
          <button className="boton" onClick={copiar}>Copiar imagen</button>
          <button className="boton" onClick={exportar}>Exportar imagen</button>
          {enEdicion && <button className="boton" onClick={salirDeLaEdicion}>Cancelar edición</button>}
          <button className="boton primario" onClick={guardar}>{enEdicion ? "Guardar cambios" : "Guardar pizarra"}</button>
        </div>
      </div>
      {enEdicion && (
        <div className="banner-edicion oculto-completa">
          <span>
            <b>Editando un partido guardado</b> · vs {borrador.rival || "…"} · {borrador.fecha || "sin fecha"}. Los cambios no se guardan hasta que pulses «Guardar cambios»; tu pizarra en curso no se toca.
          </span>
        </div>
      )}
      {mensaje && <p className="mensaje">{mensaje}</p>}

      <div className={`rejilla rejilla-panel ${panelAbierto ? "con-panel" : "sin-panel"}`}>
        <section className="tarjeta">
          <div className="datos-superiores oculto-completa">
            {/* Director técnico */}
            <div className="tarjeta-registro bloque-dt">
              <div className="registro-titulo">
                <strong>Director técnico</strong>
                <span className="etiqueta-registro">Datos de registro</span>
              </div>
              <div className="registro-cuerpo">
                {dt ? (
                  <>
                    {dt.fuera ? (
                      <div className="foto estatica"><span>DT</span></div>
                    ) : (
                      <FotoEditable src={dt.foto} etiqueta="DT" alCambiar={(foto) => editarDT(dt.id, { foto })} />
                    )}
                    <button className={`dt-info ${seleccion === dt.id ? "elegido" : ""}`} onClick={() => { setSeleccion(dt.id); setPanelAbierto(true); }} title="Toca para valorar al director técnico">
                      <strong>{dt.nombre}</strong>
                      <small>{dt.fuera ? "Director técnico · ya no está en la plantilla" : "Director técnico"}</small>
                    </button>
                    <span className="nota-dt">{notaDT != null ? `${formatoNota(notaDT)}/10` : "—/10"}</span>
                    {opcionesDT.length > 1 && (
                      <select value={dt.id} onChange={(e) => cambiarDT(e.target.value)} aria-label="Director técnico del partido">
                        {opcionesDT.map((d) => <option key={d.id} value={d.id}>{d.nombre}</option>)}
                      </select>
                    )}
                  </>
                ) : (
                  <span className="suave">Todavía no hay director técnico cargado.</span>
                )}
                <button className="boton chico" onClick={() => setVentana("dt")}>+ Director técnico</button>
              </div>
              <p className="suave pie-registro">{dt ? "Toca al director técnico para valorarlo." : "Requerido para guardar la valoración."}</p>
            </div>

            {/* Equipo rival */}
            <div className="tarjeta-registro datos-partido">
              <div className="registro-titulo">
                <strong>Equipo rival</strong>
                <span className="etiqueta-registro">Datos de registro</span>
              </div>
              <div className="registro-cuerpo">
                <FotoEditable src={borrador.rivalEscudo} etiqueta="Escudo" max={200} tipo="image/png" className="contenida" alCambiar={(foto) => actualizarBorrador({ rivalEscudo: foto })} />
                <div className="crece entrada-con-flecha" onKeyDown={(e) => e.key === "Escape" && setListaRivales(false)}>
                  <input list="rivales" value={borrador.rival} onChange={(e) => cambiarRival(e.target.value)} placeholder="Nombre del rival" aria-label="Nombre del rival" />
                  <button
                    type="button"
                    className={`flecha-lista ${listaRivales ? "abierta" : ""}`}
                    aria-expanded={listaRivales}
                    aria-controls="lista-rivales"
                    aria-label={listaRivales ? "Ocultar los rivales ya cargados" : "Elegir entre los rivales ya cargados"}
                    title="Elegir un rival ya cargado"
                    onClick={() => setListaRivales(!listaRivales)}
                  />
                </div>
                <ListaRivales id="lista-rivales" abierta={listaRivales} rivales={rivales} usosDe={(id) => usosDeRival(datos, id)} rivalActual={borrador.rival} alElegir={elegirRival} alCerrar={() => setListaRivales(false)} />
                <datalist id="rivales">{rivales.map((r) => <option key={r.id} value={r.nombre} />)}</datalist>
                <input type="date" value={borrador.fecha} onChange={(e) => actualizarBorrador({ fecha: e.target.value })} aria-label="Fecha del partido" />
              </div>
              <div className="registro-cuerpo rival-extra">
                <label className="crece">Competición (opcional)
                  <input list="competiciones" value={borrador.competicion ?? ""} onChange={(e) => actualizarBorrador({ competicion: e.target.value })} placeholder="Liga, Copa, Amistoso…" />
                  <datalist id="competiciones">{competiciones.map((c) => <option key={c} value={c} />)}</datalist>
                </label>
              </div>
            </div>

            {/* Marcador: un tercer bloque, centrado, con el ancho de las dos tarjetas */}
            <div className="bloque-marcador" title="Opcional: si lo anotas, completa los dos lados">
              <div className="resultado" role="group" aria-label="Resultado del partido">
                <span className="suave">Resultado</span>
                <span className="resultado-nombre">{club.nombre}</span>
                <input type="number" min="0" max="99" inputMode="numeric" aria-label={`Goles de ${club.nombre}`} value={borrador.golesFavor ?? ""} onChange={(e) => actualizarBorrador({ golesFavor: e.target.value })} />
                <b>–</b>
                <input type="number" min="0" max="99" inputMode="numeric" aria-label="Goles del rival" value={borrador.golesContra ?? ""} onChange={(e) => actualizarBorrador({ golesContra: e.target.value })} />
                <span className="resultado-nombre">{borrador.rival.trim() || "Rival"}</span>
              </div>
            </div>
          </div>

          <div className="barra-pizarra oculto-completa">
            <button className="boton chico" onClick={() => setVentana("jugador")}>+ Agregar jugador</button>
            <span className="suave">Formación {borrador.formacion}</span>
            {!completa && <button className="boton chico" onClick={entrarCompleta}>⛶ Pantalla completa</button>}
          </div>

          <Pizarra
            borrador={borrador}
            obtener={obtener}
            seleccion={seleccion}
            alSeleccionar={setSeleccion}
            alTocar={alTocarJugador} // tocar un jugador abre el panel para valorarlo
            alCambiar={actualizarBorrador}
            alAviso={setMensaje}
          />

          <div className="oculto-completa"><BarraClub /></div>
        </section>

        {/* El envoltorio es lo que se abre y se cierra (con animación); el panel por dentro mantiene siempre su ancho */}
        <div className="panel-envoltorio oculto-completa" aria-hidden={!panelAbierto}>
        <aside id="panel-formacion" className="tarjeta lateral">
          <div className="panel-cabecera">
            <h3>Formación</h3>
            <button type="button" className="cerrar-panel" onClick={() => setPanelAbierto(false)} aria-label="Ocultar el panel de formación" title="Ocultar el panel de formación">
              <span className="icono-escritorio"><IconoMenu /></span>
              <span className="icono-movil"><IconoMenu cerrar /></span>
            </button>
          </div>
          <div className="bloque-formacion">
            <select value={borrador.formacion} onChange={(e) => cambiarFormacion(e.target.value)}>
              {opcionesFormacion.map((f) => <option key={f}>{f}</option>)}
            </select>
            <p className="suave">{describirLineas(lineasDe(borrador.formacion))}</p>
            <div className="acciones">
              <button className="boton chico" onClick={() => setVentana("formacion")}>+ Añadir formación</button>
              {formacionesPropias.includes(borrador.formacion) && !enEdicion && (
                <button className="boton chico" onClick={() => quitarFormacionPropia(borrador.formacion)}>Quitar esta formación</button>
              )}
            </div>
          </div>

          <div className="bloque-campo oculto-completa">
            <h3 className="oculto-completa">En el campo ({borrador.titulares.length} / {MAX_CAMPO})</h3>
            <ul className="lista-jugadores oculto-completa">
              {borrador.titulares.map((t) => {
                const j = obtener(t.id);
                if (!j) return null;
                return (
                  <li key={t.id} className={seleccion === t.id ? "elegido" : ""} onClick={() => setSeleccion(t.id)}>
                    <b>{j.dorsal}</b>
                    <span>{j.nombre} {j.apellido}</span>
                    <small>{j.bloqueado && <Candado tam={12} />} {j.posicion}</small>
                  </li>
                );
              })}
            </ul>
          </div>

          <div className="bloque-seleccionado">
            <h3>Seleccionado</h3>
            {elegido ? (
              <PanelJugador
                key={elegido.id}
                jugador={elegido}
                nota={borrador.notas[elegido.id]}
                alConfirmar={(n) => confirmarNota(elegido.id, n)}
                alCambiarFoto={(foto) => (elegido.esDT ? editarDT(elegido.id, { foto }) : editarJugador(elegido.id, { foto }))}
                alBloquear={(bloqueado, motivo) => alBloquear(elegido, bloqueado, motivo)}
                sinBloqueo={enEdicion}
              />
            ) : (
              <p className="suave">Toca un jugador del campo o del banquillo, o al director técnico, para valorarlo.</p>
            )}
          </div>
        </aside>
        </div>

        <PestanaLateral abierto={panelAbierto} alAlternar={() => setPanelAbierto(!panelAbierto)} controla="panel-formacion" className="oculto-completa" />
      </div>

      {ventana === "jugador" && <AgregarJugador club={club} alGuardar={alAgregarJugador} alCerrar={() => setVentana(null)} />}
      {ventana === "dt" && <AgregarDT club={club} alGuardar={alAgregarDT} alCerrar={() => setVentana(null)} />}
      {ventana === "formacion" && (
        <FormacionesModal
          existentes={todasFormaciones}
          propias={formacionesPropias}
          alAgregar={alAgregarFormacion}
          alQuitar={quitarFormacionPropia}
          alCerrar={() => setVentana(null)}
        />
      )}
    </div>
  );
}
