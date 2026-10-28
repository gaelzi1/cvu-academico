import { useEffect, useState } from "react";
import { api, onSesionExpirada } from "../lib/api";
import Banner from "../components/Banner";
import Login from "./Login";
import Administracion from "./Administracion";

// Entrada de /admin: pide la contraseña antes de mostrar la administración
export default function AdminApp() {
  const [admin, setAdmin] = useState(null); // null = verificando
  const [error, setError] = useState("");

  useEffect(() => {
    onSesionExpirada(() => setAdmin(false));
    api.sesion().then((r) => setAdmin(r.admin)).catch((e) => setError(`No se pudo conectar con la API: ${e.message}`));
  }, []);

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (admin === null) return <p className="p-6 text-slate-500">Cargando…</p>;
  if (!admin)
    return (
      <div className="flex min-h-screen flex-col bg-slate-100 text-slate-900">
        <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-18" />} sinSesion />
        <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-16">
          <a href="/" className="absolute left-4 top-4 text-sm text-slate-500 hover:text-slate-700 hover:underline sm:left-10">
            ← Volver al directorio
          </a>
          <Login onLogin={async (password) => { await api.login(password); setAdmin(true); }} />
        </main>
      </div>
    );
  return <Administracion onLogout={() => api.logout().finally(() => { window.location.href = "/"; })} />;
}
