import { claveRival } from "../utils.js";
import { Escudo } from "./Cruce.jsx";

// Globo flotante (con efecto de cristal) con los rivales ya cargados, solo para ELEGIR uno.
// Cambiar el nombre o la imagen de un rival se sigue haciendo en «Gestionar rivales» (Plantillas anteriores).
export default function ListaRivales({ id, abierta, rivales, usosDe, rivalActual, alElegir, alCerrar }) {
  const ordenados = [...rivales].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  const actual = claveRival(rivalActual ?? "");

  return (
    <div id={id} className={`lista-rivales ${abierta ? "abierta" : ""}`} aria-hidden={!abierta} onKeyDown={(e) => e.key === "Escape" && alCerrar()}>
      <div className="lista-rivales-interior">
        {ordenados.length === 0 ? (
          <p className="suave">Todavía no hay rivales: se crean solos al guardar partidos.</p>
        ) : (
          <ul>
            {ordenados.map((r) => {
              const usos = usosDe(r.id);
              const esElActual = actual !== "" && claveRival(r.nombre) === actual;
              return (
                <li key={r.id}>
                  <button type="button" className={`rival-opcion ${esElActual ? "actual" : ""}`} aria-current={esElActual || undefined} tabIndex={abierta ? 0 : -1} onClick={() => alElegir(r)}>
                    <Escudo src={r.escudo} nombre={r.nombre} />
                    <span className="rival-nombre">{r.nombre}</span>
                    <span className="suave usos">{usos} {usos === 1 ? "partido" : "partidos"}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
