/* Enlace "Saltar al contenido": primer elemento de cada página. Está oculto (sr-only) y solo
   aparece al llegar a él con la tecla Tab; así quien navega con teclado o lector de pantalla
   no tiene que recorrer todo el menú en cada página. Lleva al elemento con id="contenido". */
export default function SaltarContenido() {
  return (
    <a href="#contenido"
      onClick={(e) => { e.preventDefault(); document.getElementById("contenido")?.focus(); }}
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-slate-900 focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-brand">
      Saltar al contenido
    </a>
  );
}
