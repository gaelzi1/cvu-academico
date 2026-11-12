import { navegar } from "../lib/ruta";

/* Enlace interno: cambia de página sin recargar. Ctrl/⌘ + clic, clic central
   o target="_blank" siguen abriendo una pestaña nueva como un <a> normal. */
export default function Enlace({ href, onClick, ...props }) {
  const alClic = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || props.target) return;
    e.preventDefault();
    navegar(href);
  };
  return <a href={href} onClick={alClic} {...props} />;
}
