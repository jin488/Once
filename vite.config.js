import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Rutas relativas: la web compilada funciona igual en la raíz de un dominio (nombre.pages.dev)
  // que dentro de una carpeta (usuario.github.io/plantillas-valoraciones/).
  base: "./",
  // Puerto fijo: si estuviera ocupado, Vite avisa en vez de abrir otro puerto.
  // (Los datos del navegador se guardan por dirección: otro puerto = otros datos.)
  server: { port: 5173, strictPort: true },
});
