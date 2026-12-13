// Textos de marca (aparecen arriba a la izquierda)
export const MARCA = { nombre: "ONCE", subtitulo: "Valoración · balances" };

// Colores que se usan cuando todavía no hay ningún club
export const COLORES_DEFECTO = { principal: "#b6f24a", secundario: "#e9c46a" };

// Formaciones disponibles en el menú (cada número es una línea, sin contar al portero)
export const FORMACIONES = ["4-3-3", "4-4-2", "4-2-3-1", "3-5-2", "3-4-3", "5-3-2", "4-1-4-1", "4-5-1"];
export const FORMACION_DEFECTO = "4-3-3";

// Posiciones que se pueden elegir para cada jugador
export const POSICIONES = ["POR", "LD", "DFC", "LI", "MCD", "MC", "MCO", "MD", "MI", "ED", "EI", "DC"];

// Posiciones sugeridas para los 11 titulares al crear un club nuevo (orden de un 4-3-3)
export const POSICIONES_DEFECTO = ["POR", "LD", "DFC", "DFC", "LI", "MC", "MC", "MC", "ED", "DC", "EI"];

// Mínimo de suplentes que se piden al cargar una plantilla
export const MIN_SUPLENTES = 3;

// Máximo de jugadores en el campo a la vez (súbelo si quieres más flexibilidad)
export const MAX_CAMPO = 11;

// Cada cuántos días se recuerda descargar un respaldo (si ya hay partidos guardados)
export const DIAS_AVISO_RESPALDO = 14;

// ¿La nota del director técnico cuenta en la media del partido y en las medias globales?
// true  = cuenta como una valoración más (mismo peso que un jugador)
// false = el DT se valora aparte y no mueve las medias
export const DT_SUMA_AL_GLOBAL = true;

// Competiciones que se sugieren al anotar un partido (además de las que ya hayas usado).
// Es solo una anotación: no cambia el valor del partido ni separa el historial.
export const COMPETICIONES_SUGERIDAS = ["Liga", "Copa", "Amistoso", "Competición internacional"];

// Tipos de equipo que se pueden crear
export const TIPOS = [
  { valor: "club", nombre: "Club" },
  { valor: "seleccion", nombre: "Selección nacional" },
];

// Motivos para bloquear a un jugador (no se puede valorar mientras esté bloqueado)
export const MOTIVOS_BLOQUEO = ["Lesión", "Sanción", "Otro"];

// ¿Hay que anotar el resultado para poder guardar una pizarra?
// false = es opcional (si se anota, hay que completar los dos lados)
export const RESULTADO_OBLIGATORIO = false;

// Guardado automático: lo que cambia muchas veces seguidas (escribir en un campo, mover jugadores, poner notas)
// se guarda cuando pasa este tiempo sin nuevos cambios. Las acciones puntuales (guardar un partido, un club,
// importar un respaldo...) se guardan al instante, y todo se guarda también al ocultar o cerrar la pestaña.
export const ESPERA_GUARDADO_MS = 500;
