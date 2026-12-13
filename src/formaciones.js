// Una formación se guarda como texto: "3-4-2-1", o con nombre: "4-3-3 ofensivo".
// Los números (antes del primer espacio) dibujan el campo; el nombre es solo una etiqueta.

// "4-3-3 ofensivo" -> [4, 3, 3]
export const lineasDe = (formacion) => formacion.split(" ")[0].split("-").map(Number);

// Texto de ayuda: "4 defensas · 3 medios · 3 delanteros" (con tres líneas) o "3 · 4 · 2 · 1"
export function describirLineas(lineas) {
  if (lineas.length === 3) return `${lineas[0]} defensas · ${lineas[1]} medios · ${lineas[2]} delanteros`;
  return `${lineas.join(" · ")} (de la defensa al ataque)`;
}

// Revisa lo que escribe el usuario. Devuelve { error } o { lineas, clave }.
export function analizarFormacion(esquemaTexto, nombreTexto = "") {
  const esquema = esquemaTexto.replace(/\s+/g, "");
  if (!/^\d+(-\d+)+$/.test(esquema)) return { error: "Escribe números separados por guiones, por ejemplo 3-4-2-1." };
  const lineas = esquema.split("-").map(Number);
  if (lineas.length > 6) return { error: "Usa como máximo 6 líneas." };
  if (lineas.some((n) => n < 1)) return { error: "Cada línea necesita al menos 1 jugador." };
  const suma = lineas.reduce((a, b) => a + b, 0);
  if (suma !== 10) return { error: `Suman ${suma} jugadores; deben ser 10 sin contar al portero.` };
  const nombre = nombreTexto.trim().replace(/\s+/g, " ");
  if (nombre.length > 24) return { error: "El nombre puede tener hasta 24 caracteres." };
  return { lineas, clave: nombre ? `${lineas.join("-")} ${nombre}` : lineas.join("-") };
}
