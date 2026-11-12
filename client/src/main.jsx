import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AdminApp from "./admin/AdminApp.jsx";
import PublicoApp from "./publico/PublicoApp.jsx";
import { useRuta } from "./lib/ruta";

// /admin/... = administración (pide sesión); cualquier otra ruta = consulta pública (directorio y /perfil/:id)
function Raiz() {
  const ruta = useRuta();
  return /^\/admin(\/|$)/.test(ruta) ? <AdminApp /> : <PublicoApp />;
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Raiz />
  </StrictMode>
);
