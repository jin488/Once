# Historial de cambios

## Fase 3 · Punto 6: guardado con una pequeña espera

### Qué pasaba
Cada cambio de la web (cada letra escrita en un campo, cada jugador movido) reescribía **todos los datos** del navegador, fotos incluidas. Con una plantilla pesada eso frenaba la escritura, y si un guardado fallaba (por ejemplo, por falta de espacio) la web no se enteraba y no avisaba. Además, al abrir la web sin tocar nada ya se escribía una vez de más.

### Qué hace ahora
- **Lo que ocurre muchas veces seguidas** (escribir en un campo, mover jugadores, poner notas) se guarda cuando pasan **0,5 segundos sin nuevos cambios**. La espera se cambia en `ESPERA_GUARDADO_MS`, en `src/config.js`.
- **Las acciones puntuales se guardan al instante**: guardar un partido o una edición, crear, editar o eliminar un club, importar un respaldo, bloquear o habilitar un jugador, agregar jugadores, directores técnicos o formaciones, gestionar rivales.
- **Al ocultar o cerrar la pestaña se guarda de inmediato** todo lo pendiente, de modo que no se pierde lo último que escribiste. El respaldo que descargas siempre incluye también lo pendiente.
- **Un cambio hecho mientras se estaba guardando no se pierde**: se guarda a continuación.
- **Abrir la web ya no escribe** nada si no hay cambios (solo se vuelve a guardar al abrir si hubo que convertir datos de una versión anterior).
- **Indicador de guardado** en la cabecera: "✓ Guardado" o "Guardando…".
- **Si guardar falla**, la cabecera muestra "⚠ No se pudo guardar" con un botón **Reintentar**, aparece un aviso que sugiere descargar un respaldo, la web reintenta sola cada 8 segundos y, si intentas cerrar la pestaña con cambios sin guardar, el navegador pregunta antes.

### Medición con una plantilla pesada (100 fotos, unos 890 KB), escribiendo 39 caracteres
| | Antes | Después |
|---|---|---|
| Escrituras completas | 39 | 1 |
| Tiempo de la página guardando | 366 ms | 9 ms |
| Tiempo total de tecleo | 2481 ms | 1540 ms |
| Escrituras al abrir sin tocar nada | 1 | 0 |

### Límite que conviene conocer
Si el navegador se cierra de golpe (un cuelgue, un corte de luz) en los 0,5 s posteriores a un cambio, ese último cambio puede perderse. Antes también existía una ventana, aunque más corta. Al cerrar o cambiar de pestaña con normalidad, se guarda siempre.

### Archivos
`store.jsx`, `App.jsx`, `config.js`, `styles.css`.

## Fase 3 · Punto 5 (ajuste): formato del cruce en el historial

- **El problema:** la lista de partidos mostraba "[escudo del rival] vs Belgrano", con lo que el escudo parecía ser del equipo local y la información quedaba mezclada.
- **El formato nuevo** es el mismo de la imagen exportada: **[escudo del club] River Plate · 3-0 · Belgrano [escudo del rival]**. El marcador va en el centro (con color según ganó, empató o perdió) y, si no hay resultado, en su lugar se muestra "vs". Un equipo sin imagen muestra su inicial. Los nombres largos se recortan con "…".
- **Alineación:** las columnas de competición y formación tienen ancho fijo, así el marcador queda en la misma posición en todas las filas.
- **Se adapta al ancho de la lista.** Con poco espacio se esconde primero la competición y luego la formación (ambas se ven al abrir el partido, donde ahora también aparece la formación), de modo que el cruce nunca quede apretado ni se monten los elementos.
- El mismo formato se usa en el título de cada plantilla del comparador.
- Archivos: `components/Cruce.jsx` (nuevo), `pages/Anteriores.jsx`, `pages/Comparar.jsx`, `styles.css`.

## Fase 3 · Punto 5: editar partidos guardados y gestionar rivales

