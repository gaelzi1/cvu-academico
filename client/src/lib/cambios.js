import { useEffect } from "react";
import { ponerGuardia } from "./ruta";

/* Protección contra perder lo escrito en un formulario.
   Mientras `sucio` sea true (hay cambios sin guardar):
   - al ir a otra página dentro del sitio (menú, enlaces, selector de investigador) se
     pregunta si se quieren descartar los cambios (ver ponerGuardia en lib/ruta.js)
   - al cerrar la pestaña o recargar, el navegador muestra su propio aviso (beforeunload)
   Uso:  useCambiosSinGuardar(valores !== iniciales);
   Para confirmar al pulsar "Cancelar" use confirmarDescarte(sucio). */
const PREGUNTA = "Hay cambios sin guardar. ¿Descartarlos?";

export const confirmarDescarte = (sucio) => !sucio || window.confirm(PREGUNTA);

export function useCambiosSinGuardar(sucio) {
  useEffect(() => {
    if (!sucio) return;
    // beforeunload: el navegador pide confirmación antes de salir del sitio
    const alSalir = (e) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", alSalir);
    const quitar = ponerGuardia(() => window.confirm(PREGUNTA));
    return () => {
      window.removeEventListener("beforeunload", alSalir);
      quitar();
    };
  }, [sucio]);
}
