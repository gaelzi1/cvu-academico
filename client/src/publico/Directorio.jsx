import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { urlSegura } from "../lib/url";
import Enlace from "../components/Enlace";

/* ---------- Directorio de investigadores ---------- */
export default function Directorio() {
  const [lista, setLista] = useState(null);
  const [busca, setBusca] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.investigadores().then(setLista).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (!lista) return <p className="p-6 text-slate-500">Cargando…</p>;

  // Búsqueda en el navegador (la lista es corta): por nombre o institución, sin distinguir mayúsculas
  const filtrados = lista.filter((i) =>
    `${i.nombre_completo} ${i.institucion ?? ""}`.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-white py-8 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h1 className="mb-6 border-b border-slate-200 pb-4 text-4xl font-bold">Investigadores</h1>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre o institución…"
          className="mb-4 w-full rounded-lg border border-marco bg-slate-50 px-3 py-2 text-sm" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtrados.map((i) => (
            <Enlace key={i.id} href={`/perfil/${i.id}`}
              className="flex items-center gap-3 rounded-xl border border-marco bg-slate-50 p-3 hover:border-brand-hover hover:bg-brand-hover/15">
              <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                {urlSegura(i.foto_url) ? <img src={urlSegura(i.foto_url)} alt="" className="h-full w-full object-cover" /> : i.nombre?.[0]}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{i.nombre_completo}</p>
                <p className="truncate text-sm text-slate-500">{i.institucion || "Sin institución"}</p>
                {i.snii && <p className="text-xs text-slate-500">SNII: {i.snii}</p>}
              </div>
            </Enlace>
          ))}
        </div>
        {filtrados.length === 0 && <p className="text-sm text-slate-500">Sin resultados.</p>}
      </div>
    </div>
  );
}
