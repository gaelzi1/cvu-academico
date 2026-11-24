import { navegar } from "../lib/ruta";

/* Enlace interno: cambia de página sin recargar. Ctrl/⌘ + clic, clic central
   o target="_blank" siguen abriendo una pestaña nueva como un <a> normal.
   Se usa igual que un <a>:  <Enlace href="/perfil/ana-lopez">Ver perfil</Enlace>
   Usar <a> normal para enlaces a OTROS sitios (p. ej. orcid.org). */
// { href, onClick, ...props }: saca href y onClick, y junta en `props` todo lo demás
// (className, children = lo que va entre las etiquetas, etc.) para pasarlo al <a>
export default function Enlace({ href, onClick, ...props }) {
  const alClic = (e) => { // e = el evento del clic (qué botón, qué teclas estaban presionadas...)
    onClick?.(e);
    // En estos casos se deja que el navegador haga lo normal (p. ej. abrir otra pestaña)
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || props.target) return;
    e.preventDefault(); // impide que el navegador recargue la página...
    navegar(href); // ...y en su lugar cambia la ruta con lib/ruta.js
  };
  return <a href={href} onClick={alClic} {...props} />;
}
