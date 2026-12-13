import { useState } from "react";
import { useDatos } from "../store.jsx";
import { mediaPartido, resumenPartido, cambiosEntrePartidos } from "../stats.js";
import { formatoNota } from "../utils.js";
import { escudoDeRival } from "../datos.js";
import Cruce from "../components/Cruce.jsx";

// +0.4 / −0.4 / "—"
const formatoDif = (n) => (n == null ? "—" : `${n > 0 ? "+" : ""}${Math.round(n * 10) / 10}`);
const claseDif = (n) => (n > 0 ? "sube" : n < 0 ? "baja" : "");

// Una de las dos plantillas comparadas
function Columna({ titulo, partido, club, escudoRival }) {
  const r = resumenPartido(partido, club);
  return (
    <section className="tarjeta">
      <h3>{titulo}</h3>
      <h2 className="titulo-cruce"><Cruce club={club} rival={partido.rival} escudoRival={escudoRival} golesFavor={partido.golesFavor} golesContra={partido.golesContra} grande /></h2>
      <p className="suave">{partido.fecha} · {partido.formacion} · DT: {partido.dtNombre || "—"}{partido.competicion ? ` · ${partido.competicion}` : ""}</p>
      <div className="cifras">
        <div><small>Media</small><b>{formatoNota(r.media)}</b></div>
        <div><small>Valorados</small><b>{r.valorados}</b></div>
      </div>
      <ul className="lista-jugadores">
        {r.filas.map((f) => (
          <li key={f.id}>
            <b>{f.jugador.dorsal}</b>
            <span>{f.jugador.nombre} {f.jugador.apellido}{club?.jugadores.some((x) => x.id === f.id) ? "" : " (fuera de la plantilla)"}</span>
            <small>{formatoNota(f.nota)}</small>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Comparar() {
  const { datos, club } = useDatos();
  const partidos = [...datos.partidos].sort((a, b) => b.fecha.localeCompare(a.fecha));
  const clubDe = (id) => datos.clubes.find((c) => c.id === id);

  // Al entrar: A = el penúltimo partido del club activo y B = el último, para ver si mejoró
  const delClub = partidos.filter((p) => p.clubId === club?.id);
  const [idA, setIdA] = useState(delClub[1]?.id ?? "");
  const [idB, setIdB] = useState(delClub[0]?.id ?? "");

  if (partidos.length < 2) {
    return (
      <div className="tarjeta vacio">
        <h2>Aún no hay con qué comparar</h2>
        <p>Guarda al menos dos pizarras (de un mismo club o de clubes distintos) para compararlas.</p>
      </div>
    );
  }

  const A = partidos.find((p) => p.id === idA);
  const B = partidos.find((p) => p.id === idB);
  const listo = A && B && A.id !== B.id;
  const mismoClub = listo && A.clubId === B.clubId;
  const etiqueta = (p) => `${clubDe(p.clubId)?.nombre ?? "Club eliminado"} vs ${p.rival} · ${p.fecha} · ${formatoNota(mediaPartido(p))}`;
  const cambios = mismoClub ? cambiosEntrePartidos(A, B, clubDe(A.clubId)) : [];
  const difMedia = listo ? mediaPartido(B) - mediaPartido(A) : null;

  const selector = (valor, cambiar, nombre) => (
    <label>{nombre}
      <select value={valor} onChange={(e) => cambiar(e.target.value)}>
        <option value="">Elige un partido…</option>
        {partidos.map((p) => <option key={p.id} value={p.id}>{etiqueta(p)}</option>)}
      </select>
    </label>
  );

  return (
    <>
      <div className="titulo-fila">
        <div>
          <h1>Comparar plantillas</h1>
          <p className="suave">Elige dos partidos guardados, del mismo club o de clubes distintos.</p>
        </div>
      </div>

      <section className="tarjeta">
        <div className="selectores">
          {selector(idA, setIdA, "Plantilla A")}
          {selector(idB, setIdB, "Plantilla B")}
        </div>
        {A && B && A.id === B.id && <p className="suave">Elige dos partidos distintos.</p>}
        {listo && (
          <p className="diferencia">
            Diferencia de media (B − A): <b className={claseDif(difMedia)}>{formatoDif(difMedia)}</b>
          </p>
        )}
      </section>

      {listo && (
        <>
          <div className="comparacion">
            <Columna titulo="Plantilla A" partido={A} club={clubDe(A.clubId)} escudoRival={escudoDeRival(datos.rivales, A)} />
            <Columna titulo="Plantilla B" partido={B} club={clubDe(B.clubId)} escudoRival={escudoDeRival(datos.rivales, B)} />
          </div>

          {mismoClub && (
            <section className="tarjeta">
              <h3>Cambio por jugador (de A a B)</h3>
              {cambios.length === 0 ? (
                <p className="suave">Ningún jugador fue valorado en los dos partidos.</p>
              ) : (
                <table className="tabla-cambios">
                  <thead><tr><th>Jugador</th><th>A</th><th>B</th><th>Cambio</th></tr></thead>
                  <tbody>
                    {cambios.map((f) => (
                      <tr key={f.id}>
                        <td>{f.jugador.nombre} {f.jugador.apellido}</td>
                        <td>{formatoNota(f.notaA)}</td>
                        <td>{formatoNota(f.notaB)}</td>
                        <td className={claseDif(f.dif)}>{formatoDif(f.dif)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}
        </>
      )}
    </>
  );
}
