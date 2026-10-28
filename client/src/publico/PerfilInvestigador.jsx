import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { urlSegura } from "../lib/url";
import { HOJAS, filasDe } from "../data/menu";
import MenuLateral from "../components/MenuLateral";
import OrcidPanel from "./OrcidPanel";
import Registros from "./Registros";
import { SERIF } from "./estilos";

/* ---------- Perfil de un investigador ---------- */
function Fila({ etiqueta, children }) {
  return (
    <div className="grid gap-1 border-b border-slate-200 py-4 last:border-0 sm:grid-cols-[170px_1fr] sm:gap-4">
      <dt className="text-sm font-semibold">{etiqueta}</dt>
      <dd className="text-sm text-slate-600">{children}</dd>
    </div>
  );
}

function Silueta() {
  return (
    <svg viewBox="0 0 200 260" className="h-full w-full bg-slate-100" aria-hidden="true">
      <path fill="#cfd2d5" d="M100 40c-28 0-45 22-45 52 0 20 6 34 14 44-6 10-30 16-52 28v96h166v-96c-22-12-46-18-52-28 8-10 14-24 14-44 0-30-17-52-45-52z" />
    </svg>
  );
}

export default function PerfilInvestigador({ id }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const [activo, setActivo] = useState("orcid");

  useEffect(() => {
    api.perfil(id).then(setDatos).catch((e) => setError(e.message));
  }, [id]);

  const item = useMemo(() => HOJAS.find((h) => h.id === activo), [activo]);

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (!datos) return <p className="p-6 text-slate-500">Cargando…</p>;

  const inv = datos.investigador;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <a href="/perfil" className="text-sm text-marco hover:underline">← Directorio</a>
        </div>

        <div className="grid gap-8 md:grid-cols-[260px_1fr]">
          {/* Columna izquierda: contacto y menú */}
          <aside className="space-y-4 self-start md:sticky md:top-6">
            <div className="rounded-xl border border-marco bg-slate-50 p-5">
              <p className="text-sm font-medium text-marco">Contacto</p>
              <p className="mt-3 border-b border-slate-200 pb-4 text-lg font-bold leading-snug" style={SERIF}>
                {inv.nombre_completo}
              </p>
              <div className="mt-4 space-y-3 text-sm text-slate-600">
                {inv.institucion && <p>{inv.institucion}</p>}
                {inv.telefono && <p>{inv.telefono}</p>}
                <p>
                  <a href={`mailto:${inv.correo}`} className="break-all font-semibold text-slate-900 hover:underline">
                    {inv.correo}
                  </a>
                </p>
              </div>
            </div>

            <MenuLateral activo={activo} onSelect={setActivo} contar={(h) => filasDe(h, datos.secciones).length}
              ocultarVacios publico encabezados={false} />
          </aside>

          {/* Columna principal */}
          <main className="min-w-0">
            <h1 className="border-b border-slate-200 pb-4 text-4xl font-bold" style={SERIF}>
              {inv.nombre_completo}
            </h1>

            <div className="mt-8 flex flex-col gap-6 sm:flex-row">
              <div className="h-[260px] w-[200px] shrink-0 self-center overflow-hidden rounded-xl border border-marco sm:self-start">
                {urlSegura(inv.foto_url) ? (
                  <img src={urlSegura(inv.foto_url)} alt={inv.nombre_completo} className="h-full w-full object-cover" />
                ) : (
                  <Silueta />
                )}
              </div>
              <dl className="min-w-0 flex-1 self-start rounded-xl border border-marco bg-white px-8 py-2 shadow-sm">
                <Fila etiqueta="Institución">{inv.institucion || "—"}</Fila>
                <Fila etiqueta="SNII">{inv.snii || "Sin nivel"}</Fila>
                {inv.orcid && (
                  <Fila etiqueta="ORCID">
                    <a href={`https://orcid.org/${inv.orcid}`} target="_blank" rel="noreferrer"
                      className="font-semibold text-marco hover:underline">{inv.orcid}</a>
                  </Fila>
                )}
                {inv.breve_semblanza && <Fila etiqueta="Breve semblanza">{inv.breve_semblanza}</Fila>}
              </dl>
            </div>

            {/* Contenido de la página elegida */}
            <section className="mt-10">
              {item.padre && <p className="mb-1 text-sm font-medium text-marco">{item.padre}</p>}
              <h2 className="mb-4 border-b border-slate-200 pb-2 text-2xl font-bold" style={SERIF}>{item.t}</h2>
              {item.id === "orcid" ? (
                <OrcidPanel orcid={inv.orcid} />
              ) : item.pendiente ? (
                <p className="text-sm text-slate-500">Esta sección aún no está disponible.</p>
              ) : (
                <Registros tabla={item.tabla} filas={filasDe(item, datos.secciones)} />
              )}
            </section>
          </main>
        </div>
      </div>
    </div>
  );
}