### Editar un partido guardado
- En **Plantillas anteriores**, el detalle de cada partido tiene el botón **Editar partido**. El partido se abre en la pizarra, con las mismas herramientas de siempre: se puede corregir el rival (y su imagen), la fecha, la competición, el resultado, la formación, el director técnico y su nota, las notas de los jugadores, quién jugó y dónde estaba cada uno, y agregar un jugador.
- Un banner avisa de que se está editando; los botones pasan a ser **Guardar cambios** y **Cancelar edición** (con confirmación). Se aplican las mismas validaciones (director técnico, rival, fecha, resultado completo).
- **Tu pizarra en curso no se toca**: la edición vive aparte. Tampoco se toca nada hasta que pulses Guardar cambios.
- Al guardar, el partido se actualiza **en su mismo sitio** (mismo registro, sin duplicarse), la temporada se recalcula con la fecha, se vuelve al historial y se muestra un aviso.
- **La edición sobrevive a recargar la página.** Si te vas sin guardar, el historial muestra un aviso con **Continuar** y **Descartar**. Empezar a editar otro partido con una edición pendiente pide confirmación. Borrar el partido que se editaba, o el club, descarta la edición.
- **Casos del pasado que se respetan:**
  - Un jugador que ya no está en la plantilla aparece (desde la copia que guardó el partido), se puede valorar y se conserva al guardar.
  - Un director técnico que ya no está en el club se muestra como tal y se conserva.
  - Un jugador bloqueado hoy se puede corregir: el bloqueo es un estado actual y no rige en el pasado (en esta pantalla no se ofrece bloquear).
- La imagen exportada desde la edición refleja lo que estás corrigiendo.

### Gestionar rivales (botón en Plantillas anteriores)
- Lista de la biblioteca con los partidos de cada rival.
- **Renombrar** actualiza el nombre en todos sus partidos. Si el nombre nuevo ya es de otro rival, se **unen** (con confirmación): los partidos pasan al que ya existía, que conserva su imagen o, si no tiene, hereda la del que se une.
- **Cambiar o quitar la imagen** de un rival. Las pizarras que usan ese rival se actualizan, para que al guardar no se pise la imagen nueva con una vieja.
- **Quitar** un rival solo se permite si ningún partido lo usa.

### Otros
- Aviso breve sobre cualquier pantalla (por ejemplo, al guardar una edición).
- No hace falta migrar datos (la edición es un campo nuevo y opcional).
- Archivos: `datos.js` (edición y rivales), `store.jsx`, `pizarra.js`, `pages/Home.jsx`, `pages/Anteriores.jsx`, `components/RivalesModal.jsx` (nuevo), `App.jsx`, `styles.css`.

## Fase 3 · Punto 4 (ajustes): hueco, transición y botón de cerrar

- **Hueco bajo la plantilla (corregido).** Con el panel cerrado, su contenido seguía maquetándose con ancho cero y los textos se partían: la caja invisible llegaba a medir más de 1500 px de alto y estiraba la página (266 px de hueco con un jugador seleccionado, en lugar de los 67 normales). Ahora el panel conserva siempre su ancho por dentro y el envoltorio cerrado mide 0 de alto, así que no hay hueco ni abierto ni cerrado.
- **Transición más suave.** Antes el panel cambiaba de ancho con su contenido reacomodándose en cada fotograma. Ahora:
  - Se anima solo el ancho del envoltorio; el panel de dentro no cambia de forma (ancho y alto fijos durante toda la animación).
  - Entra y sale con una curva suave (arranca despacio, acelera y frena) de medio segundo, y el contenido se desvanece y se desliza. Duración y curva se cambian en `--duracion-panel` y `--curva-panel` (inicio de `styles.css` del bloque "Panel de formación").
  - Si el sistema tiene activada la opción de reducir movimiento, no hay animación.
- **Pestaña y botón de cerrar.** Con el panel abierto la pestaña lateral desaparece (se recoge mientras el panel entra) y el panel trae su propio botón de menú (tres líneas) en la esquina superior derecha para recogerlo, como en tu referencia. Al cerrarse, la pestaña vuelve.
- Archivos: `components/IconoMenu.jsx` (nuevo), `components/PestanaLateral.jsx`, `pages/Home.jsx`, `styles.css`.

## Fase 3 · Punto 4: panel de formación como pestaña desplegable

