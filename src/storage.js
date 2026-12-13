// Todo el guardado está en este archivo. Si algún día quieres usar otro sistema, cambia solo esto.
import { get, set } from "idb-keyval";

const CLAVE = "datos-plantillas";

export const cargarDatos = () => get(CLAVE);
export const guardarDatos = (datos) => set(CLAVE, datos);

// Pide al navegador que no borre los datos solo (no siempre lo concede)
export function pedirPersistencia() {
  if (navigator.storage?.persist) navigator.storage.persist();
}

// Descarga un archivo .json con todo (clubes, partidos, fotos)
export function descargarRespaldo(datos) {
  const blob = new Blob([JSON.stringify(datos)], { type: "application/json" });
  const enlace = document.createElement("a");
  enlace.href = URL.createObjectURL(blob);
  enlace.download = `respaldo-plantillas-${new Date().toISOString().slice(0, 10)}.json`;
  enlace.click();
  URL.revokeObjectURL(enlace.href);
}

// ----- Respaldo de emergencia (para la pantalla de error) -----
// El estado de la app registra aquí cómo obtener sus datos más recientes, de modo que la pantalla de error
// pueda ofrecer un respaldo completo, incluidos los cambios que todavía no se habían escrito.
let fuente = null;
export const registrarFuente = (obtener) => {
  fuente = obtener;
};

// Los datos para el respaldo: los de la memoria de la app si hay, y si no, lo que haya guardado en el navegador
export async function datosParaRespaldo() {
  try {
    const d = fuente?.();
    if (d && Array.isArray(d.clubes) && (d.clubes.length > 0 || d.partidos?.length > 0)) return d;
  } catch {
    /* si falla, se lee de lo guardado */
  }
  return (await cargarDatos()) ?? null;
}

export async function leerRespaldo(archivo) {
  return JSON.parse(await archivo.text());
}
