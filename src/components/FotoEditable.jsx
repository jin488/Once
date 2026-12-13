import { useEffect, useRef, useState } from "react";
import { comprimirImagen } from "../utils.js";

// Imagen por defecto para cargar una foto. Tres formas, todas compatibles entre sí:
//  1. Tocar el círculo y elegir un archivo del dispositivo.
//  2. Copiar una imagen de otra web y pegarla (Ctrl+V con el ratón encima, o el botón "Pegar").
//  3. Arrastrar una imagen y soltarla sobre el círculo.
export default function FotoEditable({ src, etiqueta = "Foto", alCambiar, max = 160, tipo = "image/jpeg", className = "" }) {
  const input = useRef(null);
  const [encima, setEncima] = useState(false); // ratón sobre la foto
  const [foco, setFoco] = useState(false); // foto con el foco del teclado
  const [aviso, setAviso] = useState("");
  const activo = encima || foco;

  // Recibe un archivo o blob de imagen, lo reduce y lo entrega
  async function cargar(archivo) {
    if (!archivo || !archivo.type.startsWith("image/")) return setAviso("Eso no es una imagen.");
    try {
      alCambiar(await comprimirImagen(archivo, max, tipo));
      setAviso("");
    } catch {
      setAviso("No se pudo leer la imagen.");
    }
  }
  const cargarActual = useRef(cargar);
  cargarActual.current = cargar;

  // Ctrl+V mientras el ratón está encima (o la foto tiene el foco)
  useEffect(() => {
    if (!activo) return;
    function alPegar(e) {
      const item = [...e.clipboardData.items].find((i) => i.type.startsWith("image/"));
      if (!item) return; // si no hay imagen, el pegado normal de texto sigue igual
      e.preventDefault();
      cargarActual.current(item.getAsFile());
    }
    window.addEventListener("paste", alPegar);
    return () => window.removeEventListener("paste", alPegar);
  }, [activo]);

  // El aviso desaparece solo
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(""), 4000);
    return () => clearTimeout(t);
  }, [aviso]);

  // Botón "Pegar": lee el portapapeles (el navegador puede pedir permiso)
  async function pegarDesdePortapapeles() {
    try {
      const items = await navigator.clipboard.read();
      for (const item of items) {
        const tipoImagen = item.types.find((t) => t.startsWith("image/"));
        if (tipoImagen) return cargar(await item.getType(tipoImagen));
      }
      setAviso("No hay ninguna imagen copiada.");
    } catch {
      setAviso("El navegador no dejó leer el portapapeles. Pasa el ratón sobre la foto y usa Ctrl+V.");
    }
  }

  async function elegirArchivo(e) {
    const archivo = e.target.files[0];
    e.target.value = "";
    cargar(archivo);
  }

  return (
    <div
      className="foto-caja"
      onMouseEnter={() => setEncima(true)}
      onMouseLeave={() => setEncima(false)}
      onFocus={() => setFoco(true)}
      onBlur={() => setFoco(false)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        cargar(e.dataTransfer.files[0]);
      }}
    >
      <button
        type="button"
        className={`foto ${className}`}
        onClick={() => input.current.click()}
        title="Toca para elegir un archivo, o pega una imagen con Ctrl+V"
      >
        {src ? <img src={src} alt="" /> : <span>{etiqueta}</span>}
      </button>
      <button type="button" className="pegar" onClick={pegarDesdePortapapeles} title="Pegar la imagen copiada">
        Pegar
      </button>
      <input ref={input} type="file" accept="image/*" hidden onChange={elegirArchivo} />
      {aviso && <small className="aviso-foto">{aviso}</small>}
    </div>
  );
}
