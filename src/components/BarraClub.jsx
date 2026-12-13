import { Link } from "react-router-dom";
import { useDatos } from "../store.jsx";
import { mediaClub } from "../stats.js";
import { temporadaDe, formatoNota } from "../utils.js";

// Franja inferior: club activo y sus medias
export default function BarraClub() {
  const { club, partidosClub } = useDatos();
  const hoy = temporadaDe(new Date().toISOString().slice(0, 10));
  const mediaAnual = mediaClub(partidosClub.filter((p) => p.temporada === hoy));
  const mediaGlobal = mediaClub(partidosClub);

  return (
    <div className="barra-club">
      <div className="escudo">{club.escudo ? <img src={club.escudo} alt="" /> : <span>{club.nombre[0]}</span>}</div>
      <div className="titulo-club">
        <h2>{club.nombre}</h2>
        <small>{club.tipo === "seleccion" ? "Selección nacional" : "Club"}{club.pais ? ` · ${club.pais}` : ""}</small>
      </div>
      <div className="medias">
        <div><small>Media de la temporada {hoy}</small><b>{formatoNota(mediaAnual)}</b></div>
        <div><small>Media global</small><b>{formatoNota(mediaGlobal)}</b></div>
      </div>
      <Link className="boton" to="/nueva?editar=1">Editar plantilla</Link>
      <Link className="boton" to="/comparar">Comparar plantilla</Link>
    </div>
  );
}
