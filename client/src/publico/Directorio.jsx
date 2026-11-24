import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { urlSegura } from "../lib/url";
import Enlace from "../components/Enlace";
import { useTitulo } from "../lib/titulo";
import ErrorCarga from "../components/ErrorCarga";
import { rutaPerfil } from "../lib/perfiles";

// Texto en minúsculas y sin acentos, para que "garcia" encuentre a "García"
// (normalize("NFD") separa la letra de su acento y el reemplazo borra los acentos)
const sinAcentos = (t) => t.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ---------- Directorio de investigadores ----------
   Página pública con la lista de investigadores (tarjetas) y un buscador.
   Cada tarjeta lleva al perfil del investigador. */
export default function Directorio() {
  // Estado del componente (useState: ver lib/ruta.js)
  const [lista, setLista] = useState(null); // investigadores; null = aún cargando
  const [busca, setBusca] = useState(""); // lo que se escribió en el buscador
  const [error, setError] = useState("");
  useTitulo("Investigadores");

  // Al aparecer la página se pide la lista al servidor una sola vez ([] = sin dependencias).
  // .then(setLista) guarda la respuesta; .catch guarda el mensaje si falló.
  const cargar = () => {
    setError("");
    api.investigadores().then(setLista).catch((e) => setError(e.message));
  };
  useEffect(cargar, []);

  if (error) return <ErrorCarga mensaje={error} onReintentar={cargar} />;
  if (!lista) return <p className="p-6 text-slate-500">Cargando…</p>;

  // Búsqueda en el navegador (la lista es corta): por nombre, institución o nivel SNII,
  // sin distinguir mayúsculas ni acentos. .filter deja solo los que incluyen lo buscado
  const q = sinAcentos(busca.trim());
  const filtrados = lista.filter((i) =>
    sinAcentos(`${i.nombre_completo} ${i.institucion ?? ""} ${i.snii ?? ""}`).includes(q)
  );

  return (
    // id="contenido" + tabIndex={-1}: destino del enlace "Saltar al contenido" y del foco al navegar
    <main id="contenido" tabIndex={-1} className="min-h-screen bg-white py-5 text-slate-900 focus:outline-none sm:py-8">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h1 className="mb-4 border-b border-slate-200 pb-3 text-2xl font-bold sm:mb-6 sm:pb-4 sm:text-4xl">Investigadores</h1>
        {/* Campo "controlado": su valor sale del estado `busca`, y cada tecla lo actualiza con
            setBusca (e.target.value = el texto actual del campo). Al cambiar `busca`, React
            vuelve a dibujar y la lista se filtra sola. */}
        {/* type="search" muestra la tecla "Buscar" en el teclado del celular */}
        <div className="relative mb-2">
          <label htmlFor="buscar" className="sr-only">Buscar investigadores</label>
          <input id="buscar" type="search" value={busca} onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nombre, institución o SNII…" aria-describedby="conteo"
            className="w-full rounded-lg border border-marco bg-slate-50 py-2.5 pl-3 pr-10 text-base [&::-webkit-search-cancel-button]:hidden sm:py-2 sm:text-sm" />
          {busca && (
            <button onClick={() => setBusca("")} aria-label="Limpiar búsqueda"
              className="absolute inset-y-0 right-0 flex w-10 items-center justify-center text-slate-400 hover:text-slate-700">
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          )}
        </div>
        {/* Cuántos resultados hay; aria-live hace que el lector de pantalla lo lea al cambiar */}
        <p id="conteo" aria-live="polite" className="mb-4 text-sm text-slate-500">
          {busca.trim()
            ? `${filtrados.length} de ${lista.length} investigadores`
            : `${lista.length} investigador${lista.length === 1 ? "" : "es"}`}
        </p>
        {/* Cuadrícula: 1 columna en celular, 2 desde pantallas sm (≥640 px) */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtrados.map((i) => (
            <Enlace key={i.id} href={rutaPerfil(i, lista)}
              className="flex items-center gap-3 rounded-xl border border-marco bg-slate-50 p-3 hover:border-brand-hover hover:bg-brand-hover/15">
              <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                {/* Foto si tiene una URL válida; si no, la inicial de su nombre */}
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
        {filtrados.length === 0 && (
          <p className="text-sm text-slate-500">
            Ningún investigador coincide con «{busca.trim()}».{" "}
            <button onClick={() => setBusca("")} className="font-medium text-brand-strong hover:underline">Ver todos</button>
          </p>
        )}
      </div>
    </main>
  );
}
