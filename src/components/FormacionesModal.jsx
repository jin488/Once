import { useState } from "react";
import { analizarFormacion, describirLineas } from "../formaciones.js";
import { posicionesDeFormacion } from "../utils.js";
import { useCanchaVertical, aPantalla } from "../canchaVertical.js";

// Dibujo pequeño de la formación: sirve para detectar a simple vista si los números están en el orden equivocado
function Vista({ clave }) {
  const vertical = useCanchaVertical(); // en el móvil de pie, la vista previa también va de pie
  const [ancho, alto] = vertical ? [68, 105] : [105, 68];
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className="vista-formacion" role="img" aria-label={`Dibujo de la formación ${clave}`}>
      {vertical ? (
        <line x1="0" y1="52.5" x2="68" y2="52.5" stroke="rgba(255,255,255,.35)" strokeWidth=".4" />
      ) : (
        <line x1="52.5" y1="0" x2="52.5" y2="68" stroke="rgba(255,255,255,.35)" strokeWidth=".4" />
      )}
      {posicionesDeFormacion(clave).map((p, i) => {
        const q = aPantalla(p.x, p.y, vertical);
        return <circle key={i} cx={(q.left / 100) * ancho} cy={(q.top / 100) * alto} r="2.8" fill={i === 0 ? "var(--acento2)" : "var(--acento)"} />;
      })}
    </svg>
  );
}

// Ventana para añadir formaciones propias y quitar las que ya no se usan
export default function FormacionesModal({ existentes, propias, alAgregar, alQuitar, alCerrar }) {
  const vertical = useCanchaVertical();
  const [esquema, setEsquema] = useState("");
  const [nombre, setNombre] = useState("");

  const analisis = esquema.trim() ? analizarFormacion(esquema, nombre) : null;
  const repetida = analisis?.clave && existentes.some((f) => f.toLowerCase() === analisis.clave.toLowerCase());

  function guardar(e) {
    e.preventDefault();
    if (analisis?.clave && !repetida) alAgregar(analisis.clave);
  }

  return (
    <div className="modal-fondo" onClick={alCerrar}>
      <form className="modal tarjeta" onClick={(e) => e.stopPropagation()} onSubmit={guardar} aria-label="Añadir formación">
        <h3>Añadir formación</h3>
        <p className="suave">Escribe cuántos jugadores hay en cada línea, de la defensa al ataque y sin contar al portero. Deben sumar 10.</p>

        <div className="formulario-modal">
          <label>Esquema
            <input autoFocus placeholder="Ej.: 3-4-2-1" value={esquema} onChange={(e) => setEsquema(e.target.value)} />
          </label>
          <label>Nombre (opcional)
            <input placeholder="Ej.: ofensivo" value={nombre} onChange={(e) => setNombre(e.target.value)} />
          </label>
        </div>

        {analisis?.error && <p className="mensaje">{analisis.error}</p>}
        {repetida && <p className="mensaje">Esa formación ya está en la lista.</p>}
        {analisis?.clave && !repetida && (
          <>
            <p className="suave">Se guardará como <b>{analisis.clave}</b> · {describirLineas(analisis.lineas)}.</p>
            <Vista clave={analisis.clave} />
            <p className="suave">{vertical ? "Portero abajo y ataque hacia arriba." : "Portero a la izquierda y ataque hacia la derecha."} Si el dibujo no es el que esperabas, revisa el orden de los números.</p>
          </>
        )}

        {propias.length > 0 && (
          <>
            <h3>Tus formaciones</h3>
            <ul className="lista-formaciones">
              {propias.map((f) => (
                <li key={f}>
                  <span>{f}</span>
                  <button type="button" className="boton chico" onClick={() => alQuitar(f)}>Quitar</button>
                </li>
              ))}
            </ul>
            <p className="suave">Quitar una formación solo la saca de la lista: el historial conserva la formación tal como se usó.</p>
          </>
        )}

        <div className="acciones fin">
          <button type="button" className="boton" onClick={alCerrar}>Cerrar</button>
          <button type="submit" className="boton primario" disabled={!analisis?.clave || repetida}>Añadir y usar</button>
        </div>
      </form>
    </div>
  );
}
