import { useState } from "react";
import { POSICIONES } from "../config.js";
import { uid } from "../utils.js";
import FotoEditable from "./FotoEditable.jsx";

// Ventana para sumar un jugador que no estaba cargado (un suplente, un fichaje, un juvenil...)
export default function AgregarJugador({ club, alGuardar, alCerrar }) {
  const [j, setJ] = useState({ nombre: "", apellido: "", dorsal: "", posicion: "MC", foto: null, notaExtra: "" });
  const [error, setError] = useState("");
  const cambiar = (parche) => setJ((prev) => ({ ...prev, ...parche }));

  function guardar(e) {
    e.preventDefault();
    if (!j.nombre.trim() || !j.apellido.trim() || !j.dorsal) return setError("Completa nombre, apellido y dorsal.");
    if (club.jugadores.some((x) => x.dorsal === Number(j.dorsal))) return setError("Ya hay un jugador con ese dorsal en la plantilla.");
    alGuardar({
      id: uid(),
      nombre: j.nombre.trim(),
      apellido: j.apellido.trim(),
      dorsal: Number(j.dorsal),
      posicion: j.posicion,
      foto: j.foto,
      notaExtra: j.notaExtra.trim(),
      bloqueado: false,
      motivoBloqueo: "",
    });
  }

  return (
    <div className="modal-fondo" onClick={alCerrar}>
      <form className="modal tarjeta" onClick={(e) => e.stopPropagation()} onSubmit={guardar} aria-label="Agregar jugador">
        <h3>Agregar jugador</h3>
        <p className="suave">Entra al banquillo de esta pizarra y queda guardado en la plantilla de {club.nombre}.</p>
        {error && <p className="mensaje">{error}</p>}

        <div className="formulario-modal">
          <div className="fila">
            <FotoEditable src={j.foto} alCambiar={(foto) => cambiar({ foto })} />
            <label className="crece">Nombre
              <input autoFocus value={j.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} />
            </label>
          </div>
          <div className="dos">
            <label>Apellido
              <input value={j.apellido} onChange={(e) => cambiar({ apellido: e.target.value })} />
            </label>
            <label>Dorsal
              <input type="number" min="1" max="99" value={j.dorsal} onChange={(e) => cambiar({ dorsal: e.target.value })} />
            </label>
          </div>
          <label>Posición
            <select value={j.posicion} onChange={(e) => cambiar({ posicion: e.target.value })}>
              {POSICIONES.map((p) => <option key={p}>{p}</option>)}
            </select>
          </label>
          <label>Nota extra (opcional)
            <input value={j.notaExtra} onChange={(e) => cambiar({ notaExtra: e.target.value })} />
          </label>
        </div>

        <div className="acciones fin">
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="boton primario">Agregar al banquillo</button>
        </div>
      </form>
    </div>
  );
}
