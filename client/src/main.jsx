import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import AdminApp from "./admin/AdminApp.jsx";
import PublicoApp from "./publico/PublicoApp.jsx";

// /admin = administración (pide sesión); cualquier otra ruta = consulta pública (directorio y /perfil/:id)
const Page = window.location.pathname.startsWith("/admin") ? AdminApp : PublicoApp;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Page />
  </StrictMode>
);