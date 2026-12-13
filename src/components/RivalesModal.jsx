import { useState } from "react";
import { claveRival } from "../utils.js";
import FotoEditable from "./FotoEditable.jsx";

// Una fila de la biblioteca: imagen, nombre (editable) y acciones
function FilaRival({ rival, usos, rivales, alRenombrar, alImagen, alQuitar }) {
  const [nombre, setNombre] = useState(rival.nombre);
  const limpio = nombre.trim().replace(/\s+/g, " ");
  const cambiado = limpio !== "" && limpio !== rival.nombre;
  // Si el nombre nuevo ya es de otro rival, guardar significa unirlos
  const otro = cambiado ? rivales.find((r) => r.id !== rival.id && claveRival(r.nombre) === claveRival(limpio)) : null;

  function guardar() {
    if (!cambiado) return;
    if (otro && !confirm(`«${otro.nombre}» ya existe. Se unirán: ${usos === 1 ? "el partido" : `los ${usos} partidos`} de «${rival.nombre}» pasarán a «${otro.nombre}». ¿Continuar?`)) return;
    alRenombrar(rival.id, limpio);
  }

  return (
    <div className="fila-rival">
      <FotoEditable src={rival.escudo} etiqueta="Escudo" max={200} tipo="image/png" className="contenida" alCambiar={(foto) => alImagen(rival.id, foto)} />
      <input value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => e.key === "Enter" && guardar()} aria-label={`Nombre de ${rival.nombre}`} />
      <span className="suave usos">{usos} {usos === 1 ? "partido" : "partidos"}</span>
      {cambiado && <button type="button" className="boton chico primario" onClick={guardar}>{otro ? "Unir" : "Guardar nombre"}</button>}
      {rival.escudo && <button type="button" className="boton chico" onClick={() => alImagen(rival.id, null)}>Quitar imagen</button>}
      {usos === 0 && <button type="button" className="boton chico" onClick={() => alQuitar(rival.id)}>Quitar</button>}
    </div>
  );
}

// Biblioteca de rivales: renombrar, cambiar la imagen, unir duplicados y quitar los que no se usan
export default function RivalesModal({ rivales, usosDe, alRenombrar, alImagen, alQuitar, alCerrar }) {
  const ordenados = [...rivales].sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
  return (
    <div className="modal-fondo" onClick={alCerrar}>
      <div className="modal modal-ancho tarjeta" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Gestionar rivales">
        <h3>Rivales</h3>
        <p className="suave">Cambia el nombre o la imagen de un rival y se actualiza en todos sus partidos. Si el nombre nuevo ya existe, los dos rivales se unen.</p>
        {ordenados.length === 0 ? (
          <p className="suave">Todavía no hay rivales: se crean solos al guardar partidos.</p>
        ) : (
          ordenados.map((r) => (
            <FilaRival key={r.id} rival={r} usos={usosDe(r.id)} rivales={rivales} alRenombrar={alRenombrar} alImagen={alImagen} alQuitar={alQuitar} />
          ))
        )}
        <div className="acciones fin">
          <button type="button" className="boton primario" onClick={alCerrar}>Cerrar</button>
        </div>
      </div>
    </div>
  );
}
