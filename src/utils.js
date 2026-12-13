import { lineasDe } from "./formaciones.js";

// Id corto y único para clubes, jugadores y partidos
export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

// Devuelve las 11 posiciones (x e y en %) de una formación.
// El primero siempre es el portero y los demás van de arriba a abajo, línea por línea.
export function posicionesDeFormacion(formacion) {
  const lineas = lineasDe(formacion); // acepta también "4-3-3 ofensivo"
  const puntos = [{ x: 8, y: 50 }];
  lineas.forEach((cantidad, i) => {
    const x = lineas.length === 1 ? 50 : 26 + (i * 56) / (lineas.length - 1);
    for (let j = 0; j < cantidad; j++) {
      puntos.push({ x, y: ((j + 1) * 100) / (cantidad + 1) });
    }
  });
  return puntos;
}

// "2026-10-10" -> "2026/27" (la temporada empieza en julio)
export function temporadaDe(fecha) {
  const [anio, mes] = fecha.split("-").map(Number);
  const inicio = mes >= 7 ? anio : anio - 1;
  return `${inicio}/${String(inicio + 1).slice(2)}`;
}

// Media de una lista de números; ignora lo que no sea número. Devuelve null si no hay datos.
export function promedio(lista) {
  const valores = lista.filter((n) => typeof n === "number");
  if (valores.length === 0) return null;
  return valores.reduce((a, b) => a + b, 0) / valores.length;
}

// 7.25 -> "7.3" | null -> "—"
export const formatoNota = (n) => (n == null ? "—" : (Math.round(n * 10) / 10).toString());

// "Lucas Romero" -> "L. Romero"
export const nombreCorto = (j) => (j.nombre ? `${j.nombre[0]}. ${j.apellido}` : j.apellido);

// Reduce una imagen subida a una miniatura pequeña para no llenar el almacenamiento
export function comprimirImagen(archivo, max = 160, tipo = "image/jpeg") {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const url = URL.createObjectURL(archivo);
    img.onload = () => {
      const escala = Math.min(1, max / Math.max(img.width, img.height));
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(img.width * escala);
      canvas.height = Math.round(img.height * escala);
      canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL(tipo, 0.8));
    };
    img.onerror = reject;
    img.src = url;
  });
}

// "Pérez " -> "perez" (para comparar nombres sin fijarse en mayúsculas ni acentos)
export const sinAcentos = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();

// Cuántas letras hay que cambiar para convertir un texto en otro (0 = iguales, 1 = una errata...)
export function distanciaEdicion(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j++) {
      nueva[j] = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    fila = nueva;
  }
  return fila[b.length];
}

// Clave para comparar nombres de rivales sin fijarse en mayúsculas, acentos ni espacios de más
export const claveRival = (nombre) => sinAcentos(nombre).replace(/\s+/g, " ");

// Ícono de la pestaña (un campo visto desde arriba) con el color del club, como imagen "data:"
export function iconoSvg(color) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${color}"/><g fill="none" stroke="#0e1316" stroke-width="4" stroke-linejoin="round"><rect x="12" y="14" width="40" height="36" rx="3"/><line x1="32" y1="14" x2="32" y2="50"/><circle cx="32" cy="32" r="7"/></g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
