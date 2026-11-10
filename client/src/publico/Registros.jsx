import { SECCIONES } from "../data/secciones";
import { urlSegura } from "../lib/url";

// { tabla: sección } para encontrar rápido las etiquetas de cada campo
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

/* ---------- Lista de registros de una tabla ---------- */
export default function Registros({ tabla, filas }) {
  const s = POR_TABLA[tabla];
  const tk = TITULO[tabla];
  if (!filas?.length) return <p className="text-sm text-slate-500">Sin registros.</p>;

  return (
    <ul className="space-y-3">
      {filas.map((r) => {
        // Campos con valor, sin repetir el título; los cortos van en una línea y los textos largos debajo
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
              <a href={urlSegura(r.evidencia_url)} target="_blank" rel="noreferrer" className="text-sm font-medium text-brand-strong hover:underline">
                Ver evidencia
              </a>
            )}
          </li>
        );
      })}
    </ul>
  );
}
