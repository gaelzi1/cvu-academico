import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Las peticiones a /api se reenvían al servidor Express (puerto 3001).
// xfwd agrega X-Forwarded-For con la IP real del navegador (la lee el límite de intentos de login).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { proxy: { "/api": { target: "http://localhost:3001", xfwd: true } } },
});
