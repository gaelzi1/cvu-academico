import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import Enlace from "./Enlace";
import SaltarContenido from "./SaltarContenido";

/* =====================================================================
   BANNER: encabezado de todas las páginas (logo + barra de menú turquesa)
   ---------------------------------------------------------------------
   En pantallas grandes el menú es horizontal y los submenús se abren al
   pasar el ratón. En pantallas pequeñas se convierte en un botón "Menú"
   (hamburguesa) que despliega la lista en vertical.
   ===================================================================== */

/* ---------------------------------------------------------------
   Menú del banner. Para agregar o cambiar opciones edite solo esta lista.
   - t: texto visible; href: dirección a la que lleva.
   - Sin "sub": el elemento es un enlace directo.
   - Con "sub": el elemento despliega un submenú.
---------------------------------------------------------------- */
const MENU = [
  { t: "Inicio", href: "/" },
  {
    t: "Conócenos",
    sub: [
      { t: "Presentación", href: "/conocenos/presentacion" },
      { t: "Historia", href: "/conocenos/historia" },
      { t: "Objetivos", href: "/conocenos/objetivos" },
      { t: "Misión y valores", href: "/conocenos/mision-y-valores" },
      { t: "Estructura", href: "/conocenos/estructura" },
    ],
  },
  {
    t: "Comunidad académica",
    sub: [
      { t: "Investigadores adscritos", href: "/perfil" },
      { t: "Colaboradores", href: "/colaboradores" },
    ],
  },
  {
    t: "Investigación e innovación",
    sub: [
      { t: "Orientación de las investigaciones", href: "/investigacion/orientacion" },
      { t: "Líneas de generación y aplicación de conocimiento", href: "/investigacion/lineas" },
      { t: "Difusión, divulgación y acceso universal al conocimiento", href: "/investigacion/difusion" },
      { t: "Programa Aprehendere", href: "/investigacion/aprehendere" },
    ],
  },
  {
    t: "Formación de investigadores",
    sub: [
      { t: "Investigación en tecnología educativa", href: "/formacion/tecnologia-educativa" },
      { t: "Estudiantes de posgrado en formación", href: "/formacion/estudiantes" },
    ],
  },
  {
    t: "Transferencia de conocimientos y servicios",
    sub: [
      { t: "¿Cómo transferimos el conocimiento?", href: "/transferencia/como" },
      { t: "Proyectos especiales", href: "/transferencia/proyectos-especiales" },
      { t: "ECE-CONOCER", href: "/transferencia/ece-conocer" },
    ],
  },
];

// Colores institucionales del banner (los mismos que brand y brand-hover de index.css)
const TURQUESA = "#00B0AD";
const GRIS = "#D6D6D6";

/* Detecta si la pantalla es de escritorio (menú con hover) o móvil (acordeón).
   Hook propio: devuelve true si la ventana mide al menos 1280 px de ancho, y se
   actualiza solo si la ventana cambia de tamaño. (useState/useEffect: ver lib/ruta.js) */
function useEscritorio(query = "(min-width: 1280px)") {
  // matchMedia evalúa una "media query" de CSS: una condición sobre la pantalla
  const [ok, setOk] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const fn = () => setOk(m.matches);
    m.addEventListener("change", fn);
    return () => m.removeEventListener("change", fn);
  }, [query]);
  return ok;
}

