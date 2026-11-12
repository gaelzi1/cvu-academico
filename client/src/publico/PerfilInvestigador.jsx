import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { urlSegura } from "../lib/url";
import { HOJAS, filasDe } from "../data/menu";
import { navegar } from "../lib/ruta";
import MenuLateral from "../components/MenuLateral";
import Enlace from "../components/Enlace";
import OrcidPanel from "./OrcidPanel";
import Registros from "./Registros";

/* ---------- Perfil de un investigador ---------- */
// Renglón etiqueta/valor de la ficha de resumen (dentro de un <dl>)
function Fila({ etiqueta, children }) {
  return (
    <div className="grid gap-1 border-b border-slate-200 py-4 last:border-0 sm:grid-cols-[170px_1fr] sm:gap-4">
      <dt className="text-sm font-semibold">{etiqueta}</dt>
      <dd className="text-sm text-slate-600">{children}</dd>
    </div>
  );
}

// Imagen de relleno cuando el investigador no tiene foto
function Silueta() {
  return (
    <svg viewBox="0 0 200 260" className="h-full w-full bg-slate-100" aria-hidden="true">
      <path fill="#cfd2d5" d="M100 40c-28 0-45 22-45 52 0 20 6 34 14 44-6 10-30 16-52 28v96h166v-96c-22-12-46-18-52-28 8-10 14-24 14-44 0-30-17-52-45-52z" />
    </svg>
  );
}

// seccion: id de la página del menú que viene en la URL (/perfil/:id/:seccion); null = resumen del perfil
export default function PerfilInvestigador({ id, seccion }) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState("");
  const base = `/perfil/${id}`;
  const hrefDe = (h) => `${base}/${h}`;

  // Obras de ORCID: se consultan al abrir el perfil para mostrar su número en el menú.
  // La API (/api/orcid) resume el registro y lo guarda en caché.
  const [obras, setObras] = useState(null); // null = consultando
  const [errorOrcid, setErrorOrcid] = useState("");

  useEffect(() => {
    api.perfil(id).then(setDatos).catch((e) => setError(e.message));
  }, [id]);

  const orcid = datos?.investigador.orcid;
  useEffect(() => {
    if (!orcid) return;
    setObras(null);
    setErrorOrcid("");
    api.orcid(orcid).then((d) => setObras(d.obras)).catch((e) => setErrorOrcid(e.message));
  }, [orcid]);

  // Registros de cada página del menú; en Producción académica, las obras de ORCID
  // (null mientras se consulta o si falló: el menú no muestra número)
  const contar = (h) => (h.id === "orcid" ? obras?.length ?? null : filasDe(h, datos.secciones).length);

  const item = useMemo(() => HOJAS.find((h) => h.id === seccion), [seccion]);

  // Sección inexistente en la URL: se corrige al resumen del perfil
  useEffect(() => {
    if (seccion && !item) navegar(base, { reemplazar: true });
  }, [seccion, item, base]);

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (!datos) return <p className="p-6 text-slate-500">Cargando…</p>;

  const inv = datos.investigador;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <Enlace href="/perfil" className="text-sm text-brand-strong hover:underline">← Directorio</Enlace>
        </div>

        <div className="grid gap-8 md:grid-cols-[260px_1fr]">
          {/* Columna izquierda: contacto y menú */}
          <aside className="space-y-4 self-start md:sticky md:top-6">
            <div className="rounded-xl border border-marco bg-slate-50 p-5">
              <p className="text-sm font-medium text-slate-500">Contacto</p>
              {/* Foto y nombre: vuelven al resumen del perfil */}
              <Enlace href={base} aria-current={!item ? "page" : undefined}
                title="Ver perfil"
                className="group mt-3 flex w-full items-center gap-3 border-b border-slate-200 pb-4 text-left">
                <span className="block h-14 w-14 shrink-0 overflow-hidden rounded-full border border-marco transition-shadow group-hover:ring-2 group-hover:ring-brand">
                  {urlSegura(inv.foto_url) ? (
                    <img src={urlSegura(inv.foto_url)} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <Silueta />
                  )}
                </span>
                <span className="text-lg font-bold leading-snug group-hover:underline">{inv.nombre_completo}</span>
              </Enlace>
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

            <MenuLateral activo={item?.id ?? null} hrefDe={hrefDe} contar={contar}
              ocultarVacios publico encabezados={false} />
          </aside>

          {/* Columna principal */}
          <main className="min-w-0">
            {!item ? (
              // Sin página elegida: resumen del perfil
              <>
                <h1 className="border-b border-slate-200 pb-4 text-4xl font-bold">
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
                          className="font-semibold text-brand-strong hover:underline">{inv.orcid}</a>
                      </Fila>
                    )}
                    {inv.breve_semblanza && <Fila etiqueta="Breve semblanza">{inv.breve_semblanza}</Fila>}
                  </dl>
                </div>
              </>
            ) : (
              // Página elegida: solo se muestra esa hoja
              <section>
                {item.padre && <p className="mb-1 text-sm font-medium text-slate-500">{item.padre}</p>}
                <h2 className="mb-4 border-b border-slate-200 pb-2 text-2xl font-bold">{item.t}</h2>
                {item.id === "orcid" ? (
                  <OrcidPanel orcid={inv.orcid} obras={obras} error={errorOrcid} />
                ) : item.pendiente ? (
                  <p className="text-sm text-slate-500">Esta sección aún no está disponible.</p>
                ) : (
                  <Registros tabla={item.tabla} filas={filasDe(item, datos.secciones)} />
                )}
              </section>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
