import { useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { urlSegura } from "../lib/url";
import { HOJAS, filasDe } from "../data/menu";
import { navegar } from "../lib/ruta";
import { useTitulo } from "../lib/titulo";
import { buscarPerfil } from "../lib/perfiles";
import ErrorCarga from "../components/ErrorCarga";
import MenuLateral, { paginasVisibles } from "../components/MenuLateral";
import AnteriorSiguiente from "../components/AnteriorSiguiente";
import Enlace from "../components/Enlace";
import OrcidPanel from "./OrcidPanel";
import Registros from "./Registros";
import QRCodeCVU from "../components/QRCode";

/* ---------- Perfil de un investigador ----------
   Página pública de un investigador. A la izquierda: contacto y menú de secciones.
   A la derecha: el resumen del perfil o la sección elegida en el menú. */

// Renglón etiqueta/valor de la ficha de resumen (dentro de un <dl>)
// children = lo que se escribe entre <Fila> y </Fila>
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

// seccion: id de la página del menú que viene en la URL (/perfil/:clave/:seccion); null = resumen del perfil
// clave: nombre del investigador en la URL (slug, p. ej. "ana-lopez-garcia"; ver lib/perfiles.js).
//        También se acepta su número (direcciones viejas /perfil/3), que se cambia por el nombre.
export default function PerfilInvestigador({ clave, seccion }) {
  const [datos, setDatos] = useState(null); // { investigador, secciones }; null = cargando
  const [error, setError] = useState("");
  const [noExiste, setNoExiste] = useState(false); // la dirección no corresponde a ningún investigador
  const [intento, setIntento] = useState(0); // se incrementa con "Reintentar" para volver a cargar
  const base = `/perfil/${clave}`; // URL del resumen
  const hrefDe = (h) => `${base}/${h}`; // URL de cada sección del menú

  // Obras de ORCID: se consultan al abrir el perfil para mostrar su número en el menú.
  // La API (/api/orcid) resume el registro y lo guarda en caché.
  const [obras, setObras] = useState(null); // null = consultando
  const [errorOrcid, setErrorOrcid] = useState("");

  // Al abrir la página: (1) se busca qué investigador corresponde al nombre de la URL;
  // (2) si la URL no es la correcta (número viejo, mayúsculas...), se reemplaza por la del nombre
  // y PublicoApp vuelve a crear esta página con la clave nueva; (3) se carga el perfil completo.
  useEffect(() => {
    setError("");
    buscarPerfil(clave)
      .then((r) => {
        if (!r) return setNoExiste(true);
        if (r.slug !== clave) return navegar(`/perfil/${r.slug}${seccion ? `/${seccion}` : ""}`, { reemplazar: true, forzar: true });
        return api.perfil(r.inv.id).then(setDatos);
      })
      .catch((e) => setError(e.message));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- seccion solo se usa para conservarla al corregir la URL
  }, [clave, intento]);

  // Cuando ya se conoce el ORCID del investigador, se piden sus obras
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

  // Página del menú que pide la URL (undefined si no hay sección o no existe).
  // useMemo guarda el resultado y solo lo recalcula cuando cambia `seccion`.
  const item = useMemo(() => HOJAS.find((h) => h.id === seccion), [seccion]);

  // Sección inexistente en la URL: se corrige al resumen del perfil
  useEffect(() => {
    if (seccion && !item) navegar(base, { reemplazar: true, forzar: true });
  }, [seccion, item, base]);

  // Título de la pestaña: "Sección · Nombre" o solo el nombre en el resumen
  const nombre = datos?.investigador.nombre_completo;
  useTitulo(nombre ? (item ? `${item.t} · ${nombre}` : nombre) : null);

  if (noExiste)
    return (
      <main id="contenido" tabIndex={-1} className="mx-auto max-w-xl px-4 py-12 text-center focus:outline-none">
        <p className="text-lg font-semibold text-slate-900">No encontramos este perfil</p>
        <p className="mt-1 text-sm text-slate-600">Puede que la dirección esté mal escrita o que el nombre del investigador haya cambiado.</p>
        <Enlace href="/perfil" className="mt-5 inline-block text-sm font-medium text-brand-strong hover:underline">← Buscar en el directorio</Enlace>
      </main>
    );
  if (error)
    return (
      <ErrorCarga mensaje={error} onReintentar={() => setIntento(intento + 1)}>
        <Enlace href="/perfil" className="text-sm font-medium text-brand-strong hover:underline">← Volver al directorio</Enlace>
      </ErrorCarga>
    );
  if (!datos) return <p className="p-6 text-slate-500">Cargando…</p>;

  const inv = datos.investigador;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <div className="mx-auto max-w-6xl px-4 py-5 sm:px-6 sm:py-8">
        <div className="mb-4 sm:mb-6">
          <Enlace href="/perfil" className="text-sm text-brand-strong hover:underline">← Directorio</Enlace>
        </div>

        {/* Dos columnas desde pantallas md: 260 px a la izquierda y el resto a la derecha */}
        <div className="grid gap-6 md:grid-cols-[260px_1fr] md:gap-8">
          {/* Columna izquierda: datos del investigador y menú */}
          {/* Se queda fijo al bajar, debajo del banner compacto (60 px de Banner.jsx + margen).
              max-md:contents: en celular el <aside> "desaparece" y sus hijos quedan directo en la
              cuadrícula, para que el botón Secciones pueda quedarse fijo arriba al bajar por la página */}
          <aside className="space-y-4 self-start max-md:contents md:sticky md:top-[84px] md:max-h-[calc(100vh-84px-1.5rem)] md:overflow-y-auto">
            <div className="rounded-xl border border-marco bg-slate-50 p-5">
              {/* Foto y nombre: vuelven al resumen del perfil */}
              <Enlace href={base} aria-current={!item ? "page" : undefined}
                title="Ver perfil"
                className="group flex w-full items-center gap-3 border-b border-slate-200 pb-4 text-left">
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
                  {/* mailto: abre el programa de correo con la dirección ya escrita */}
                  <a href={`mailto:${inv.correo}`} className="break-all font-semibold text-slate-900 hover:underline">
                    {inv.correo}
                  </a>
                </p>
              </div>
            </div>

            <MenuLateral activo={item?.id ?? null} hrefDe={hrefDe} contar={contar}
              ocultarVacios publico encabezados={false} topMovil="top-[68px]" />
          </aside>

          {/* Columna principal */}
          <main id="contenido" tabIndex={-1} className="min-w-0 focus:outline-none">
            {!item ? (
              // Sin página elegida: resumen del perfil
              <>
                <h1 className="border-b border-slate-200 pb-4 text-2xl font-bold sm:text-4xl">
                  {inv.nombre_completo}
                </h1>

                <div className="mt-6 flex flex-col gap-6 sm:mt-8 sm:flex-row">
                 
                  <div className="h-[208px] w-[160px]  shrink-0 sm:h-[260px] sm:w-[200px] self-center overflow-hidden rounded-xl border border-marco sm:self-start">
                    {urlSegura(inv.foto_url) ? (
                      <img src={urlSegura(inv.foto_url)} alt={inv.nombre_completo} className="h-full w-full object-cover" />
                    ) : (
                      <Silueta />
                    )}
                  </div>
                
                 
                    
                  <dl className="min-w-0 flex-1 self-start rounded-xl border border-marco bg-white px-4 py-2 shadow-sm sm:px-8">
                    <Fila etiqueta="Institución">{inv.institucion || "—"}</Fila>
                    <Fila etiqueta="SNII">{inv.snii || "Sin nivel"}</Fila>
                    {inv.orcid && (
                      <Fila etiqueta="ORCID">
                        <a href={`https://orcid.org/${inv.orcid}`} target="_blank" rel="noreferrer"
                          className="font-semibold text-brand-strong hover:underline">{inv.orcid}</a>
                      </Fila>
                    )}
                    {inv.breve_semblanza && <Fila etiqueta="Breve semblanza">{inv.breve_semblanza}</Fila>}
                   <QRCodeCVU url={base} />
                  </dl>
                </div>
              </>
            ) : (
              // Página elegida: solo se muestra esa hoja
              <section>
                {item.padre && <p className="mb-1 text-sm font-medium text-slate-500">{item.padre}</p>}
                <h2 className="mb-4 border-b border-slate-200 pb-2 text-xl font-bold sm:text-2xl">{item.t}</h2>
                {item.id === "orcid" ? (
                  <OrcidPanel orcid={inv.orcid} obras={obras} error={errorOrcid} />
                ) : item.pendiente ? (
                  <p className="text-sm text-slate-500">Esta sección aún no está disponible.</p>
                ) : (
                  <Registros tabla={item.tabla} filas={filasDe(item, datos.secciones)} />
                )}
              </section>
            )}
            {/* Anterior / Siguiente sección (en el resumen solo "Siguiente": la primera sección) */}
            <AnteriorSiguiente activo={item?.id ?? null} hrefDe={hrefDe}
              paginas={paginasVisibles({ contar, ocultarVacios: true, publico: true })} />
          </main>
        </div>
      </div>
    </div>
  );
}
