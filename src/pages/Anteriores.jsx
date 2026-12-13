import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDatos } from "../store.jsx";
import { mediaPartido, mediaClub, rankingJugadores, rankingDT, fichaEnPartido, resultadoDe, registroGEP } from "../stats.js";
import { escudoDeRival, usosDeRival } from "../datos.js";
import { formatoNota } from "../utils.js";
import { crearImagen, descargarImagen, nombreArchivo, copiarImagen } from "../exportar.js";
import SinClub from "../components/SinClub.jsx";
import RivalesModal from "../components/RivalesModal.jsx";
import Cruce from "../components/Cruce.jsx";

export default function Anteriores() {
  const { datos, club, partidosClub, eliminarPartido, iniciarEdicion, cancelarEdicion, renombrarRival, cambiarImagenRival, quitarRival } = useDatos();
  const navigate = useNavigate();
  const [verRivales, setVerRivales] = useState(false); // ventana de la biblioteca de rivales
  const [temporada, setTemporada] = useState("todas");
  const [abierto, setAbierto] = useState(null);
  const [mensaje, setMensaje] = useState("");

  if (!club) return <SinClub />;

  const edicionPendiente = datos.edicion && datos.edicion.clubId === club.id ? datos.edicion : null;
  const temporadas = [...new Set(partidosClub.map((p) => p.temporada))].sort().reverse();
  const lista = partidosClub
    .filter((p) => temporada === "todas" || p.temporada === temporada)
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
  const ranking = rankingJugadores(lista, club);
  const rankingDirectores = rankingDT(lista, club);
  const registro = registroGEP(lista); // ganados, empatados y perdidos
  // Nombre de un jugador en un partido; si ya no está en la plantilla se indica
  const nombreDe = (p, id) => {
    const j = fichaEnPartido(club, p, id);
    if (!j) return "Jugador eliminado"; // partidos guardados antes de que el historial guardara sus jugadores
    const fuera = !club.jugadores.some((x) => x.id === id);
    return `${j.nombre} ${j.apellido}${fuera ? " (fuera de la plantilla)" : ""}`;
  };

  // Editar un partido guardado: se abre en la pizarra. La pizarra en curso no se toca.
  function editar(p) {
    if (datos.edicion?.partidoId === p.id) return navigate("/"); // ya se estaba editando: se continúa donde se dejó
    if (datos.edicion && !confirm("Ya tienes otro partido en edición sin guardar. Si sigues, esos cambios se descartan. ¿Continuar?")) return;
    iniciarEdicion(p.id);
    navigate("/");
  }

  // Exporta un partido guardado como imagen PNG
  async function exportar(p) {
    try {
      descargarImagen(await crearImagen({ club, partido: p, rivalEscudo: escudoDeRival(datos.rivales, p) }), nombreArchivo(club, p));
    } catch {
      alert("No se pudo generar la imagen.");
    }
  }

  // Copia la imagen de un partido guardado al portapapeles
  async function copiar(p) {
    try {
      await copiarImagen(crearImagen({ club, partido: p, rivalEscudo: escudoDeRival(datos.rivales, p) }));
      setMensaje("Imagen copiada. Pégala con Ctrl+V donde quieras.");
    } catch {
      setMensaje("Tu navegador no permitió copiar la imagen. Usa Exportar imagen para descargarla.");
    }
  }

  return (
    <>
      <div className="titulo-fila">
        <div>
          <h1>Plantillas anteriores de {club.nombre}</h1>
          <p className="suave">{lista.length} partidos · media {formatoNota(mediaClub(lista))}{registro.total > 0 ? ` · ${registro.g} G · ${registro.e} E · ${registro.p} P` : ""}</p>
        </div>
        <div className="acciones">
        <button className="boton" onClick={() => setVerRivales(true)}>Gestionar rivales</button>
        <select value={temporada} onChange={(e) => setTemporada(e.target.value)}>
          <option value="todas">Todas las temporadas</option>
          {temporadas.map((t) => <option key={t} value={t}>Temporada {t}</option>)}
        </select>
        </div>
      </div>

      {edicionPendiente && (
        <div className="banner-edicion">
          <span><b>Tienes un partido en edición sin guardar</b> · vs {edicionPendiente.borrador.rival || "…"} · {edicionPendiente.borrador.fecha || "sin fecha"}.</span>
          <span className="acciones">
            <button className="boton chico primario" onClick={() => navigate("/")}>Continuar</button>
            <button className="boton chico" onClick={() => confirm("¿Descartar los cambios de ese partido?") && cancelarEdicion()}>Descartar</button>
          </span>
        </div>
      )}

      {mensaje && <p className="mensaje">{mensaje}</p>}

      {lista.length === 0 ? (
        <div className="tarjeta vacio"><p>Todavía no guardaste ninguna pizarra. Valora un partido en la pantalla principal y pulsa Guardar pizarra.</p></div>
      ) : (
        <div className="rejilla">
          <section className="tarjeta lista-partidos">
            <h3>Partidos</h3>
            {lista.map((p) => (
              <div key={p.id} className="partido">
                <button className="partido-cabecera" onClick={() => setAbierto(abierto === p.id ? null : p.id)}>
                  <span>{p.fecha}</span>
                  <Cruce club={club} rival={p.rival} escudoRival={escudoDeRival(datos.rivales, p)} golesFavor={p.golesFavor} golesContra={p.golesContra} />
                  <span className="competicion-col">{p.competicion && <small className="etiqueta">{p.competicion}</small>}</span>
                  <small>{p.formacion}</small>
                  <b>{formatoNota(mediaPartido(p))}</b>
                </button>
                {abierto === p.id && (
                  <div className="partido-detalle">
                    {resultadoDe(p) && <p className="suave">Resultado: {club.nombre} {p.golesFavor} - {p.golesContra} {p.rival}</p>}
                    <p className="suave">
                      {p.formacion} · DT: {p.dtNombre || "—"}{p.notas[p.dtId] != null ? ` (${formatoNota(p.notas[p.dtId])})` : ""} · Temporada {p.temporada}
                      {p.competicion ? ` · ${p.competicion}` : ""}
                    </p>
                    <ul>
                      {[...p.titulares.map((t) => t.id), ...p.suplentes]
                        .filter((id) => p.notas[id] != null)
                        .map((id) => <li key={id}><span>{nombreDe(p, id)}</span><b>{formatoNota(p.notas[id])}</b></li>)}
                    </ul>
                    <div className="acciones">
                      <button className="boton chico primario" onClick={() => editar(p)}>Editar partido</button>
                      <button className="boton chico" onClick={() => copiar(p)}>Copiar imagen</button>
                      <button className="boton chico" onClick={() => exportar(p)}>Exportar imagen</button>
                      <button className="boton chico" onClick={() => confirm("¿Eliminar este partido?") && eliminarPartido(p.id)}>Eliminar partido</button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>

          <aside className="tarjeta lateral">
            <h3>Ranking de jugadores</h3>
            {ranking.length === 0 ? (
              <p className="suave">Ningún jugador tiene nota todavía.</p>
            ) : (
              <ul className="lista-jugadores">
                {ranking.map((r) => (
                  <li key={r.jugador.id}>
                    <b>{r.jugador.dorsal}</b>
                    <span>{r.jugador.nombre} {r.jugador.apellido}{r.fuera ? " (fuera de la plantilla)" : ""}</span>
                    <small>{r.partidos} part. · {formatoNota(r.media)}</small>
                  </li>
                ))}
              </ul>
            )}

            <h3>Directores técnicos</h3>
            {rankingDirectores.length === 0 ? (
              <p className="suave">Ningún director técnico tiene datos todavía.</p>
            ) : (
              <ul className="lista-jugadores">
                {rankingDirectores.map((d) => (
                  <li key={d.id}>
                    <b>DT</b>
                    <span>{d.nombre}</span>
                    <small>{d.dirigidos} part. · {formatoNota(d.media)}</small>
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      )}
      {verRivales && (
        <RivalesModal
          rivales={datos.rivales}
          usosDe={(id) => usosDeRival(datos, id)}
          alRenombrar={renombrarRival}
          alImagen={cambiarImagenRival}
          alQuitar={quitarRival}
          alCerrar={() => setVerRivales(false)}
        />
      )}
    </>
  );
}
