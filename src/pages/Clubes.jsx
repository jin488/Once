import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDatos } from "../store.jsx";
import { TIPOS } from "../config.js";
import { mediaClub } from "../stats.js";
import { formatoNota } from "../utils.js";
import SinClub from "../components/SinClub.jsx";

// Todos tus clubes y selecciones, cada uno con su plantilla y su historial
export default function Clubes() {
  const { datos, club, cambiarClub, eliminarClub } = useDatos();
  const navigate = useNavigate();
  const [filtro, setFiltro] = useState("todos");

  if (datos.clubes.length === 0) return <SinClub />;

  const lista = datos.clubes.filter((c) => filtro === "todos" || c.tipo === filtro);
  const partidosDe = (c) => datos.partidos.filter((p) => p.clubId === c.id);
  const nombreTipo = (c) => TIPOS.find((t) => t.valor === c.tipo)?.nombre ?? "Club";

  function usar(id, destino) {
    cambiarClub(id);
    navigate(destino);
  }

  function borrar(c) {
    const n = partidosDe(c).length;
    if (confirm(`¿Eliminar ${c.nombre}? Se borrarán también sus ${n} partidos guardados. Esta acción no se puede deshacer.`)) eliminarClub(c.id);
  }

  return (
    <>
      <div className="titulo-fila">
        <div>
          <h1>Clubes y selecciones</h1>
          <p className="suave">Cada uno tiene su propia plantilla e historial. Elige con cuál trabajar.</p>
        </div>
        <div className="acciones">
          <select value={filtro} onChange={(e) => setFiltro(e.target.value)} aria-label="Filtrar por tipo">
            <option value="todos">Todos</option>
            {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.nombre}s</option>)}
          </select>
          <Link className="boton primario" to="/nueva">+ Nuevo club o selección</Link>
        </div>
      </div>

      <div className="cuadricula-clubes">
        {lista.map((c) => {
          const partidos = partidosDe(c);
          return (
            <section key={c.id} className={`tarjeta club-tarjeta ${club?.id === c.id ? "activo" : ""}`}>
              <div className="club-cabecera">
                <div className="escudo">{c.escudo ? <img src={c.escudo} alt="" /> : <span>{c.nombre[0]}</span>}</div>
                <div>
                  <h2>{c.nombre}</h2>
                  <small>{nombreTipo(c)}{c.pais ? ` · ${c.pais}` : ""}</small>
                </div>
                {club?.id === c.id && <span className="etiqueta">Activo</span>}
              </div>
              <div className="cifras">
                <div><small>Partidos</small><b>{partidos.length}</b></div>
                <div><small>Media global</small><b>{formatoNota(mediaClub(partidos))}</b></div>
              </div>
              <div className="acciones">
                <button className="boton chico primario" onClick={() => usar(c.id, "/")}>Abrir pizarra</button>
                <button className="boton chico" onClick={() => usar(c.id, "/anteriores")}>Historial</button>
                <button className="boton chico" onClick={() => usar(c.id, "/nueva?editar=1")}>Editar</button>
                <button className="boton chico" onClick={() => borrar(c)}>Eliminar</button>
              </div>
            </section>
          );
        })}
      </div>
      {lista.length === 0 && <p className="suave">No hay equipos de este tipo todavía.</p>}
    </>
  );
}
