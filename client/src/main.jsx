import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import Perfil from "./Perfil.jsx";

// /perfil y /perfil/:id = consulta pública; cualquier otra ruta = administración
const Page = window.location.pathname.startsWith("/perfil") ? Perfil : App;

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Page />
  </StrictMode>
);