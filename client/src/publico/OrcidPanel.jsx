import { useState } from "react";
import { urlSegura } from "../lib/url";

const POR_PAGINA = 10; // obras visibles antes de pulsar "Mostrar las N obras"

// Tipos de obra de ORCID en español (si no está en la lista, se muestra legible)
const TIPOS = {
  JOURNAL_ARTICLE: "Artículo",
  BOOK: "Libro",
  BOOK_CHAPTER: "Capítulo de libro",
  CONFERENCE_PAPER: "Artículo de congreso",
  CONFERENCE_ABSTRACT: "Resumen de congreso",
  CONFERENCE_POSTER: "Póster",
  DISSERTATION_THESIS: "Tesis",
  REPORT: "Informe",
  EDITED_BOOK: "Libro editado",
  MAGAZINE_ARTICLE: "Artículo de divulgación",
  NEWSPAPER_ARTICLE: "Artículo periodístico",
  ONLINE_RESOURCE: "Recurso en línea",
  DATA_SET: "Conjunto de datos",
  TRANSLATION: "Traducción",
  OTHER: "Otro",
};
// ORCID manda el tipo como "journal-article"; se normaliza a "JOURNAL_ARTICLE" para buscarlo
// (si no está en TIPOS se muestra "journal article": sin guiones y en minúsculas)
const tipo = (t) => (t ? TIPOS[t.toUpperCase().replaceAll("-", "_")] ?? t.replaceAll(/[_-]/g, " ").toLowerCase() : null);

/**
 * Obras del investigador obtenidas de la API pública de ORCID.
 * La consulta la hace PerfilInvestigador (para mostrar el conteo en el menú) y pasa aquí el resultado:
 * - obras: lista de obras, o null mientras se consulta
 * - error: mensaje si la consulta falló
 */
export default function OrcidPanel({ orcid, obras, error }) {
  const [todas, setTodas] = useState(false); // false = solo las primeras POR_PAGINA obras

  // Casos especiales antes de la lista (cada `return` termina el componente ahí)
  if (!orcid) return <p className="text-sm text-slate-500">Este investigador aún no tiene un ORCID iD registrado.</p>;
  if (error)
    return (
      <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{error}</p>
    );
  if (!obras) return <p className="text-sm text-slate-500">Consultando obras en ORCID…</p>;
  if (obras.length === 0) return <p className="text-sm text-slate-500">Sin obras públicas en ORCID.</p>;

  // .slice(0, 10) = los primeros 10 elementos de la lista
  const visibles = todas ? obras : obras.slice(0, POR_PAGINA);

  return (
    <div>
      <ul className="space-y-3">
        {visibles.map((o, i) => {
          // Pares [etiqueta, valor]; .filter quita los que no tienen valor
          const datos = [
            ["Año", o.anio],
            ["Tipo", tipo(o.tipo)],
            ["Revista", o.revista],
          ].filter(([, v]) => v);
          return (
            <li key={i} className="rounded-xl border border-marco p-3">
              <p className="font-medium">{o.titulo}</p>
              {datos.length > 0 && (
                <p className="mt-1 text-sm text-slate-600">
                  {datos.map(([l, v]) => (
                    <span key={l} className="mr-4 inline-block">
                      <span className="text-slate-400">{l}:</span> {v}
                    </span>
                  ))}
                </p>
              )}
              {urlSegura(o.url) && (
                <a href={urlSegura(o.url)} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-strong hover:underline">
                  Ver publicación
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {/* Botón para ver todas / menos (solo si hay más de POR_PAGINA obras) */}
      {obras.length > POR_PAGINA && (
        <button onClick={() => setTodas(!todas)} className="mt-4 text-sm font-medium text-brand-strong hover:underline">
          {todas ? "Mostrar menos" : `Mostrar las ${obras.length} obras`}
        </button>
      )}
    </div>
  );
}