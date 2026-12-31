import { resultadoDe } from "../stats.js";

// Escudo en pequeño; si el equipo no tiene imagen, su inicial
export function Escudo({ src, nombre }) {
  if (src) return <img className="mini-escudo" src={src} alt="" />;
  return <span className="mini-inicial" aria-hidden="true">{(nombre?.[0] || "?").toUpperCase()}</span>;
}

// El cruce de un partido, con el mismo formato que la imagen exportada:
//   [escudo] Club  3-0  Rival [escudo]      (sin resultado, en el centro va "vs")
export default function Cruce({ club, rival, escudoRival, golesFavor, golesContra, grande = false }) {
  const resultado = resultadoDe({ golesFavor, golesContra });
  return (
    <span className={`cruce ${grande ? "grande" : ""}`}>
      <span className="cruce-lado local">
        <Escudo src={club?.escudo} nombre={club?.nombre} />
        <strong>{club?.nombre ?? "Club"}</strong>
      </span>
      {resultado ? <small className={`marcador ${resultado}`}>{golesFavor}-{golesContra}</small> : <span className="cruce-vs">vs</span>}
      <span className="cruce-lado visita">
        <strong>{rival}</strong>
        <Escudo src={escudoRival} nombre={rival} />
      </span>
    </span>
  );
}