- El panel derecho (formación, lista "En el campo" y jugador seleccionado) se recoge en una **pestaña vertical** pegada al borde derecho, con ícono de ajustes y una flecha que indica hacia dónde se abre. **Por defecto está cerrado**, así que la pizarra ocupa todo el ancho (unos 340 px más de campo).
- Se abre y se cierra con la pestaña (es un botón accesible, con estado abierto/cerrado), y **recuerda cómo lo dejaste** al recargar.
- **Se abre solo al tocar un jugador del campo, un suplente o al director técnico** (y al agregar un jugador o un DT), para valorarlo sin pasos extra. Tocar significa clic sin arrastrar: **arrastrar un jugador no abre el panel**, así el campo no cambia de tamaño a mitad del gesto.
- Con el panel cerrado, la formación sigue visible junto a los botones de la pizarra ("Formación 4-3-3").
- Cerrado, el panel no ocupa lugar y no se puede enfocar con el teclado. La apertura y el cierre son animados.
- En pantalla completa no hay pestaña ni panel, y al salir se conserva el estado.
- Se mantiene fuera del código el párrafo "Completa rival y fecha antes de guardar la valoración." de la tarjeta del rival, que se eliminó a mano en `Home.jsx`.
- Archivos: `components/PestanaLateral.jsx` (nuevo), `components/Pizarra.jsx`, `pages/Home.jsx`, `styles.css`.

## Fase 3 · Punto 3 (ajustes): marcador y formato de la imagen

- **Parte superior de la pizarra:** el marcador sale de la tarjeta del rival y pasa a un **tercer bloque**, debajo de las dos tarjetas, centrado, con el ancho de ambas juntas y el alto justo. La tarjeta del rival queda con escudo, nombre, fecha y competición.
- **Imagen exportada:** el formato es ahora **[escudo] 3 – 2 [escudo]**, con el nombre de cada equipo debajo de su escudo. La fecha, la formación, la competición y el director técnico quedan a la izquierda, y la media a la derecha. Si no hay resultado, el centro muestra "vs".
- Archivos: `pages/Home.jsx`, `exportar.js`, `styles.css`.

## Fase 3 · Punto 3: imagen del rival, resultado y nueva parte superior

### Nueva disposición de la parte superior de la pizarra
- Dos tarjetas lado a lado, como en tu diseño, cada una con su etiqueta "Datos de registro":
  - **Director técnico:** foto, nombre, nota, selector si hay varios y botón para agregar uno.
  - **Equipo rival:** escudo, nombre, fecha, resultado y competición (opcional).
- En pantalla completa estas tarjetas se ocultan, igual que antes.

### Imagen del rival
- El escudo del rival se carga igual que las demás fotos: archivo, **pegar** (Ctrl+V con el ratón encima, o el botón "Pegar") o arrastrar.
- Hay una **biblioteca de rivales** que se rellena sola al guardar partidos. Al escribir el nombre aparecen sugerencias de los rivales ya usados, y al elegir uno se recupera su imagen. La búsqueda ignora mayúsculas, acentos y espacios de más, así que "boca" y "Boca" son el mismo rival y el partido se guarda con el nombre de la biblioteca.
- Si cambias el nombre a otro rival, la imagen del anterior se quita. Si cargas la imagen antes de escribir el nombre de un rival nuevo, se conserva.
- La imagen se guarda una sola vez en la biblioteca (no en cada partido). Si la actualizas, el historial se actualiza.
- Aparece en la lista del historial, y en la imagen exportada.

### Resultado del partido
- Dos casillas con los goles de cada lado. Es opcional, pero si se anota hay que completar los dos lados. Si prefieres que sea obligatorio: `RESULTADO_OBLIGATORIO = true` en `config.js`.
- Se muestra en el historial (con color: verde ganó, gris empató, rojo perdió), en el detalle, en el comparador y en la imagen exportada.
- El historial suma el registro de **ganados, empatados y perdidos** de los partidos con resultado.

### Imagen exportada
- Cabecera rediseñada (ver los ajustes de arriba): marcador entre los dos escudos, media y director técnico.
- Si todavía no hay notas, muestra "sin notas" en lugar de una barra verde.

### Datos
- Migración a la versión 4: se crea la biblioteca de rivales con los nombres que ya usaste (sin imagen) y los partidos reciben el resultado vacío.
- Archivos: `datos.js`, `store.jsx`, `stats.js`, `exportar.js`, `utils.js`, `config.js`, `pages/Home.jsx`, `pages/Anteriores.jsx`, `pages/Comparar.jsx`, `styles.css`.

## Fase 3 · Punto 2: bloquear jugador

- Un jugador se puede **bloquear** (lesión, sanción u otro motivo) sin borrarlo de la plantilla. Un jugador bloqueado no se puede valorar.
- **Dónde se bloquea:**
  - En la pizarra: al elegir un jugador, el botón "Bloquear jugador" pide el motivo. Es la vía recomendada durante un partido, porque no toca el resto de la pizarra.
  - En "Editar plantilla": un candado en la fila de cada jugador, con su motivo.
