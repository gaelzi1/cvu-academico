import { useEffect, useRef, useState } from "react";
import Enlace from "./Enlace";
import SaltarContenido from "./SaltarContenido";

/* =====================================================================
   BANNER: encabezado de las páginas públicas y del inicio de sesión
   ---------------------------------------------------------------------
   Franja gris con el logo (enlace al directorio) y franja turquesa
   institucional debajo. No tiene menú ni botón de inicio de sesión: a
   los investigadores se les da directamente la dirección /admin.

   Se queda fijo arriba al bajar por la página. Cuando la persona baja,
   se compacta (logo más chico y franja turquesa delgada) para tapar
   menos contenido; al volver arriba recupera su tamaño.

   ¿Por qué un "espaciador"? El banner es position: fixed (flota sobre la
   página y no ocupa lugar). El <div> espaciador reserva su altura completa
   para que el contenido empiece debajo. Como el espaciador nunca cambia de
   tamaño, compactar el banner no hace "saltar" el contenido.
   ===================================================================== */

// Colores institucionales del banner (los mismos que brand de index.css)
const TURQUESA = "#00B0AD";
const GRIS = "#D6D6D6";
// Altura del banner compacto en px: franja gris (8 + 36 + 8) + franja turquesa (8).
// Otras partes que se quedan fijas al bajar (menú del perfil) se colocan debajo de esta altura.
export const ALTO_COMPACTO = 60;

export default function Banner() {
  const espaciador = useRef(null);
  const [compacto, setCompacto] = useState(false);

  // Se compacta cuando el espaciador (la altura del banner grande) ya quedó oculto bajo el
  // banner compacto: así nunca se ve un hueco blanco entre el banner y el contenido.
  useEffect(() => {
    const revisar = () => {
      const limite = (espaciador.current?.offsetHeight ?? 0) - ALTO_COMPACTO;
      setCompacto(window.scrollY > limite);
    };
    revisar(); // por si la página se abrió ya desplazada (p. ej. al recargar)
    // passive: true avisa al navegador que no se bloqueará el desplazamiento (más fluido)
    window.addEventListener("scroll", revisar, { passive: true });
    window.addEventListener("resize", revisar);
    return () => {
      window.removeEventListener("scroll", revisar);
      window.removeEventListener("resize", revisar);
    };
  }, []);

  // motion-reduce: sin animación para quien la desactivó en su sistema (accesibilidad)
  const anim = "transition-all duration-200 ease-out motion-reduce:transition-none";

  return (
    <>
      <SaltarContenido />
      {/* Alturas del banner grande: celular 72 + 56, tableta 108 + 56, escritorio 108 + 70.
          Si cambia el tamaño del logo o de las franjas, actualice también estas alturas. */}
      <div ref={espaciador} className="h-32 sm:h-41 xl:h-[178px]" aria-hidden="true" />

      <header className={`fixed inset-x-0 top-0 z-40 ${compacto ? "shadow-md" : ""} ${anim}`}>
        {/* Franja gris con el logo; el logo lleva al inicio (directorio) */}
        <div style={{ backgroundColor: GRIS }}>
          <div className={`flex min-w-0 items-center px-4 sm:px-10 ${compacto ? "py-2" : "py-3 sm:py-5"} ${anim}`}>
            <Enlace href="/" aria-label="Inicio: directorio de investigadores"
              className="block min-w-0 max-w-full rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-strong">
              {/* object-contain: en pantallas angostas el logo se encoge para caber sin deformarse */}
              <img src="/logos/cite.png" alt="CITE"
                className={`block max-w-full object-contain object-left ${compacto ? "h-9" : "h-12 sm:h-17"} ${anim}`} />
            </Enlace>
          </div>
        </div>

        {/* Franja turquesa (decorativa) */}
        <div style={{ backgroundColor: TURQUESA }} aria-hidden="true"
          className={`${compacto ? "h-2" : "h-14 xl:h-[70px]"} ${anim}`} />
      </header>
    </>
  );
}
