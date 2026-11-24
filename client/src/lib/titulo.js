import { useEffect } from "react";

/* Título de la pestaña del navegador según la página que se ve, p. ej.
   "Docencia · Ana López · CVU Académico". Sirve para reconocer la pestaña, para el
   historial y los marcadores, y es lo primero que anuncia un lector de pantalla.
   Como el sitio no recarga la página al navegar, cada pantalla lo pone con este hook:
       useTitulo("Investigadores");
   Con texto vacío o null queda solo "CVU Académico"; con undefined no se toca el título
   (para que un componente padre no pise el título que puso una pantalla hija). */
const SITIO = "CVU Académico";

export function useTitulo(texto) {
  useEffect(() => {
    if (texto === undefined) return;
    document.title = texto ? `${texto} · ${SITIO}` : SITIO;
  }, [texto]);
}
