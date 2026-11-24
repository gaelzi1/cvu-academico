/* =====================================================================
   CONFIGURACIÓN DE VITE
   ---------------------------------------------------------------------
   Vite es la herramienta que, durante el desarrollo, sirve el sitio web
   en http://localhost:5173 y lo recarga solo al guardar un archivo.
   Para producción (`npm run build`) junta y comprime todo el código en
   la carpeta client/dist/, que es lo que se publica.

   Plugins (complementos):
     - react(): permite usar JSX (el HTML dentro de JavaScript de React).
     - tailwindcss(): genera el CSS a partir de las clases de Tailwind
       que se usan en los componentes (ver src/index.css).
   ===================================================================== */
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Las peticiones a /api se reenvían al servidor Express (puerto 3001).
// Así el navegador cree que el sitio y la API son el mismo servidor (y la cookie de sesión funciona).
// xfwd agrega X-Forwarded-For con la IP real del navegador (la lee el límite de intentos de login).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { "/api": { target: "http://localhost:3001", xfwd: true } } },
});
