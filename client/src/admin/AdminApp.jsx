import { useEffect, useState } from "react";
import { api, onSesionExpirada } from "../lib/api";
import Banner from "../components/Banner";
import Enlace from "../components/Enlace";
import Login from "./Login";
import CambiarPassword from "./CambiarPassword";
import Administracion from "./Administracion";

// Pantalla sencilla (banner + tarjeta centrada) para el login y el cambio de contraseña obligatorio
function PantallaCentrada({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
      <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-18" />} sinSesion />
      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-16">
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

  useEffect(() => {
    onSesionExpirada(() => setUsuario(null));
    api.sesion().then((r) => setUsuario(r.usuario)).catch((e) => setError(`No se pudo conectar con la API: ${e.message}`));
  }, []);

  const salir = () => api.logout().finally(() => { window.location.href = "/"; });

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (usuario === undefined) return <p className="p-6 text-slate-500">Cargando…</p>;
  if (!usuario)
    return (
      <PantallaCentrada>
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
