import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useDatos } from "../store.jsx";
import { TIPOS, FORMACION_DEFECTO, POSICIONES, POSICIONES_DEFECTO, COLORES_DEFECTO, MIN_SUPLENTES, MOTIVOS_BLOQUEO } from "../config.js";
import { uid, sinAcentos, distanciaEdicion } from "../utils.js";
import FotoEditable from "../components/FotoEditable.jsx";
import Candado from "../components/Candado.jsx";

const jugadorVacio = (posicion) => ({ id: uid(), nombre: "", apellido: "", dorsal: "", posicion, foto: null, notaExtra: "", bloqueado: false, motivoBloqueo: "" });

const dtVacio = () => ({ id: uid(), nombre: "", foto: null });

// Formulario en blanco, o con los datos del club si se está editando
function formularioInicial(club) {
  if (club) {
    const buscar = (id) => club.jugadores.find((j) => j.id === id);
    return {
      id: club.id, nombre: club.nombre, colores: club.colores, escudo: club.escudo,
      tipo: club.tipo ?? "club", pais: club.pais ?? "", dts: club.dts ?? [],
      formacion: club.formacion || FORMACION_DEFECTO,
      titulares: club.alineacion.map(buscar),
      suplentes: club.suplentes.map(buscar),
    };
  }
  return {
    id: uid(), nombre: "", colores: { ...COLORES_DEFECTO }, escudo: null, formacion: FORMACION_DEFECTO,
    tipo: "club", pais: "", dts: [dtVacio()],
    titulares: POSICIONES_DEFECTO.map(jugadorVacio),
    suplentes: Array.from({ length: MIN_SUPLENTES }, () => jugadorVacio("MC")),
  };
}

