import { useEffect, useState } from "react";

// En el teléfono en vertical la cancha se dibuja "de pie": el arco propio abajo y el ataque arriba.
// Los datos guardados NO cambian: cada jugador sigue teniendo su posición (x, y) en la cancha horizontal
//   x = largo (0 = su arco, 100 = el arco rival)    y = ancho (0 = arriba en la cancha horizontal)
// y solo se traducen a la hora de dibujar y de soltar un jugador. El lateral derecho queda a la derecha.
//
// Importante: esta condición es la misma que la de `@media ... (orientation: portrait)` del final de styles.css
// (la que cambia la forma de .campo). Si se cambia una, hay que cambiar la otra.
const CONSULTA = "(max-width: 700px) and (orientation: portrait)";

export function useCanchaVertical() {
  const [vertical, setVertical] = useState(() => window.matchMedia(CONSULTA).matches);
  useEffect(() => {
    const m = window.matchMedia(CONSULTA);
    const alCambiar = () => setVertical(m.matches);
    m.addEventListener("change", alCambiar);
    alCambiar();
    return () => m.removeEventListener("change", alCambiar);
  }, []);
  return vertical;
}

// De la posición guardada (x, y) a la posición en pantalla (% desde la izquierda y desde arriba)
export const aPantalla = (x, y, vertical) => (vertical ? { left: 100 - y, top: 100 - x } : { left: x, top: y });

// Al revés: de un punto de la pantalla (%) a la posición que se guarda
export const deCancha = (left, top, vertical) => (vertical ? { x: 100 - top, y: 100 - left } : { x: left, y: top });
