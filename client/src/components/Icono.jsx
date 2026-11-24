/* ---------- Iconos (trazo, 20×20) ----------
   Los iconos son SVG: dibujos vectoriales descritos con texto. Cada valor de ICONOS es el
   atributo "d" de un <path> (trazo): una serie de instrucciones de dibujo sobre una
   cuadrícula de 20×20, p. ej. "M10 4v12" = "muévete a (10,4) y traza una línea vertical de 12".
   Para agregar un icono, añada aquí una entrada nueva con su nombre y su trazo. */
const ICONOS = {
  mas: "M10 4v12M4 10h12",
  editar: "M13.5 3.5l3 3L7 16H4v-3l9.5-9.5z",
  borrar: "M4 6h12M8 6V4h4v2m-6 0l1 10h6l1-10",
  externo: "M11 4h5v5M16 4l-7 7M14 11v5H4V6h5",
  inicio: "M3 9.5L10 3l7 6.5M5 8v9h4v-5h2v5h4V8",
  salir: "M8 4H4v12h4M13 6l4 4-4 4M17 10H8",
  correo: "M3 5h14v10H3zM3 5l7 6 7-6",
  telefono: "M5 3h3l1.5 4-2 1.5a10 10 0 0 0 4 4l1.5-2 4 1.5v3a1 1 0 0 1-1 1A14 14 0 0 1 4 4a1 1 0 0 1 1-1z",
  institucion: "M3 8l7-4 7 4M5 8v7M9 8v7M11 8v7M15 8v7M3 16h14",
  vacio: "M4 4h12v12H4zM4 9h12M9 4v12",
  cerrar: "M5 5l10 10M15 5L5 15",
  ok: "M4 10l4 4 8-8",
  usuarios: "M7.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM2.5 16a5 5 0 0 1 10 0M13 4.3a2.5 2.5 0 0 1 0 4.4M14.5 11.5A5 5 0 0 1 17.5 16",
  llave: "M12.5 3a4.5 4.5 0 1 1-3.6 7.2L4 15v2h2v-1.5h1.5V14H9l1.6-1.6A4.5 4.5 0 0 1 12.5 3zM13.5 6.5h.01",
};

// n: nombre del icono en ICONOS. Es decorativo (aria-hidden): el texto del botón da el significado
// className: tamaño (por defecto h-4 w-4 = 16×16 px). stroke="currentColor" toma el color del texto.
// Uso: <Icono n="editar" />
export default function Icono({ n, className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 20 20" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.7"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={ICONOS[n]} />
    </svg>
  );
}
