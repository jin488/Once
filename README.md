# Valoración de plantillas

Web personal para cargar la plantilla de un club, valorar a los jugadores tras un partido y ver las medias a lo largo de la temporada.

## Cómo arrancarla

```bash
npm install
npm run dev
```

Abre **http://localhost:5173**. El puerto está fijo: si estuviera ocupado, Vite avisa en vez de abrir otro (los datos del navegador se guardan por dirección, así que otro puerto significaría ver la web vacía). Abre siempre la misma dirección y el mismo navegador.

## Dónde está cada cosa

| Archivo | Para qué sirve |
| --- | --- |
| `src/config.js` | Nombre de la marca, formaciones, posiciones y colores por defecto |
| `src/store.jsx` | Todo el estado (clubes, partidos, pizarra) y las acciones |
| `src/storage.js` | Guardado en el navegador (IndexedDB) y respaldo en archivo |
| `src/pizarra.js` | Qué pasa al mover jugadores: intercambiar, reemplazar, entrar y salir del campo |
| `src/exportar.js` | Genera la imagen PNG de una pizarra o de un partido guardado |
| `src/datos.js` | Estructura de los datos guardados, versión y migraciones |
| `src/formaciones.js` | Reglas para crear formaciones propias |
| `src/stats.js` | Cálculo de medias y ranking |
| `src/utils.js` | Funciones sueltas (formaciones, temporada, compresión de fotos) |
| `src/pages/` | Las pantallas: Home, Clubes, NuevaPlantilla, Anteriores, Comparar |
| `src/components/` | Pizarra (campo + banquillo), barra del club, foto editable, ventanas Agregar jugador, Agregar DT y Formaciones |
| `src/styles.css` | Todos los estilos (los colores están arriba en `:root`) |

## Datos

Se guardan en el navegador de este dispositivo. Usa **Respaldo → Descargar respaldo** de vez en cuando; ese archivo también sirve para pasar los datos a otro dispositivo o a un amigo.

## Guardado automático

Los cambios frecuentes (escribir, mover jugadores) se guardan tras una pausa de medio segundo, y todo lo demás al instante; también al ocultar o cerrar la pestaña. La cabecera muestra si está "Guardado" y avisa si algo falla. La pausa se cambia en `ESPERA_GUARDADO_MS` (`src/config.js`).

## Respaldo

La web avisa si pasaron 14 días sin descargar un respaldo (el número se cambia en `DIAS_AVISO_RESPALDO`, en `src/config.js`). Los datos guardados llevan un número de versión (`VERSION` en `src/store.jsx`) para poder migrarlos si algún día cambia el formato o la base de datos.

El detalle de cada cambio está en `CHANGELOG.md`.
