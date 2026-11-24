import { SECCIONES } from "../data/secciones";
import { urlSegura } from "../lib/url";

/* Muestra, en el perfil público, los registros de una sección (p. ej. todas las tesis
   dirigidas) como una lista de tarjetas. Las etiquetas de los campos salen de
   data/secciones.js, la misma descripción que usa el formulario de la administración. */

// { tabla: sección } para encontrar rápido las etiquetas de cada campo
// (Object.fromEntries convierte [["a", x], ["b", y]] en { a: x, b: y })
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

/* ---------- Lista de registros de una tabla ----------
   Props: tabla = nombre de la tabla; filas = registros a mostrar */
export default function Registros({ tabla, filas }) {
  const s = POR_TABLA[tabla]; // descripción de la sección (sus campos)
  const tk = TITULO[tabla]; // columna que hace de título
  if (!filas?.length) return <p className="text-sm text-slate-500">Sin registros.</p>;

  return (
    <ul className="space-y-3">
      {filas.map((r) => {
        // Campos con valor, sin repetir el título; los cortos van en una línea y los textos largos debajo
        // Cada campo es [columna, etiqueta, tipo, ...]: ([k]) toma solo la columna y ([, , t]) solo el tipo
        const campos = s.f.filter(([k]) => k !== tk && k !== "_cat" && k !== "evidencia_url" && r[k]);
        const cortos = campos.filter(([, , t]) => t !== "area");
        const largos = campos.filter(([, , t]) => t === "area");
        return (
          <li key={r.id} className="rounded-xl border border-marco p-3">
            <p className="font-medium">{r[tk]}</p>
            {cortos.length > 0 && (
              <p className="mt-1 text-sm text-slate-600">
                {/* "Etiqueta: valor" por cada campo corto */}
                {cortos.map(([k, l]) => (
                  <span key={k} className="mr-4 inline-block">
                    <span className="text-slate-400">{l}:</span> {r[k]}
                  </span>
                ))}
              </p>
            )}
            {largos.map(([k]) => <p key={k} className="mt-1 text-sm text-slate-700">{r[k]}</p>)}
            {/* target="_blank" abre en una pestaña nueva; rel="noreferrer" evita que esa página
                pueda controlar la nuestra */}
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
