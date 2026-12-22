import { useRef, useState } from "react";
import { nombreCorto, formatoNota } from "../utils.js";
import { MAX_CAMPO } from "../config.js";
import Candado from "./Candado.jsx";
import { moverEnCampo, intercambiarEnCampo, reemplazarTitular, entrarAlCampo, salirAlBanquillo } from "../pizarra.js";
import { useCanchaVertical, aPantalla, deCancha } from "../canchaVertical.js";

const DISTANCIA_CONTACTO = 34; // px: a esta distancia de otro jugador se considera que "cae sobre él"
const limitar = (n, min, max) => Math.min(max, Math.max(min, n));

// Líneas de la cancha. Horizontal: portero a la izquierda. Vertical (móvil de pie): portero abajo y ataque arriba.
function LineasCampo({ vertical }) {
  const trazo = { fill: "none", stroke: "rgba(255,255,255,.55)", strokeWidth: ".3" };
  if (vertical) {
    return (
      <svg viewBox="0 0 68 105" className="lineas" preserveAspectRatio="none" aria-hidden="true">
        <g {...trazo}>
          <rect x="2" y="2" width="64" height="101" />
          <line x1="2" y1="52.5" x2="66" y2="52.5" />
          <circle cx="34" cy="52.5" r="9" />
          <rect x="13.8" y="2" width="40.3" height="16.5" />
          <rect x="24.8" y="2" width="18.3" height="5.5" />
          <rect x="13.8" y="86.5" width="40.3" height="16.5" />
          <rect x="24.8" y="97.5" width="18.3" height="5.5" />
        </g>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 105 68" className="lineas" preserveAspectRatio="none" aria-hidden="true">
      <g {...trazo}>
        <rect x="2" y="2" width="101" height="64" />
        <line x1="52.5" y1="2" x2="52.5" y2="66" />
        <circle cx="52.5" cy="34" r="9" />
        <rect x="2" y="13.8" width="16.5" height="40.3" />
        <rect x="2" y="24.8" width="5.5" height="18.3" />
        <rect x="86.5" y="13.8" width="16.5" height="40.3" />
        <rect x="97.5" y="24.8" width="5.5" height="18.3" />
      </g>
    </svg>
  );
}

// Círculo con dorsal, nota y nombre (igual para el campo y el banquillo)
function Ficha({ j, nota }) {
  const bloqueado = j.bloqueado && nota == null; // un jugador bloqueado no se valora
  return (
    <>
      <div className="circulo">
        {j.foto && <img src={j.foto} alt="" />}
        <b>{j.dorsal}</b>
      </div>
      {bloqueado ? (
        <span className="nota-chip chip-bloqueado"><Candado tam={11} /> bloqueado</span>
      ) : (
        <span className={`nota-chip ${nota == null ? "sin-nota" : ""}`}>{nota != null ? `${formatoNota(nota)}/10` : "—/10"}</span>
      )}
      <span className="nombre-chip">{nombreCorto(j)}</span>
    </>
  );
}

// Campo con los jugadores + banquillo. Todo se arrastra con el dedo o el ratón:
//  · dentro del campo: mueve al jugador (o intercambia si lo sueltas sobre otro)
//  · suplente -> sobre un jugador: lo reemplaza  ·  suplente -> campo vacío: entra
//  · jugador del campo -> banquillo: sale
export default function Pizarra({ borrador, obtener, seleccion, alSeleccionar, alTocar, alCambiar, alAviso }) {
  const vertical = useCanchaVertical(); // móvil de pie: la cancha se dibuja girada (ver canchaVertical.js)
  const campoRef = useRef(null);
  const bancoRef = useRef(null);
  const [arrastre, setArrastre] = useState(null); // { id, origen, x, y, inicioX, inicioY, movido } (x, y en pantalla)

  // ¿Está el punto (x, y) de la pantalla dentro de esa zona?
  function dentro(ref, x, y) {
    if (!ref.current) return false;
    const r = ref.current.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  }

  // Jugador del campo que está justo debajo del punto (si lo hay)
  function jugadorBajo(x, y, excluirId) {
    const r = campoRef.current.getBoundingClientRect();
    let mejor = null;
    let distanciaMin = DISTANCIA_CONTACTO;
    borrador.titulares.forEach((t) => {
      if (t.id === excluirId) return;
      const p = aPantalla(t.x, t.y, vertical);
      const d = Math.hypot(r.left + (p.left / 100) * r.width - x, r.top + (p.top / 100) * r.height - y);
      if (d < distanciaMin) {
        distanciaMin = d;
        mejor = t.id;
      }
    });
    return mejor;
  }

  function alPresionar(e, id, origen) {
    e.currentTarget.setPointerCapture(e.pointerId);
    alSeleccionar(id);
    setArrastre({ id, origen, x: e.clientX, y: e.clientY, inicioX: e.clientX, inicioY: e.clientY, movido: false });
  }

  function alDesplazar(e) {
    if (!arrastre) return;
    const movido = arrastre.movido || Math.hypot(e.clientX - arrastre.inicioX, e.clientY - arrastre.inicioY) > 5;
    setArrastre({ ...arrastre, x: e.clientX, y: e.clientY, movido });
  }

  // Al soltar se decide qué pasó según la zona donde cayó
  function alSoltar() {
    if (!arrastre) return;
    const { id, origen, x, y, movido } = arrastre;
    setArrastre(null);
    if (!movido) {
      alTocar?.(id); // un simple toque (sin arrastrar): selecciona y avisa, por ejemplo para abrir el panel
      return;
    }

    if (dentro(bancoRef, x, y)) {
      if (origen === "campo") alCambiar(salirAlBanquillo(borrador, id));
      return;
    }
    if (!dentro(campoRef, x, y)) return; // soltado fuera de todo: no pasa nada

    const r = campoRef.current.getBoundingClientRect();
    // Dónde se soltó (en % de la pantalla), sin dejar la ficha pegada al borde; después se pasa a la posición que se guarda
    const sx = ((x - r.left) / r.width) * 100;
    const sy = ((y - r.top) / r.height) * 100;
    const { x: px, y: py } = deCancha(vertical ? limitar(sx, 11, 89) : limitar(sx, 3, 97), vertical ? limitar(sy, 6, 93) : limitar(sy, 6, 94), vertical);
    const otro = jugadorBajo(x, y, id);

    if (origen === "campo") {
      alCambiar(otro ? intercambiarEnCampo(borrador, id, otro) : moverEnCampo(borrador, id, px, py));
    } else if (otro) {
      alCambiar(reemplazarTitular(borrador, id, otro));
    } else if (borrador.titulares.length < MAX_CAMPO) {
      alCambiar(entrarAlCampo(borrador, id, px, py));
    } else {
      alAviso(`Ya hay ${MAX_CAMPO} jugadores en el campo. Suelta al suplente sobre un jugador para reemplazarlo.`);
    }
  }

  const agarre = (id, origen) => ({
    onPointerDown: (e) => alPresionar(e, id, origen),
    onPointerMove: alDesplazar,
    onPointerUp: alSoltar,
    onPointerCancel: () => setArrastre(null),
  });

  // Para resaltar mientras se arrastra
  const moviendo = arrastre?.movido;
  const objetivo = moviendo && dentro(campoRef, arrastre.x, arrastre.y) ? jugadorBajo(arrastre.x, arrastre.y, arrastre.id) : null;
  const sobreBanquillo = moviendo && dentro(bancoRef, arrastre.x, arrastre.y);

  const clases = (id, extra = "") =>
    `jugador ${extra} ${obtener(id)?.posicion === "POR" ? "portero" : ""} ${obtener(id)?.bloqueado ? "bloqueado" : ""} ${seleccion === id ? "elegido" : ""} ` +
    `${moviendo && arrastre.id === id ? "arrastrando" : ""} ${objetivo === id ? "objetivo" : ""}`;

  const fantasma = moviendo ? obtener(arrastre.id) : null;

  return (
    <>
      <div className="campo" ref={campoRef}>
        <LineasCampo vertical={vertical} />

        {borrador.titulares.map((t) => {
          const j = obtener(t.id);
          if (!j) return null;
          const pos = aPantalla(t.x, t.y, vertical);
          return (
            <div key={t.id} className={clases(t.id)} style={{ left: `${pos.left}%`, top: `${pos.top}%` }} {...agarre(t.id, "campo")}>
              <Ficha j={j} nota={borrador.notas[t.id]} />
            </div>
          );
        })}
      </div>

      <div className={`banquillo ${sobreBanquillo ? "activo" : ""}`} ref={bancoRef}>
        <h3>Banquillo</h3>
        <p className="suave">
          Arrastra un suplente sobre un jugador para reemplazarlo, o al campo para meterlo. Arrastra un jugador hasta aquí para sacarlo.
        </p>
        <div className="banca">
          {borrador.suplentes.map((id) => {
            const j = obtener(id);
            if (!j) return null;
            return (
              <div key={id} className={clases(id)} {...agarre(id, "banquillo")}>
                <Ficha j={j} nota={borrador.notas[id]} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Copia del jugador que sigue al dedo o al ratón mientras se arrastra */}
      {fantasma && (
        <div className={`${clases(fantasma.id)} fantasma`} style={{ left: arrastre.x, top: arrastre.y }}>
          <Ficha j={fantasma} nota={borrador.notas[fantasma.id]} />
        </div>
      )}
    </>
  );
}