// Casilla de un jugador. El asa ⠿ sirve para arrastrarla.
// data-fila / data-lista / data-indice permiten saber sobre qué casilla se suelta.
function FilaJugador({ etiqueta, j, lista, indice, estado, agarre, alCambiar, alQuitar }) {
  return (
    <div className={`fila-jugador ${estado}`} data-fila="1" data-lista={lista} data-indice={indice}>
      <button type="button" className="asa" title="Arrastra para mover esta casilla" {...agarre}>⠿</button>
      <FotoEditable src={j.foto} alCambiar={(foto) => alCambiar({ foto })} />
      <span className="slot">{etiqueta}</span>
      <input className="f-nombre" placeholder="Nombre" value={j.nombre} onChange={(e) => alCambiar({ nombre: e.target.value })} />
      <input className="f-apellido" placeholder="Apellido" value={j.apellido} onChange={(e) => alCambiar({ apellido: e.target.value })} />
      <input className="corto" type="number" min="1" max="99" placeholder="Nº" value={j.dorsal} onChange={(e) => alCambiar({ dorsal: e.target.value })} />
      <select className="f-pos" value={j.posicion} onChange={(e) => alCambiar({ posicion: e.target.value })}>
        {POSICIONES.map((p) => <option key={p}>{p}</option>)}
      </select>
      <button
        type="button"
        className={`boton chico candado ${j.bloqueado ? "activo" : ""}`}
        title={j.bloqueado ? "Habilitar jugador" : "Bloquear jugador (lesión, sanción…)"}
        aria-pressed={!!j.bloqueado}
        onClick={() => alCambiar({ bloqueado: !j.bloqueado, motivoBloqueo: j.bloqueado ? "" : MOTIVOS_BLOQUEO[0] })}
      >
        <Candado tam={16} />
      </button>
      <input className="f-nota" placeholder="Nota extra (opcional)" value={j.notaExtra} onChange={(e) => alCambiar({ notaExtra: e.target.value })} />
      {alQuitar && <button type="button" className="boton chico f-quitar" onClick={alQuitar}>Quitar</button>}
      {j.bloqueado && (
        <div className="bloqueo-fila">
          <Candado tam={14} />
          <span className="suave">Bloqueado: no se puede valorar. Motivo</span>
          <select value={j.motivoBloqueo || MOTIVOS_BLOQUEO[0]} onChange={(e) => alCambiar({ motivoBloqueo: e.target.value })} aria-label="Motivo del bloqueo">
            {MOTIVOS_BLOQUEO.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
      )}
    </div>
  );
}

export default function NuevaPlantilla() {
  const { club, guardarClub, todasFormaciones, datos } = useDatos();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const editando = params.get("editar") === "1" && club;

  const [f, setF] = useState(() => formularioInicial(editando ? club : null));
  const [errores, setErrores] = useState([]);
  const [arrastre, setArrastre] = useState(null); // { lista, indice } casilla que se está moviendo
  const [destino, setDestino] = useState(null); // { lista, indice } casilla sobre la que está

  const cambiar = (parche) => setF((prev) => ({ ...prev, ...parche }));

  // En cuántos partidos guardados de este club aparece un jugador
  const historialDe = (id) =>
    datos.partidos.filter((p) => p.clubId === club?.id && (p.notas[id] != null || p.titulares.some((t) => t.id === id) || p.suplentes.includes(id))).length;

  // Quitar un suplente: si tiene historial, se avisa de que seguirá apareciendo en él
  function quitarSuplente(i) {
    const j = f.suplentes[i];
    const n = editando ? historialDe(j.id) : 0;
    if (n > 0 && !confirm(`${j.nombre} ${j.apellido} aparece en ${n} partido${n > 1 ? "s" : ""} del historial. Seguirá apareciendo allí, pero ya no estará en la plantilla. ¿Quitarlo?`)) return;
    cambiar({ suplentes: f.suplentes.filter((_, k) => k !== i) });
  }
  const cambiarDT = (i, parche) => setF((prev) => ({ ...prev, dts: prev.dts.map((d, k) => (k === i ? { ...d, ...parche } : d)) }));
  const cambiarJugador = (lista, i, parche) =>
    setF((prev) => ({ ...prev, [lista]: prev[lista].map((j, k) => (k === i ? { ...j, ...parche } : j)) }));

  // Mover una casilla:
  //  · dentro de la misma lista: se reordena (sube o baja)
  //  · entre titulares y suplentes: los dos jugadores se intercambian
  function reubicar(origen, dest) {
    setF((prev) => {
      if (origen.lista === dest.lista) {
        const copia = [...prev[origen.lista]];
        const [movido] = copia.splice(origen.indice, 1);
        copia.splice(dest.indice, 0, movido);
        return { ...prev, [origen.lista]: copia };
      }
      const a = [...prev[origen.lista]];
      const b = [...prev[dest.lista]];
      [a[origen.indice], b[dest.indice]] = [b[dest.indice], a[origen.indice]];
      return { ...prev, [origen.lista]: a, [dest.lista]: b };
    });
  }

  // Eventos del asa de cada casilla (funciona con ratón y con el dedo)
  const agarreDe = (lista, indice) => ({
    onPointerDown: (e) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      setArrastre({ lista, indice });
      setDestino(null);
    },
    onPointerMove: (e) => {
      if (!arrastre) return;
      const fila = document.elementFromPoint(e.clientX, e.clientY)?.closest("[data-fila]");
      setDestino(fila ? { lista: fila.dataset.lista, indice: Number(fila.dataset.indice) } : null);
      // Si se acerca al borde de la pantalla, la página se desplaza sola
      if (e.clientY < 90) window.scrollBy(0, -14);
      else if (e.clientY > window.innerHeight - 90) window.scrollBy(0, 14);
    },
    onPointerUp: () => {
      if (arrastre && destino) reubicar(arrastre, destino);
      setArrastre(null);
      setDestino(null);
    },
    onPointerCancel: () => {
      setArrastre(null);
      setDestino(null);
    },
  });

  const estadoDe = (lista, i) => {
    if (arrastre?.lista === lista && arrastre.indice === i) return "arrastrando";
    if (destino?.lista === lista && destino.indice === i) return "destino";
    return "";
  };

  function validar() {
    const e = [];
    const incompleto = (j) => !j.nombre.trim() || !j.apellido.trim() || !j.dorsal;
    const todos = [...f.titulares, ...f.suplentes];
    if (!f.nombre.trim()) e.push("Escribe el nombre del club.");
    if (f.titulares.some(incompleto)) e.push("Completa nombre, apellido y dorsal de los 11 titulares.");
    if (f.suplentes.length < MIN_SUPLENTES || f.suplentes.some(incompleto))
      e.push(`Carga al menos ${MIN_SUPLENTES} suplentes con nombre, apellido y dorsal.`);
    if (new Set(todos.map((j) => Number(j.dorsal))).size !== todos.length) e.push("Hay dorsales repetidos.");
    return e;
  }

  function guardar() {
    const e = validar();
    setErrores(e);
    if (e.length) return;
    // Si a un jugador con historial le cambiaron el apellido por uno muy distinto, probablemente es otra persona:
    // se le da una identidad nueva para no reescribir los partidos del anterior.
    const reemplazos = new Map();
    if (editando) {
      const cambiados = [...f.titulares, ...f.suplentes].filter((j) => {
        const antes = club.jugadores.find((x) => x.id === j.id);
        return antes && distanciaEdicion(sinAcentos(antes.apellido), sinAcentos(j.apellido)) > 2 && historialDe(j.id) > 0;
      });
      if (cambiados.length) {
        const lista = cambiados.map((j) => {
          const antes = club.jugadores.find((x) => x.id === j.id);
          return `· ${antes.nombre} ${antes.apellido}  →  ${j.nombre.trim()} ${j.apellido.trim()}`;
        }).join("\n");
        const sonOtros = confirm(`Cambiaste el apellido de jugadores que ya tienen historial:\n${lista}\n\nAceptar: son personas distintas (el anterior se conserva en el historial).\nCancelar: es el mismo jugador con el nombre corregido.`);
        if (sonOtros) cambiados.forEach((j) => reemplazos.set(j.id, uid()));
      }
    }
    const limpiar = (j) => ({ ...j, id: reemplazos.get(j.id) ?? j.id, nombre: j.nombre.trim(), apellido: j.apellido.trim(), dorsal: Number(j.dorsal) });
    const titulares = f.titulares.map(limpiar);
    const suplentes = f.suplentes.map(limpiar);
    guardarClub({
      id: f.id, nombre: f.nombre.trim(), colores: f.colores, escudo: f.escudo, formacion: f.formacion,
      tipo: f.tipo, pais: f.pais.trim(),
      dts: f.dts.filter((d) => d.nombre.trim()).map((d) => ({ ...d, nombre: d.nombre.trim() })),
      jugadores: [...titulares, ...suplentes],
      alineacion: titulares.map((j) => j.id),
      suplentes: suplentes.map((j) => j.id),
    });
    navigate("/");
  }

  return (
    <>
      <div className="titulo-fila">
        <div>
          <h1>{editando ? `Editar plantilla de ${club.nombre}` : "Nuevo club o selección"}</h1>
          <p className="suave">Carga el club y los jugadores, del portero al último delantero, más el banquillo.</p>
        </div>
        <button className="boton primario" onClick={guardar}>Guardar plantilla</button>
      </div>

      {errores.length > 0 && <ul className="mensaje">{errores.map((e) => <li key={e}>{e}</li>)}</ul>}

      <section className="tarjeta">
        <h3>Club</h3>
        <div className="fila-club">
          <FotoEditable src={f.escudo} etiqueta="Escudo" max={200} tipo="image/png" className="grande" alCambiar={(escudo) => cambiar({ escudo })} />
          <label>Nombre del club
            <input value={f.nombre} onChange={(e) => cambiar({ nombre: e.target.value })} placeholder="Nombre del club" />
          </label>
          <label>Color principal
            <input type="color" value={f.colores.principal} onChange={(e) => cambiar({ colores: { ...f.colores, principal: e.target.value } })} />
          </label>
          <label>Color secundario
            <input type="color" value={f.colores.secundario} onChange={(e) => cambiar({ colores: { ...f.colores, secundario: e.target.value } })} />
          </label>
          <label>Formación habitual
            <select value={f.formacion} onChange={(e) => cambiar({ formacion: e.target.value })}>
              {todasFormaciones.map((fo) => <option key={fo}>{fo}</option>)}
            </select>
          </label>
        </div>
        <div className="fila-tipo">
          <label>Tipo
            <select value={f.tipo} onChange={(e) => cambiar({ tipo: e.target.value })}>
              {TIPOS.map((t) => <option key={t.valor} value={t.valor}>{t.nombre}</option>)}
            </select>
          </label>
          <label>País (opcional)
            <input value={f.pais} onChange={(e) => cambiar({ pais: e.target.value })} placeholder="Ej.: Argentina" />
          </label>
        </div>
      </section>

      <section className="tarjeta">
        <h3>Directores técnicos</h3>
        <p className="ayuda">Puedes cargar más de uno y elegir cuál dirigió cada partido. También se pueden agregar desde la pizarra.</p>
        {f.dts.map((d, i) => (
          <div key={d.id} className="fila-dt">
            <FotoEditable src={d.foto} etiqueta="DT" alCambiar={(foto) => cambiarDT(i, { foto })} />
            <input placeholder="Nombre del director técnico" value={d.nombre} onChange={(e) => cambiarDT(i, { nombre: e.target.value })} />
            <button type="button" className="boton chico" onClick={() => cambiar({ dts: f.dts.filter((_, k) => k !== i) })}>Quitar</button>
          </div>
        ))}
        <button className="boton" onClick={() => cambiar({ dts: [...f.dts, dtVacio()] })}>Agregar director técnico</button>
      </section>

      <div className={arrastre ? "sin-seleccion" : ""}>
        <section className="tarjeta">
          <h3>Titulares</h3>
          <p className="ayuda">
            Arrastra el asa ⠿ de una casilla para subirla o bajarla. Si la sueltas sobre un suplente, los dos se intercambian.
          </p>
          {f.titulares.map((j, i) => (
            <FilaJugador
              key={j.id}
              lista="titulares"
              indice={i}
              etiqueta={i === 0 ? "Portero" : `Titular ${i + 1}`}
              j={j}
              estado={estadoDe("titulares", i)}
              agarre={agarreDe("titulares", i)}
              alCambiar={(p) => cambiarJugador("titulares", i, p)}
            />
          ))}
        </section>

        <section className="tarjeta">
          <h3>Suplentes (mínimo {MIN_SUPLENTES})</h3>
          <p className="ayuda">Para que un suplente reemplace a un titular, arrastra su casilla sobre la del titular.</p>
          {f.suplentes.map((j, i) => (
            <FilaJugador
              key={j.id}
              lista="suplentes"
              indice={i}
              etiqueta={`Suplente ${i + 1}`}
              j={j}
              estado={estadoDe("suplentes", i)}
              agarre={agarreDe("suplentes", i)}
              alCambiar={(p) => cambiarJugador("suplentes", i, p)}
              alQuitar={f.suplentes.length > MIN_SUPLENTES ? () => quitarSuplente(i) : null}
            />
          ))}
          <button className="boton" onClick={() => cambiar({ suplentes: [...f.suplentes, jugadorVacio("MC")] })}>Agregar suplente</button>
        </section>
      </div>
    </>
  );
}
