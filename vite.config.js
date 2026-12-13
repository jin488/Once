import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Puerto fijo: si estuviera ocupado, Vite avisa en vez de abrir otro puerto.
  // (Los datos del navegador se guardan por dirección: otro puerto = otros datos.)
  server: { port: 5173, strictPort: true },
});
