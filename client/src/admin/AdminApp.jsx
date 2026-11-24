import { useEffect, useState } from "react";
import { api, onSesionExpirada } from "../lib/api";
import Banner from "../components/Banner";
import Enlace from "../components/Enlace";
import { useTitulo } from "../lib/titulo";
import Login from "./Login";
import CambiarPassword from "./CambiarPassword";
import Administracion from "./Administracion";

/* =====================================================================
   ENTRADA DE LA ADMINISTRACIÓN (/admin/...)
   ---------------------------------------------------------------------
   Decide qué pantalla ver según la sesión:
     1. Aún no se sabe si hay sesión          -> "Cargando…"
     2. No hay sesión                         -> formulario de inicio de sesión
     3. Hay sesión con contraseña temporal    -> obliga a crear una contraseña propia
     4. Hay sesión normal                     -> panel de administración
   ===================================================================== */

// Pantalla sencilla (banner + tarjeta centrada) para el login y el cambio de contraseña obligatorio
// children = lo que se pone entre <PantallaCentrada> y </PantallaCentrada>
function PantallaCentrada({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
      <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-12 sm:h-18" />} sinSesion />
      <main id="contenido" tabIndex={-1} className="relative flex flex-1 focus:outline-none flex-col items-center justify-center px-4 pb-10 pt-14 sm:py-16">
        <Enlace href="/" className="absolute left-4 top-4 text-sm text-slate-500 hover:text-slate-700 hover:underline sm:left-10">
          ← Volver al directorio
        </Enlace>
        {children}
      </main>
    </div>
  );
}

// Entrada de /admin: pide correo y contraseña; con contraseña temporal, obliga a cambiarla
export default function AdminApp() {
  const [usuario, setUsuario] = useState(undefined); // undefined = verificando, null = sin sesión
  const [error, setError] = useState("");
  // Título de la pestaña en el login y en el cambio obligatorio (el panel pone el suyo)
  useTitulo(usuario === null ? "Iniciar sesión" : usuario?.debe_cambiar ? "Crear contraseña" : undefined);

  // Al abrir: (a) si alguna petición responde "sesión expirada", se vuelve al login;
  // (b) se pregunta al servidor quién tiene la sesión abierta
  useEffect(() => {
    onSesionExpirada(() => setUsuario(null));
    api.sesion().then((r) => setUsuario(r.usuario)).catch((e) => setError(`No se pudo conectar con la API: ${e.message}`));
  }, []);

  // Cerrar sesión y, pase lo que pase (finally), ir a la portada recargando la página
  const salir = () => api.logout().finally(() => { window.location.href = "/"; });

  // Cada `if ... return` decide una pantalla (ver la lista al inicio del archivo)

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (usuario === undefined) return <p className="p-6 text-slate-500">Cargando…</p>;
  if (!usuario)
    return (
      <PantallaCentrada>
        {/* Si el login es correcto, se guarda el usuario y React cambia de pantalla solo */}
        <Login onLogin={async (correo, password) => setUsuario((await api.login(correo, password)).usuario)} />
      </PantallaCentrada>
    );
  if (usuario.debe_cambiar)
    return (
      <PantallaCentrada>
        <CambiarPassword obligatorio correo={usuario.correo} onListo={setUsuario} />
        <button onClick={salir} className="mt-4 text-sm text-slate-500 hover:text-slate-700 hover:underline">Cerrar sesión</button>
      </PantallaCentrada>
    );
  return <Administracion usuario={usuario} onUsuario={setUsuario} onLogout={salir} />;
}