- **Cómo se ve:** en la pizarra aparece atenuado, con la etiqueta "bloqueado" en lugar de la nota, y con un candado en la lista "En el campo". Su panel muestra el motivo y un botón **Habilitar jugador**; no hay casilla de nota.
- **Se puede seguir moviendo** (por ejemplo, para mandarlo al banquillo).
- Si el jugador tenía una nota en la pizarra en curso, **se descarta al bloquearlo**.
- **El historial no cambia:** las notas de partidos pasados siguen contando en el ranking y las medias.
- **La imagen exportada** muestra el candado y "bloqueado" solo en la pizarra en curso, y solo si el jugador no tiene nota. Los partidos guardados se exportan sin candados, porque el bloqueo es un estado actual y no debe reescribir el pasado.
- **Aviso:** guardar cambios desde "Editar plantilla" reinicia la pizarra en curso (comportamiento anterior), así que las notas aún sin guardar se pierden. Para bloquear a mitad de una valoración, usa el botón de la pizarra.
- No requiere migración (los jugadores sin el campo cuentan como no bloqueados).
- Archivos: `pizarra.js` (`conBloqueo`), `store.jsx`, `components/Candado.jsx`, `components/Pizarra.jsx`, `pages/Home.jsx`, `pages/NuevaPlantilla.jsx`, `exportar.js`, `config.js`, `styles.css`.

## Fase 3 · Punto 1: historial independiente de las fichas

- Cada partido guarda ahora una **copia de sus jugadores** (nombre, apellido, dorsal, posición). Si un jugador se quita de la plantilla, sigue apareciendo en los partidos donde jugó: en el detalle, el ranking, el comparador y la imagen exportada, marcado como "(fuera de la plantilla)".
- Mientras el jugador siga en la plantilla se usa su ficha actual, así que corregir una errata de nombre actualiza todo el historial.
- **Quitar un suplente con historial** pide confirmación y dice en cuántos partidos aparece.
- **Cambiar el apellido de un jugador con historial por uno muy distinto** (más de 2 letras de diferencia) pregunta si es otra persona. Aceptar le da una identidad nueva y conserva al anterior en su historial; Cancelar lo trata como el mismo jugador con el nombre corregido. Las erratas pequeñas no preguntan nada.
- **Migración a la versión 3:** los partidos existentes reciben su copia con los datos que los jugadores tienen hoy en el club. Un jugador que ya se había quitado antes de actualizar no se puede recuperar y se muestra como "Jugador eliminado".
- Limitación: la copia no incluye la foto, así que en la imagen exportada de un partido antiguo un jugador que ya no está en la plantilla aparece sin foto.
- Archivos: `datos.js` (`copiaDeJugadores`, migración v3), `stats.js` (`fichaEnPartido`), `store.jsx`, `exportar.js`, `utils.js`, `pages/Anteriores.jsx`, `pages/Comparar.jsx`, `pages/NuevaPlantilla.jsx`.

## Ajustes posteriores a la fase 3

### Borrar formaciones
- **Causa del problema:** "Quitar" sacaba la formación de la lista, pero la pizarra seguía usándola y el selector la mostraba igual (también tras recargar).
- Quitar una formación ahora devuelve a una formación normal todo lo que la usaba: la pizarra en curso (los jugadores se recolocan) y la formación habitual de los clubes. Los partidos ya guardados conservan su formación.
- Botón **Quitar esta formación** junto al selector (aparece solo si la formación elegida es propia). Si está en uso, pide confirmación y avisa a cuál vuelve.
- La ventana "Añadir formación" muestra una **vista previa del dibujo** (portero a la izquierda, ataque a la derecha) para detectar un orden equivocado antes de guardar.
- Al abrir la web, una pizarra o un club que use una formación que ya no está en la lista vuelve a una formación normal (arregla el estado atascado que dejó la versión anterior).
- Archivos: `datos.js` (`sinFormacion`, `migrar`), `store.jsx`, `components/FormacionesModal.jsx`, `pages/Home.jsx`.