// Flecha de los submenús; gira 180° cuando está abierto
function Chevron({ abierto }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 transition-transform ${abierto ? "rotate-180" : ""}`} fill="none"
      stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8l5 5 5-5" />
    </svg>
  );
}


 
 
 
// Props:
// - logo: elemento a mostrar a la izquierda (p. ej. <img src="/logos/cite.png" />)
// - sinSesion: oculta el botón "Iniciar sesión" (por ejemplo, en la propia pantalla de login)
export default function Banner({ logo, sinSesion = false }) {
  const [abierto, setAbierto] = useState(null); // índice del submenú abierto (null = ninguno)
  const [movil, setMovil] = useState(false); // menú hamburguesa abierto
  const escritorio = useEscritorio();
  // useRef crea una "referencia": aquí apunta al elemento <header> real de la página
  // (se conecta abajo con ref={ref}) para saber si un clic cayó dentro o fuera de él
  const ref = useRef(null);
  const [conSesion, setConSesion] = useState(false); // con sesión activa el botón lleva directo a la administración

  // Al aparecer, pregunta al servidor si hay sesión para cambiar el texto del botón.
  // .catch(() => {}) ignora el error: si falla, el botón simplemente dice "Iniciar sesión".
  useEffect(() => {
    if (!sinSesion) api.sesion().then((r) => setConSesion(Boolean(r.usuario))).catch(() => {});
  }, [sinSesion]);

  // Cerrar con clic fuera o con Escape
  // (document.addEventListener escucha eventos en toda la página: clics, teclas...)
  useEffect(() => {
    const fuera = (e) => { if (!ref.current?.contains(e.target)) setAbierto(null); };
    // Escape cierra el submenú y también el menú del celular
    const esc = (e) => { if (e.key === "Escape") { setAbierto(null); setMovil(false); } };
    document.addEventListener("mousedown", fuera);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", fuera);
      document.removeEventListener("keydown", esc);
    };
  }, []);

  // Si la ventana crece a tamaño escritorio, el menú del celular se cierra (y también su submenú)
  useEffect(() => { if (escritorio) { setMovil(false); setAbierto(null); } }, [escritorio]);

  // En escritorio el clic solo abre (el hover ya controla el cierre); en móvil abre/cierra como acordeón
  const alClic = (i) => setAbierto(escritorio ? i : abierto === i ? null : i);
  // Al seguir un enlace (la página no se recarga) se cierran el submenú y el menú móvil
  const cerrar = () => { setAbierto(null); setMovil(false); };

  // Lo que se dibuja. En JSX los comentarios van como {/* ... */}.
  // style={{ ... }}: estilos CSS directos (las llaves dobles son: { JavaScript { objeto } })
  return (
    <header ref={ref} className="w-full">
      <SaltarContenido />
      {/* Franja gris con el logo */}
      <div style={{ backgroundColor: GRIS }}>
        <div className="flex flex-wrap items-center justify-between gap-4 px-4 py-3 sm:px-10 sm:py-5">
          {logo ?? (
            <div className="rounded-lg border-2 border-dashed border-slate-400 px-6 py-4 text-sm text-slate-500">

            </div>
          )}
          {!sinSesion && (
            <Enlace
              href="/admin"
              style={{ backgroundColor: TURQUESA }}
              className="rounded-lg px-4 py-2 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              {conSesion ? "Administración" : "Iniciar sesión"}
            </Enlace>
          )}
        </div>
      </div>

      {/* Barra turquesa */}
      <nav style={{ backgroundColor: TURQUESA }} aria-label="Principal">
        <div className="mx-auto max-w-7xl px-4 xl:px-6">
          {/* Botón hamburguesa (solo en pantallas menores a xl) */}
          <button
            onClick={() => setMovil(!movil)}
            aria-expanded={movil}
            className="flex h-14 w-full items-center justify-between text-sm font-medium uppercase text-white xl:hidden"
          >
            Menú
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d={movil ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
            </svg>
          </button>

          {/* En móvil la lista solo se ve si el menú está abierto; desde xl siempre se ve en fila */}
          <ul className={`${movil ? "flex" : "hidden"} flex-col xl:flex xl:flex-row`}>
            {/* MENU.map dibuja un <li> por cada opción del menú (i = su posición: 0, 1, 2...) */}
            {MENU.map((item, i) => {
              const esAbierto = abierto === i;
              const alinearDerecha = i === MENU.length - 1; // evita que el último panel se salga de la pantalla
              const estilo = `flex w-full items-center gap-2 px-[18px] py-3 text-left text-[15px] font-medium uppercase tracking-tight transition-colors xl:h-[70px] xl:w-auto xl:py-0 ${
                esAbierto ? "bg-white text-slate-700" : "text-white hover:bg-white/15"
              }`;

              // key: React necesita un identificador único por elemento de una lista
              // para saber cuál cambió entre un dibujo y el siguiente
              return (
                <li
                  key={item.t}
                  className="relative"
                  onMouseEnter={() => escritorio && item.sub && setAbierto(i)}
                  onMouseLeave={() => escritorio && setAbierto(null)}
                >
                  {/* Con submenú es un botón que lo abre; sin submenú, un enlace */}
                  {item.sub ? (
                    <button className={estilo} aria-haspopup="true" aria-expanded={esAbierto} onClick={() => alClic(i)}>
                      {item.t}
                      <Chevron abierto={esAbierto} />
                    </button>
                  ) : (
                    <Enlace href={item.href} onClick={cerrar} className={estilo}>{item.t}</Enlace>
                  )}

                  {item.sub && esAbierto && (
                    <ul
                      className={`bg-white xl:absolute xl:top-full xl:z-50 xl:min-w-[280px] xl:shadow-lg ${
                        alinearDerecha ? "xl:right-0" : "xl:left-0"
                      }`}
                    >
                      {item.sub.map((s) => (
                        <li key={s.t}>
                          <Enlace
                            href={s.href}
                            onClick={cerrar}
                            className="block px-5 py-3 text-sm text-slate-700 transition-colors hover:bg-[#00B0AD] hover:text-white"
                          >
                            {s.t}
                          </Enlace>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      </nav>
    </header>
  );
}