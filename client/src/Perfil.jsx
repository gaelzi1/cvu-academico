import { useEffect, useMemo, useState } from "react";
import { api } from "./api";
import { SECCIONES } from "./secciones";
import { HOJAS, filasDe } from "./menu";
import MenuLateral from "./MenuLateral";
import Banner from "./Banner";
import OrcidPanel from "./OrcidPanel";

const POR_TABLA = Object.fromEntries(SECCIONES.map((s) => [s.k, s]));

// Campo que se muestra como título de cada registro
const TITULO = {
  proyecto_investigacion: "nombre",
  participacion_congreso: "nombre_congreso",
  tesis_dirigida: "nombre_tesis",
  docencia: "asignatura",
  participacion_red: "nombre_red",
  programa_educativo_diseno: "nombre_programa",
  coordinacion: "actividad_producto",
  evaluacion_jurado: "tipo",
  evaluacion_secihti: "programa_proyecto_convocatoria",
  dictaminacion_publicacion: "titulo",
  dictaminacion_especializada: "titulo",
  divulgacion: "titulo",
  distincion_premio: "nombre",
};

const SERIF = { fontFamily: "Georgia, 'Times New Roman', serif" };

// Devuelve la URL solo si es http(s); descarta "javascript:" y similares guardados antes de validarse
function urlSegura(v) {
  try {
    return ["http:", "https:"].includes(new URL(v).protocol) ? v : null;
  } catch {
    return null;
  }
}

/* ---------- Lista de registros de una tabla ---------- */
function Registros({ tabla, filas }) {
  const s = POR_TABLA[tabla];
  const tk = TITULO[tabla];
  if (!filas?.length) return <p className="text-sm text-slate-500">Sin registros.</p>;

  return (
    <ul className="space-y-3">
      {filas.map((r) => {
        const campos = s.f.filter(([k]) => k !== tk && k !== "_cat" && k !== "evidencia_url" && r[k]);
        const cortos = campos.filter(([, , t]) => t !== "area");
        const largos = campos.filter(([, , t]) => t === "area");
        return (
          <li key={r.id} className="rounded-xl border border-marco p-3">
            <p className="font-medium">{r[tk]}</p>
            {cortos.length > 0 && (
              <p className="mt-1 text-sm text-slate-600">
                {cortos.map(([k, l]) => (
                  <span key={k} className="mr-4 inline-block">
                    <span className="text-slate-400">{l}:</span> {r[k]}
                  </span>
                ))}
              </p>
            )}
            {largos.map(([k]) => <p key={k} className="mt-1 text-sm text-slate-700">{r[k]}</p>)}
            {urlSegura(r.evidencia_url) && (
              <a href={urlSegura(r.evidencia_url)} target="_blank" rel="noreferrer" className="text-sm font-medium text-marco hover:underline">
                Ver evidencia
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}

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

function PerfilInvestigador({ id }) {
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

/* ---------- Directorio de investigadores ---------- */
function Directorio() {
  const [lista, setLista] = useState(null);
  const [busca, setBusca] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.investigadores().then(setLista).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="p-6 text-red-700">{error}</p>;
  if (!lista) return <p className="p-6 text-slate-500">Cargando…</p>;

  const filtrados = lista.filter((i) =>
    `${i.nombre_completo} ${i.institucion ?? ""}`.toLowerCase().includes(busca.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-white py-8 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 sm:px-6">
        <h1 className="mb-6 border-b border-slate-200 pb-4 text-4xl font-bold" style={SERIF}>Investigadores</h1>
        <input value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nombre o institución…"
          className="mb-4 w-full rounded-lg border border-marco bg-slate-50 px-3 py-2 text-sm" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {filtrados.map((i) => (
            <a key={i.id} href={`/perfil/${i.id}`}
              className="flex items-center gap-3 rounded-xl border border-marco bg-slate-50 p-3 hover:border-brand-hover hover:bg-brand-hover/15">
              <div className="flex h-14 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400">
                {urlSegura(i.foto_url) ? <img src={urlSegura(i.foto_url)} alt="" className="h-full w-full object-cover" /> : i.nombre?.[0]}
              </div>
              <div className="min-w-0">
                <p className="truncate font-medium">{i.nombre_completo}</p>
                <p className="truncate text-sm text-slate-500">{i.institucion || "Sin institución"}</p>
                {i.snii && <p className="text-xs text-marco">SNII: {i.snii}</p>}
              </div>
            </a>
          ))}
        </div>
        {filtrados.length === 0 && <p className="text-sm text-slate-500">Sin resultados.</p>}
      </div>
    </div>
  );
}

/* ---------- Punto de entrada: /perfil  y  /perfil/:id ---------- */
export default function Perfil() {
  const m = window.location.pathname.match(/^\/perfil\/(\d+)/);
  return (
    <>
      <Banner logo={<img src="/logos/cite.png" alt="CITE" className="h-20" />} />
      {m ? <PerfilInvestigador id={Number(m[1])} /> : <Directorio />}
    </>
  );
}