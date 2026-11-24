import Enlace from "./Enlace";

/* ---------- Botones "Anterior / Siguiente sección" ----------
   Van al final de cada sección para recorrer el CVU completo sin volver a abrir el menú.
   Props:
   - paginas: páginas visibles en el orden del menú (paginasVisibles() de MenuLateral.jsx)
   - activo:  id de la página actual (null = resumen del perfil: solo se ofrece "Siguiente")
   - hrefDe(id): URL de una página */
export default function AnteriorSiguiente({ paginas, activo, hrefDe }) {
  const i = paginas.findIndex((p) => p.id === activo); // -1 si activo es null (resumen)
  const anterior = i > 0 ? paginas[i - 1] : null;
  const siguiente = paginas[i + 1] ?? null;
  if (!anterior && !siguiente) return null;

  // Tarjeta con borde (mismo estilo que los botones secundarios), con una línea pequeña
  // "Anterior"/"Siguiente" y debajo el nombre de la sección
  const caja = "group flex min-w-0 flex-1 flex-col rounded-lg border border-slate-300 bg-white px-4 py-2.5 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
  const nombre = (p) => (p.padre ? `${p.padre} · ${p.t}` : p.t);

  return (
    <nav aria-label="Otras secciones" className="mt-8 flex gap-3 border-t border-slate-200 pt-6">
      {anterior ? (
        <Enlace href={hrefDe(anterior.id)} className={caja}>
          <span className="text-xs text-slate-500">← Anterior</span>
          <span className="truncate text-sm font-medium text-slate-900 group-hover:underline">{nombre(anterior)}</span>
        </Enlace>
      ) : <span className="hidden flex-1 sm:block" />}
      {siguiente ? (
        <Enlace href={hrefDe(siguiente.id)} className={`${caja} items-end text-right`}>
          <span className="text-xs text-slate-500">Siguiente →</span>
          <span className="max-w-full truncate text-sm font-medium text-slate-900 group-hover:underline">{nombre(siguiente)}</span>
        </Enlace>
      ) : <span className="hidden flex-1 sm:block" />}
    </nav>
  );
}
