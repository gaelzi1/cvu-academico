/* =====================================================================
   PUNTO DE ENTRADA DEL SITIO WEB (el "cliente")
   ---------------------------------------------------------------------
   Es el primer archivo que carga el navegador (ver client/index.html).

   Tecnología: React
     React es una librería para construir interfaces a partir de
     COMPONENTES. Un componente es una función de JavaScript cuyo nombre
     empieza con mayúscula y que devuelve lo que se debe dibujar, escrito
     en JSX: una sintaxis parecida a HTML dentro de JavaScript.
         function Saludo({ nombre }) { return <p>Hola {nombre}</p>; }
     y se usa como si fuera una etiqueta HTML:  <Saludo nombre="Ana" />
     - Lo que va entre { } dentro del JSX es JavaScript (variables, cálculos).
     - Los atributos (nombre="Ana") se llaman "props": los datos que el
       componente recibe de quien lo usa.
     - En JSX se escribe className en lugar de class.
     Cuando los datos cambian, React vuelve a ejecutar el componente
     ("re-render") y actualiza solo lo que cambió en la pantalla.

   Los archivos .jsx contienen componentes; los .js, código sin JSX.
   ===================================================================== */
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css"; // estilos globales (Tailwind)
import AdminApp from "./admin/AdminApp.jsx";
import PublicoApp from "./publico/PublicoApp.jsx";
import { useRuta } from "./lib/ruta";

// /admin/... = administración (pide sesión); cualquier otra ruta = consulta pública (directorio y /perfil/:id)
// La "ruta" es la parte de la dirección después del dominio: en
// https://sitio.mx/perfil/3 la ruta es /perfil/3.
function Raiz() {
  const ruta = useRuta(); // ruta actual; al cambiar, Raiz se vuelve a dibujar
  // /^\/admin(\/|$)/ = "empieza con /admin seguido de / o del final" (no acepta /administrador)
  return /^\/admin(\/|$)/.test(ruta) ? <AdminApp /> : <PublicoApp />;
}

// Busca el <div id="root"> de index.html y dibuja ahí la aplicación.
// StrictMode es una ayuda de React solo para desarrollo: avisa en la consola de posibles errores.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Raiz />
  </StrictMode>
);
