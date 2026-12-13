import { useRef, useState } from "react";
import { nombreCorto, formatoNota } from "../utils.js";

// Campo de fútbol con los 11 titulares. Se pueden arrastrar con el dedo o el ratón.
// titulares: [{ id, x, y }]  (el primero es el portero)
export default function Campo({ titulares, obtener, notas, seleccion, alSeleccionar, alMover }) {
  const campoRef = useRef(null);
  const [arrastre, setArrastre] = useState(null); // { id, x, y, movido } mientras se arrastra

  // Convierte la posición del puntero en % dentro del campo
  function posicionEn(e) {
    const r = campoRef.current.getBoundingClientRect();
    return {
      x: Math.min(97, Math.max(3, ((e.clientX - r.left) / r.width) * 100)),
      y: Math.min(94, Math.max(6, ((e.clientY - r.top) / r.height) * 100)),
    };
  }

  function alPresionar(e, t) {
    e.currentTarget.setPointerCapture(e.pointerId);
    alSeleccionar(t.id);
    setArrastre({ id: t.id, x: t.x, y: t.y, movido: false });
  }

  function alDesplazar(e) {
    if (arrastre) setArrastre({ ...arrastre, ...posicionEn(e), movido: true });
  }

  // La posición se guarda solo al soltar (así no se guarda en cada píxel)
  function alSoltar() {
    if (arrastre?.movido) alMover(arrastre.id, arrastre.x, arrastre.y);
    setArrastre(null);
  }

  return (
    <div className="campo" ref={campoRef}>
      <svg viewBox="0 0 105 68" className="lineas" aria-hidden="true">
        <g fill="none" stroke="rgba(255,255,255,.55)" strokeWidth=".3">
          <rect x="2" y="2" width="101" height="64" />
          <line x1="52.5" y1="2" x2="52.5" y2="66" />
          <circle cx="52.5" cy="34" r="9" />
          <rect x="2" y="13.8" width="16.5" height="40.3" />
          <rect x="2" y="24.8" width="5.5" height="18.3" />
          <rect x="86.5" y="13.8" width="16.5" height="40.3" />
          <rect x="97.5" y="24.8" width="5.5" height="18.3" />
        </g>
      </svg>

      {titulares.map((t, i) => {
        const j = obtener(t.id);
        if (!j) return null;
        const pos = arrastre?.id === t.id ? arrastre : t;
        const nota = notas[t.id];
        return (
          <div
            key={t.id}
            className={`jugador ${i === 0 ? "portero" : ""} ${seleccion === t.id ? "elegido" : ""}`}
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onPointerDown={(e) => alPresionar(e, t)}
            onPointerMove={alDesplazar}
            onPointerUp={alSoltar}
            onPointerCancel={alSoltar}
          >
            <div className="circulo">
              {j.foto && <img src={j.foto} alt="" />}
              <b>{j.dorsal}</b>
            </div>
            <span className="nota-chip">{nota != null ? `${formatoNota(nota)}/10` : "—/10"}</span>
            <span className="nombre-chip">{nombreCorto(j)}</span>
          </div>
        );
      })}
    </div>
  );
}
