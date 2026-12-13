import { useState } from "react";
import { uid } from "../utils.js";
import FotoEditable from "./FotoEditable.jsx";

// Ventana para cargar un director técnico (nombre y foto opcional)
export default function AgregarDT({ club, alGuardar, alCerrar }) {
  const [nombre, setNombre] = useState("");
  const [foto, setFoto] = useState(null);
  const [error, setError] = useState("");

  function guardar(e) {
    e.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return setError("Escribe el nombre del director técnico.");
    if ((club.dts ?? []).some((d) => d.nombre.toLowerCase() === limpio.toLowerCase())) return setError("Ya hay un director técnico con ese nombre en este club.");
    alGuardar({ id: uid(), nombre: limpio, foto });
  }

  return (
    <div className="modal-fondo" onClick={alCerrar}>
      <form className="modal tarjeta" onClick={(e) => e.stopPropagation()} onSubmit={guardar} aria-label="Agregar director técnico">
        <h3>Agregar director técnico</h3>
        <p className="suave">Queda guardado en {club.nombre} y se elige para esta pizarra.</p>
        {error && <p className="mensaje">{error}</p>}
        <div className="formulario-modal">
          <div className="fila">
            <FotoEditable src={foto} etiqueta="DT" alCambiar={setFoto} />
            <label className="crece">Nombre
              <input autoFocus value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </label>
          </div>
        </div>
        <div className="acciones fin">
          <button type="button" className="boton" onClick={alCerrar}>Cancelar</button>
          <button type="submit" className="boton primario">Agregar</button>
        </div>
      </form>
    </div>
  );
}
