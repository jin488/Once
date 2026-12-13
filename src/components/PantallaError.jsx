import { useState } from "react";
import { MARCA } from "../config.js";
import { datosParaRespaldo, descargarRespaldo } from "../storage.js";

// Pantalla que se muestra si algo falla: explica qué pasó, ofrece descargar un respaldo de los datos y
// deja los detalles técnicos a mano por si hay que contárselos a alguien.
export default function PantallaError({ error, info, alVolverAlInicio }) {
  const [mensaje, setMensaje] = useState("");
  const deCarga = error?.origen === "carga"; // fallaron los datos guardados (no la pantalla)

  const detalles = [
    `${MARCA.nombre} · ${new Date().toISOString()}`,
    `${error?.name ?? "Error"}: ${error?.message ?? String(error)}`,
    error?.stack ?? "",
    info?.componentStack ?? "",
    `Dirección: ${location.href}`,
    navigator.userAgent,
  ].filter(Boolean).join("\n\n");

  async function respaldo() {
    try {
      const datos = await datosParaRespaldo();
      if (!datos) return setMensaje("Todavía no hay datos guardados en este navegador.");
      descargarRespaldo(datos);
      setMensaje("Respaldo descargado. Guárdalo en un lugar seguro.");
    } catch {
      setMensaje("No se pudieron leer los datos para el respaldo.");
    }
  }

  async function copiar() {
    try {
      await navigator.clipboard.writeText(detalles);
      setMensaje("Detalles copiados.");
    } catch {
      setMensaje("No se pudieron copiar: selecciona el texto y cópialo a mano.");
    }
  }

  return (
    <div className="pantalla-error" role="alert">
      <div className="pantalla-error-caja">
        <h1>{deCarga ? "No se pudieron leer tus datos" : "Algo salió mal"}</h1>
        <p>
          {deCarga
            ? "Los datos guardados en este navegador no se pudieron abrir. No se ha borrado ni modificado nada."
            : "La página tuvo un problema y no pudo seguir mostrándose."}{" "}
          <b>Tus datos no se han borrado.</b> Descarga un respaldo ahora y después prueba a {deCarga ? "recargar la página" : "volver al inicio o a recargar"}.
        </p>
        <div className="acciones">
          <button type="button" className="boton primario" onClick={respaldo}>Descargar respaldo de mis datos</button>
          {!deCarga && <button type="button" className="boton" onClick={alVolverAlInicio}>Volver al inicio</button>}
          <button type="button" className="boton" onClick={() => location.reload()}>Recargar la página</button>
        </div>
        {mensaje && <p className="mensaje" role="status">{mensaje}</p>}
        <details>
          <summary>Detalles técnicos</summary>
          <pre>{detalles}</pre>
          <button type="button" className="boton chico" onClick={copiar}>Copiar detalles</button>
        </details>
      </div>
    </div>
  );
}
