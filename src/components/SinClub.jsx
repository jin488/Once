import { Link } from "react-router-dom";

// Se muestra cuando todavía no hay ningún club cargado
export default function SinClub() {
  return (
    <div className="tarjeta vacio">
      <h2>Todavía no hay ningún club</h2>
      <p>Crea tu primera plantilla con el club, los 11 titulares y los suplentes.</p>
      <Link className="boton primario" to="/nueva">Crear plantilla</Link>
    </div>
  );
}
