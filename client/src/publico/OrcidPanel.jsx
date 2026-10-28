import { useEffect, useState } from "react";
import { api } from "../lib/api";

const POR_PAGINA = 10;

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
const tipo = (t) => (t ? TIPOS[t] ?? t.replaceAll("_", " ").toLowerCase() : null);

/** Obras del investigador obtenidas de la API pública de ORCID. */
export default function OrcidPanel({ orcid }) {
  const [obras, setObras] = useState(null);
  const [error, setError] = useState("");
  const [todas, setTodas] = useState(false);

  useEffect(() => {
    if (!orcid) return;
    setObras(null);
    setError("");
    api.orcid(orcid).then((d) => setObras(d.obras)).catch((e) => setError(e.message));
  }, [orcid]);

  if (!orcid) return <p className="text-sm text-slate-500">Este investigador aún no tiene un ORCID iD registrado.</p>;
  if (error)
    return (
      <p className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">{error}</p>
    );
  if (!obras) return <p className="text-sm text-slate-500">Consultando obras en ORCID…</p>;
  if (obras.length === 0) return <p className="text-sm text-slate-500">Sin obras públicas en ORCID.</p>;

  const visibles = todas ? obras : obras.slice(0, POR_PAGINA);

  return (
    <div>
      <ul className="space-y-3">
        {visibles.map((o, i) => {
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
              {o.url && (
                <a href={o.url} target="_blank" rel="noreferrer" className="text-sm font-medium text-marco hover:underline">
                  Ver publicación
                </a>
              )}
            </li>
          );
        })}
      </ul>
      {obras.length > POR_PAGINA && (
        <button onClick={() => setTodas(!todas)} className="mt-4 text-sm font-medium text-marco hover:underline">
          {todas ? "Mostrar menos" : `Mostrar las ${obras.length} obras`}
        </button>
      )}
    </div>
  );
}