import { btnGhostFila, btnDangerFila, tarjeta } from "../components/ui";
import Icono from "../components/Icono";

/* ---------- Tabla de registros ----------
   Tabla de la administración con los registros de una sección y sus botones Editar/Eliminar.
   Props:
   - seccion:  descripción de la sección (de data/secciones.js), para saber qué columnas mostrar
   - filas:    registros a mostrar
   - cargando: true mientras se piden al servidor (se muestran barras grises animadas)
   - onEdit(fila) / onDelete(id): qué hacer al pulsar cada botón */
export default function TablaRegistros({ seccion, filas, cargando, onEdit, onDelete }) {
  // Columnas de la tabla: hasta 5 campos cortos (los textos largos y la URL de evidencia
  // solo se ven al editar, para que la tabla no se desborde)
  const visibles = seccion.f.filter(([k, , t]) => t !== "area" && k !== "evidencia_url").slice(0, 5);

  return (
    <section className={`${tarjeta} overflow-hidden`}>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-3">
        <h3 className="text-sm font-semibold text-slate-900">Registros</h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">{filas.length}</span>
      </div>
      {/* Tres posibles contenidos: cargando / sin registros / la tabla.
          `a ? X : b ? Y : Z` se lee: si a, X; si no, si b, Y; si no, Z */}
      {cargando ? (
        <div className="space-y-2 p-5" aria-label="Cargando registros">
          {[0, 1, 2].map((i) => <div key={i} className="h-9 animate-pulse rounded-md bg-slate-100" />)}
        </div>
      ) : filas.length === 0 ? (
        <div className="flex flex-col items-center px-5 py-12 text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Icono n="vacio" className="h-5 w-5" />
          </div>
          <p className="text-sm font-medium text-slate-700">Aún no hay registros en esta sección</p>
          <p className="mt-1 text-sm text-slate-500">Use el botón «Agregar registro» para agregar el primero.</p>
        </div>
      ) : (
        <>
        {/* En celular (menos de 640 px) cada registro es una tarjeta: una tabla no cabría a lo ancho.
            sm:hidden = se oculta desde 640 px, donde se usa la tabla de abajo */}
        <ul className="divide-y divide-slate-100 sm:hidden">
          {filas.map((r) => (
            <li key={r.id} className="px-4 py-3">
              {/* El primer campo hace de título; los demás van como "etiqueta: valor" */}
              <p className="font-medium text-slate-900">{r[visibles[0][0]] ?? "—"}</p>
              <dl className="mt-1 space-y-0.5 text-sm">
                {visibles.slice(1).map(([k, etiqueta]) => r[k] != null && r[k] !== "" && (
                  <div key={k} className="flex gap-1.5">
                    <dt className="shrink-0 text-slate-500">{etiqueta}:</dt>
                    <dd className="min-w-0 break-words text-slate-700">{r[k]}</dd>
                  </div>
                ))}
              </dl>
              <div className="-ml-2.5 mt-2 flex gap-1">
                <button onClick={() => onEdit(r)} className={btnGhostFila}>
                  <Icono n="editar" /> Editar
                </button>
                <button onClick={() => onDelete(r.id)} className={btnDangerFila}>
                  <Icono n="borrar" /> Eliminar
                </button>
              </div>
            </li>
          ))}
        </ul>
        {/* overflow-x-auto: si la tabla no cabe a lo ancho, se desplaza de lado en vez de romper la página
            <thead> = encabezados, <tbody> = filas, <tr> = fila, <th>/<td> = celda de encabezado/dato */}
        <div className="hidden overflow-x-auto sm:block">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr className="text-xs uppercase tracking-wide text-slate-500">
                {visibles.map(([k, etiqueta]) => <th key={k} scope="col" className="px-5 py-2.5 font-semibold">{etiqueta}</th>)}
                <th scope="col" className="px-5 py-2.5"><span className="sr-only">Acciones</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filas.map((r) => (
                <tr key={r.id} className="align-top hover:bg-slate-50">
                  {visibles.map(([k]) => <td key={k} className="px-5 py-3 text-slate-700">{r[k] ?? "—"}</td>)}
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    <button onClick={() => onEdit(r)} className={btnGhostFila}>
                      <Icono n="editar" /> Editar
                    </button>
                    <button onClick={() => onDelete(r.id)} className={btnDangerFila}>
                      <Icono n="borrar" /> Eliminar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        </>
      )}
    </section>
  );
}
