import { NavLink, Route, Routes, useLocation } from "react-router-dom";
import { useEffect, useState } from "react";
import { useDatos } from "./store.jsx";
import { MARCA, COLORES_DEFECTO, DIAS_AVISO_RESPALDO } from "./config.js";
import { descargarRespaldo, leerRespaldo } from "./storage.js";
import { iconoSvg } from "./utils.js";
import Home from "./pages/Home.jsx";
import NuevaPlantilla from "./pages/NuevaPlantilla.jsx";
import Anteriores from "./pages/Anteriores.jsx";
import Comparar from "./pages/Comparar.jsx";
import Clubes from "./pages/Clubes.jsx";

// Nombre de cada sección en el título de la pestaña
const SECCIONES = { "/": "Plantilla", "/clubes": "Clubes", "/nueva": "Nuevo club", "/anteriores": "Plantillas anteriores", "/comparar": "Comparar plantillas" };

export default function App() {
  const { cargado, datos, club, cambiarClub, importarTodo, marcarRespaldo, aviso, estadoGuardado, reintentarGuardado, edicion } = useDatos();
  const { search, pathname } = useLocation();
  const [ocultarAviso, setOcultarAviso] = useState(false);

  // Título de la pestaña: sección y club activo (con ⚠ delante si falla el guardado)
  useEffect(() => {
    const seccion =
      pathname === "/nueva" && search.includes("editar") ? "Editar plantilla" : pathname === "/" && edicion ? "Editar partido" : SECCIONES[pathname] ?? "Valoración";
    document.title = `${estadoGuardado === "error" ? "⚠ " : ""}${seccion}${club ? ` · ${club.nombre}` : ""} | ${MARCA.nombre}`;
  }, [pathname, search, club?.nombre, edicion, estadoGuardado]);

  // Ícono de la pestaña: con el color principal del club activo
  useEffect(() => {
    let enlace = document.querySelector('link[rel="icon"][type="image/svg+xml"]');
    if (!enlace) {
      enlace = document.createElement("link");
      enlace.rel = "icon";
      enlace.type = "image/svg+xml";
      enlace.setAttribute("sizes", "any");
      document.head.appendChild(enlace);
    }
    enlace.href = iconoSvg((club?.colores ?? COLORES_DEFECTO).principal);
  }, [club?.colores?.principal]);

  if (!cargado) return <p className="cargando">Cargando…</p>;

  // Los colores del club activo cambian el aspecto de toda la web
  const colores = club?.colores || COLORES_DEFECTO;
  const estilo = { "--acento": colores.principal, "--acento2": colores.secundario };

  // Descarga el respaldo y anota la fecha
  function descargar() {
    descargarRespaldo(datos);
    marcarRespaldo();
  }

  // Aviso: hay partidos guardados y hace tiempo (o nunca) que no se descarga un respaldo
  const dias = datos.ultimoRespaldo ? Math.floor((Date.now() - new Date(datos.ultimoRespaldo)) / 86400000) : null;
  const hayQueRespaldar = datos.partidos.length > 0 && (dias === null || dias >= DIAS_AVISO_RESPALDO) && !ocultarAviso;

  async function importar(e) {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    try {
      const nuevos = await leerRespaldo(archivo);
      if (!Array.isArray(nuevos.clubes)) throw new Error("formato");
      if (confirm("Esto reemplaza todos los datos actuales. ¿Continuar?")) importarTodo(nuevos);
    } catch {
      alert("El archivo no es un respaldo válido.");
    }
  }

  const claseNav = ({ isActive }) => (isActive ? "activo" : "");

  return (
    <div className="app" style={estilo}>
      <header className="cabecera">
        <div className="marca"><b>{MARCA.nombre}</b><small>{MARCA.subtitulo}</small></div>
        <nav>
          <NavLink to="/" end className={claseNav}>Plantilla</NavLink>
          <NavLink to="/clubes" className={claseNav}>Clubes</NavLink>
          <NavLink to="/nueva" className={claseNav}>Nuevo club</NavLink>
          <NavLink to="/anteriores" className={claseNav}>Plantillas anteriores</NavLink>
        </nav>
        <div className="herramientas">
          {datos.clubes.length > 0 && (
            <select value={datos.clubActivoId || ""} onChange={(e) => cambiarClub(e.target.value)} aria-label="Club activo">
              {datos.clubes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
            </select>
          )}
          <span className={`estado-guardado ${estadoGuardado}`} role="status" aria-live="polite">
            {estadoGuardado === "guardado" && <>✓<span className="estado-palabra"> Guardado</span></>}
            {(estadoGuardado === "pendiente" || estadoGuardado === "guardando") && "Guardando…"}
            {estadoGuardado === "error" && (
              <>
                ⚠ No se pudo guardar
                <button type="button" className="boton chico" onClick={reintentarGuardado}>Reintentar</button>
              </>
            )}
          </span>
          <details className="respaldo">
            <summary>Respaldo</summary>
            <div>
              <button className="boton chico" onClick={descargar}>Descargar respaldo</button>
              <label className="boton chico">Importar respaldo<input type="file" accept=".json" hidden onChange={importar} /></label>
            </div>
          </details>
        </div>
      </header>

      <main>
        {hayQueRespaldar && (
          <div className="aviso">
            <span>
              {dias === null ? "Todavía no descargaste ningún respaldo de tus datos." : `Hace ${dias} días que no descargas un respaldo.`}
            </span>
            <span className="acciones">
              <button className="boton chico primario" onClick={descargar}>Descargar respaldo</button>
              <button className="boton chico" onClick={() => setOcultarAviso(true)}>Ahora no</button>
            </span>
          </div>
        )}
        <Routes>
          <Route path="/" element={<Home />} />
          {/* La key reinicia el formulario al pasar de "Nueva" a "Editar" */}
          <Route path="/nueva" element={<NuevaPlantilla key={search + (club?.id || "")} />} />
          <Route path="/anteriores" element={<Anteriores />} />
          <Route path="/comparar" element={<Comparar />} />
          <Route path="/clubes" element={<Clubes />} />
        </Routes>
      </main>

      {aviso && <div className="toast" role="status">{aviso}</div>}
    </div>
  );
}
