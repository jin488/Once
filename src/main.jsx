import React from "react";
import { createRoot } from "react-dom/client";
import { HashRouter } from "react-router-dom";
import App from "./App.jsx";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import { DatosProvider } from "./store.jsx";
import "./styles.css";

// El ErrorBoundary envuelve todo: si algo falla, en vez de una página en blanco se muestra una pantalla
// que permite descargar un respaldo de los datos.
createRoot(document.getElementById("root")).render(
  <ErrorBoundary>
    <HashRouter>
      <DatosProvider>
        <App />
      </DatosProvider>
    </HashRouter>
  </ErrorBoundary>
);
