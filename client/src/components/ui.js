// Clases de Tailwind compartidas para que campos, botones y tarjetas se vean igual en toda la app.
// Son solo textos con clases (ver explicación de Tailwind en src/index.css). Uso:
//   <input className={inputCls} />     <button className={btnPrimary}>Guardar</button>

// Campo de texto: ancho completo, borde gris, y anillo turquesa cuando está seleccionado (focus)
export const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-base text-slate-900 sm:text-sm placeholder:text-slate-400 focus:border-brand-strong focus:outline-none focus:ring-2 focus:ring-brand/30";

/* Botones: una sola acción principal por bloque (rellena), las demás secundarias (borde) o
   de bajo énfasis (fantasma); las destructivas siempre en rojo. */
// Anillo visible al llegar al botón con el teclado (tecla Tab), para accesibilidad
const foco = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2";
// Base común a todos los botones (disabled: = aspecto cuando el botón está desactivado)
const btnBase = `inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${foco}`;
const normal = "px-4 py-2";
const compacto = "px-2.5 py-1.5"; // acciones dentro de filas de tabla
export const btnPrimary = `${btnBase} ${normal} bg-brand-strong text-white shadow-sm hover:bg-brand-strong-hover`; // acción principal
export const btnOutline = `${btnBase} ${normal} border border-slate-300 bg-white text-slate-700 hover:bg-slate-50`; // secundaria
export const btnGhost = `${btnBase} ${normal} text-slate-600 hover:bg-slate-100 hover:text-slate-900`; // "fantasma": sin fondo
export const btnDanger = `${btnBase} ${normal} text-red-700 hover:bg-red-50`; // destructiva (eliminar)
export const btnGhostFila = `${btnBase} ${compacto} text-slate-600 hover:bg-slate-100 hover:text-slate-900`;
export const btnDangerFila = `${btnBase} ${compacto} text-red-700 hover:bg-red-50`;

// Caja blanca con borde y sombra suave
export const tarjeta = "rounded-xl border border-slate-200 bg-white shadow-sm";