### Pantalla completa más limpia
- Muestra solo la cancha, el banquillo (en columna a la derecha) y los botones Copiar imagen, Exportar imagen y Salir (Esc).
- Ya no incluye el director técnico, el selector de formación, la lista ni el panel de nota. Para valorar, cambiar de DT o de formación se sale del modo.
- La cancha ocupa casi toda la ventana (en 1440×900: de 880×570 a 1204×780 px) y los círculos y textos crecen con ella.
- Archivos: `pages/Home.jsx`, `styles.css`.

## Fase 3

### 1. Pantalla completa de la plantilla
- Botón **⛶ Pantalla completa** sobre el campo. La pizarra cubre toda la ventana (y, si el navegador lo permite, también oculta su barra).
- Se mantiene todo lo que se mueve: arrastrar, intercambiar, reemplazar desde el banquillo, sacar al banquillo.
- Dentro hay: campo ajustado a la altura de la ventana, banquillo, ficha del DT, selector de formación, panel de nota y botones Copiar / Exportar imagen.
- Los datos del partido (rival, fecha, competición) y "Guardar pizarra" quedan fuera de este modo: se completan al salir.
- Se sale con **Esc** o con el botón. Los avisos flotan abajo para no mover el campo.
- Archivos: `pages/Home.jsx`, `styles.css`.

### 2. Clubes individualizados y competición
- Nueva pantalla **Clubes**: tarjeta por equipo (escudo, tipo, país, partidos, media global) con Abrir pizarra, Historial, Editar y Eliminar. Filtro por tipo.
- Cada club o selección tiene su propia plantilla, DT, pizarra e historial. Eliminar pide confirmación porque borra su historial.
- Nuevos campos al crear o editar: **tipo** (club o selección nacional) y **país** (opcional).
- Menú: "Plantilla · Clubes · Nuevo club · Plantillas anteriores".
- **Competición (opcional)** en cada partido: es solo una anotación visible en el historial, el comparador y la imagen. No separa el historial ni cambia el valor del partido. Se sugieren Liga, Copa, Amistoso y las que ya hayas usado (`COMPETICIONES_SUGERIDAS` en `config.js`).
- Archivos: `pages/Clubes.jsx`, `pages/NuevaPlantilla.jsx`, `pages/Anteriores.jsx`, `components/BarraClub.jsx`, `App.jsx`.

### 3. Foto y puntaje del director técnico
- El DT es una ficha propia (nombre y foto, con los mismos modos de carga que los jugadores). Cada club puede tener varios.
- Se valora de 0 a 10 como un jugador y **suma a la media del partido y a las globales** con el mismo peso. Para que no sume: `DT_SUMA_AL_GLOBAL = false` en `config.js`.
- Se elige o agrega desde la pizarra o desde "Editar plantilla". Al cambiar de DT en una pizarra, la nota del anterior no pasa al nuevo.
- Aparece en la imagen exportada (foto, nota y nombre) y el historial muestra un **ranking de directores técnicos** (partidos dirigidos y media de sus notas).
- Cada partido guarda el nombre del DT, así que el historial no se altera si luego se quita de la ficha del club.
- Archivos: `components/AgregarDT.jsx`, `stats.js`, `exportar.js`, `pages/Home.jsx`.

### 4. Añadir formaciones
- **+ Añadir formación** en el selector: escribes el esquema (por ejemplo 3-4-2-1) y un nombre opcional ("ofensivo").
- Se valida que sean entre 2 y 6 líneas y que sumen 10 jugadores de campo; el campo se dibuja solo.
- Queda disponible en todos los clubes y se aplica a la pizarra actual. Se puede quitar de la lista sin alterar el historial.
- La formación se guarda como texto (`"3-4-2-1 ofensivo"`); los números dibujan el campo.
- Archivos: `formaciones.js`, `components/FormacionesModal.jsx`.

### 5. Migración de datos (versión 2)
- Al abrir, los datos de la versión 1 se convierten solos: cada DT escrito como texto pasa a ser una ficha (se unifican los nombres iguales sin importar mayúsculas), los clubes reciben tipo "club" y los partidos reciben competición vacía.
- Archivos: `datos.js` (aquí viven `VERSION` y `migrar`).
- **Descarga un respaldo antes de actualizar.**

## Fase 2
Exportar imagen, comparar plantillas, agregar jugador suelto, copiar imagen al portapapeles, puerto fijo, versión de datos y aviso de respaldo.

## Fase 1
Pizarra con jugadores movibles, casillas arrastrables en Nueva plantilla, banquillo, guardado en IndexedDB y respaldo en JSON.
