import { useEffect, useRef, useState } from "react";
import { MENU } from "../data/menu";
import { enfocarContenido, navegar } from "../lib/ruta";
import Enlace from "./Enlace";

/* =====================================================================
   MENÚ LATERAL de las secciones del CVU (Proyectos, Docencia, Tesis...)
   ---------------------------------------------------------------------
   Lo usan el perfil público y la administración. Las páginas que contiene
   se definen en data/menu.js; este componente solo decide cuáles mostrar
   y cómo dibujarlas.

   En escritorio (≥768 px) es una columna fija. En celular es un botón
   "Secciones" que abre la lista como panel desde abajo (cómodo para el
   pulgar). El panel se comporta como una ventana modal:
     - el foco del teclado / lector de pantalla entra al panel y no sale de él
       mientras está abierto, y vuelve al botón al cerrarlo
     - se cierra con la ✕, tocando el fondo, con Escape o con el botón
       Atrás del celular (para eso se agrega una entrada al historial)
   ===================================================================== */

// Flecha de los grupos desplegables; gira 180° cuando el grupo está abierto
function Chevron({ abierto }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 transition-transform ${abierto ? "rotate-180" : ""}`}
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8l5 5 5-5" />
    </svg>
  );
}

const TODOS = [...MENU.obligatorios, ...MENU.opcionales]; // menú completo, para buscar grupos

// Desde 768 px (md de Tailwind) el menú es una columna fija; por debajo, un panel que sube desde abajo
const ESCRITORIO = "(min-width: 768px)";
const esEscritorio = () => window.matchMedia(ESCRITORIO).matches;

// Marca que se guarda en el historial mientras el panel está abierto (ver abrirMovil)
const MARCA = "cvuMenu";
const marcado = () => Boolean(window.history.state?.[MARCA]);

// Elementos a los que se puede llegar con la tecla Tab (para mantener el foco dentro del panel)
const ENFOCABLES = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* ¿Se muestra esta página en el menú? (opcional = pertenece a la lista de opcionales)
   Las opciones son las mismas props de MenuLateral (ver abajo). */
function esVisible(h, opcional, { contar, ocultarPendientes, ocultarVacios, publico }) {
  return !(h.soloPerfil && !publico) &&
    !(ocultarPendientes && h.pendiente) && !(opcional && ocultarVacios && !h.pendiente && contar(h) === 0);
}

/* Lista plana, en el orden del menú, de las páginas que se ven con estas opciones.
   La usan los botones "Anterior / Siguiente" (components/AnteriorSiguiente.jsx). */
export function paginasVisibles(opciones) {
  const plana = (lista, opcional) =>
    lista.flatMap((i) => (i.hijos ? i.hijos.map((h) => ({ ...h, padre: i.t })) : [i]))
      .filter((h) => esVisible(h, opcional, opciones));
  return [...plana(MENU.obligatorios, false), ...plana(MENU.opcionales, true)];
}

/**
 * Menú lateral con grupos desplegables.
 * - activo: id de la página activa
 * - hrefDe(id): URL de una página (cada página del menú es un enlace)
 * - contar(hoja): número de registros de una página (null = no mostrar número)
 * - ocultarPendientes: oculta las páginas sin tabla (para la administración)
 * - ocultarVacios: las páginas OPCIONALES sin registros no se muestran (para el perfil público)
 * - publico: perfil público (muestra la página ORCID; en el editor se oculta)
 * - encabezados: muestra los títulos "Obligatorios" / "Opcionales" (false en el perfil público)
 * - topMovil: clase de Tailwind con la distancia al borde superior a la que se queda fijo
 *   el botón "Secciones" en celular (debajo de la barra fija de la administración, p. ej.)
 */
export default function MenuLateral({ activo, hrefDe, contar, ocultarPendientes = false, ocultarVacios = false,
  publico = false, encabezados = true, topMovil = "top-0" }) {
  const opciones = { contar, ocultarPendientes, ocultarVacios, publico };
  const [abiertos, setAbiertos] = useState({}); // { idGrupo: true/false } que el usuario abrió o cerró
  const [abiertoMovil, setAbiertoMovil] = useState(false); // panel del celular abierto
  const boton = useRef(null); // botón "Secciones": recibe el foco de vuelta al cerrar el panel
  const panel = useRef(null); // el panel (<nav>), para mantener el foco dentro
  const cerrarBtn = useRef(null); // ✕ del panel: recibe el foco al abrir
  const lista = useRef(null); // contenedor de la lista, para llevar a la vista la página activa

  /* Abrir: se agrega una entrada al historial con la misma URL. Así el botón Atrás del
     celular "regresa" a la entrada anterior, el navegador avisa (evento popstate) y el
     panel se cierra, en lugar de salir de la página. */
  const abrirMovil = () => {
    if (!marcado()) window.history.pushState({ ...window.history.state, [MARCA]: true }, "");
    setAbiertoMovil(true);
  };
  // Cerrar sin elegir página: se quita la entrada extra del historial (history.back),
  // y el aviso popstate de abajo cierra el panel
  const cerrarMovil = () => {
    if (marcado()) window.history.back();
    else setAbiertoMovil(false);
  };

  // Al cambiar de página el panel se cierra solo
  useEffect(() => setAbiertoMovil(false), [activo]);
  // Botón Atrás del celular (o history.back de cerrarMovil): cierra el panel
  useEffect(() => {
    const atras = () => { if (!marcado()) setAbiertoMovil(false); };
    window.addEventListener("popstate", atras);
    return () => window.removeEventListener("popstate", atras);
  }, []);

  // Mientras el panel está abierto: la página de atrás no se desplaza, Escape lo cierra,
  // se cierra si la ventana crece a tamaño escritorio, el foco no sale del panel
  // y la página activa queda a la vista
  useEffect(() => {
    if (!abiertoMovil) return;
    const mq = window.matchMedia(ESCRITORIO);
    const teclas = (e) => {
      if (e.key === "Escape") return cerrarMovil();
      if (e.key !== "Tab") return;
      // Tab en el último elemento vuelve al primero; Mayús+Tab en el primero va al último
      const f = [...panel.current.querySelectorAll(ENFOCABLES)];
      const [primero, ultimo] = [f[0], f[f.length - 1]];
      if (e.shiftKey && document.activeElement === primero) { e.preventDefault(); ultimo.focus(); }
      else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primero.focus(); }
    };
    const crecio = () => { if (mq.matches) cerrarMovil(); };
    const antes = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", teclas);
    mq.addEventListener("change", crecio);
    lista.current?.querySelector('[aria-current="page"]')?.scrollIntoView({ block: "center" });
    cerrarBtn.current?.focus({ preventScroll: true });
    const origen = boton.current;
    return () => {
      document.body.style.overflow = antes;
      document.removeEventListener("keydown", teclas);
      mq.removeEventListener("change", crecio);
      // El foco regresa al botón "Secciones", salvo que ya se haya llevado a otro lado
      // (al elegir una página va al contenido nuevo, ver lib/ruta.js)
      const enPanel = panel.current?.contains(document.activeElement) || document.activeElement === document.body;
      if (!esEscritorio() && enPanel) origen?.focus({ preventScroll: true });
    };
  }, [abiertoMovil]);

  /* Elegir una página desde el panel: la entrada extra del historial se REEMPLAZA por la
     nueva página (así Atrás lleva a la página anterior, no a una copia de la actual).
     Si se toca la página en la que ya se está, solo se cierra el panel. */
  const alElegir = (e, href) => {
    if (!marcado() || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // Enlace hace lo normal
    e.preventDefault();
    if (href === window.location.pathname) return window.history.back();
    if (navegar(href, { reemplazar: true })) {
      window.scrollTo(0, 0);
      enfocarContenido();
    }
  };

  // Página activa (para mostrar su nombre en el botón del celular)
  const hojaActiva = TODOS.flatMap((i) => i.hijos ?? [i]).find((h) => h.id === activo);
  // Grupo que contiene la página activa: se muestra abierto mientras el usuario no lo cierre
  const padreActivo = TODOS.find((i) => i.hijos?.some((h) => h.id === activo))?.id;
  // Lo que eligió el usuario manda; si no ha tocado ese grupo, se abre solo si contiene la página activa
  const estaAbierto = (id) => abiertos[id] ?? padreActivo === id;

  const visible = (h, opcional) => esVisible(h, opcional, opciones);

  // Clic en un grupo: lo abre o lo cierra
  const alternar = (grupo, hijos) => {
    const abrir = !estaAbierto(grupo.id);
    // [grupo.id]: abrir crea una propiedad cuyo nombre es el valor de grupo.id
    setAbiertos({ ...abiertos, [grupo.id]: abrir });
    // En escritorio, abrir un grupo también muestra su primera página. En celular solo se despliega,
    // para que el panel no se cierre antes de que el usuario elija la página que quiere.
    if (abrir && padreActivo !== grupo.id && esEscritorio()) navegar(hrefDe(hijos[0].id));
  };

  // Enlace de una página. Hoja y Grupo son funciones que devuelven JSX (se llaman, no se usan como <Hoja />)
  const Hoja = (h, hijo = false) => (
    <Enlace key={h.id} href={hrefDe(h.id)} onClick={(e) => alElegir(e, hrefDe(h.id))}
      className={`flex w-full items-center justify-between gap-2 rounded-lg py-2.5 pr-3 text-left md:py-1.5 ${
        hijo ? "pl-7 text-[13px]" : "pl-3 text-sm"
      } ${
        h.id === activo
          ? "bg-brand-strong font-medium text-white"
          : h.pendiente
          ? "text-slate-400 hover:bg-slate-100"
          : "text-slate-700 hover:bg-slate-100 hover:text-slate-900"
      }`}
      aria-current={h.id === activo ? "page" : undefined}>
      <span>{h.t}</span>
      {/* contar() devuelve null cuando aún no hay número (p. ej. ORCID consultándose) */}
      {!h.pendiente && contar(h) != null && <span className="text-xs opacity-60">{contar(h)}</span>}
    </Enlace>
  );

  // Grupo desplegable (Evaluaciones, Divulgación) con el total de registros de sus páginas
  const Grupo = (g, hijos) => {
    const abierto = estaAbierto(g.id);
    // reduce recorre la lista acumulando un valor: aquí suma los registros de cada página (empieza en 0)
    const total = hijos.reduce((n, h) => n + contar(h), 0);
    return (
      <div key={g.id}>
        <button onClick={() => alternar(g, hijos)} aria-expanded={abierto}
          className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-medium md:py-1.5 hover:bg-slate-100 ${
            padreActivo === g.id ? "text-brand-strong" : "text-slate-700"
          }`}>
          <span>{g.t}</span>
          <span className="flex items-center gap-2">
            <span className="text-xs font-normal opacity-60">{total}</span>
            <Chevron abierto={abierto} />
          </span>
        </button>
        {abierto && <div className="mt-0.5 space-y-0.5">{hijos.map((h) => Hoja(h, true))}</div>}
      </div>
    );
  };

  // Convierte una lista del menú en elementos visibles (los grupos sin páginas visibles se omiten)
  // flatMap: cada elemento devuelve una lista ([] para omitirlo, [x] para incluirlo) y se juntan todas
  const items = (lista, opcional) =>
    lista.flatMap((i) => {
      if (i.hijos) {
        const hijos = i.hijos.filter((h) => visible(h, opcional));
        return hijos.length ? [Grupo(i, hijos)] : [];
      }
      return visible(i, opcional) ? [Hoja(i)] : [];
    });

  const obligatorios = items(MENU.obligatorios, false);
  const opcionales = items(MENU.opcionales, true);

  // En el perfil público no hay títulos: los opcionales se separan con una línea (<hr>)
  // Prefijos de Tailwind: max-md: = solo en celular (menos de 768 px); md: = desde 768 px.
  // motion-reduce: = si la persona pidió "reducir movimiento" en su sistema, sin animación.
  return (
    // En celular el botón se queda fijo arriba al desplazar la página (sticky). Con el panel
    // abierto sube de capa (z-[60]) para que el fondo oscuro cubra también la barra de la administración.
    <div className={`max-md:sticky ${topMovil} ${abiertoMovil ? "z-[60]" : "z-30"}`}>
      <button ref={boton} onClick={abrirMovil} aria-expanded={abiertoMovil} aria-controls="menu-secciones"
        className="flex w-full items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left shadow-sm active:bg-slate-50 md:hidden">
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-wide text-slate-400">Secciones</span>
          <span className="block truncate text-sm font-medium text-slate-900">{hojaActiva?.t ?? "Elegir sección"}</span>
        </span>
        {/* Ícono de "menú" (tres líneas) */}
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0 text-slate-500" fill="none" stroke="currentColor"
          strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>

      {/* Fondo oscuro detrás del panel: tocarlo cierra el menú (aparece y desaparece con un fundido) */}
      <div onClick={cerrarMovil} aria-hidden="true"
        className={`fixed inset-0 z-50 bg-slate-900/40 transition-opacity duration-200 motion-reduce:transition-none md:hidden ${
          abiertoMovil ? "opacity-100" : "pointer-events-none opacity-0"
        }`} />

      {/* El panel siempre existe para poder animarlo: cerrado, queda abajo fuera de la pantalla
          (translate-y-full) e invisible (así tampoco se llega a él con Tab) */}
      <nav ref={panel} id="menu-secciones" aria-label="Secciones"
        role={abiertoMovil ? "dialog" : undefined} aria-modal={abiertoMovil || undefined}
        className={`fixed inset-x-0 bottom-0 z-[60] flex max-h-[85vh] flex-col rounded-t-2xl bg-white shadow-2xl transition-[transform,visibility] duration-300 ease-out motion-reduce:transition-none ${
          abiertoMovil ? "visible translate-y-0" : "invisible translate-y-full"
        } md:visible md:static md:z-auto md:block md:max-h-none md:translate-y-0 md:rounded-xl md:border md:border-slate-200 md:shadow-sm md:transition-none`}>
        {/* Encabezado del panel (solo celular) */}
        <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-4 py-2 md:hidden">
          <p className="text-base font-semibold text-slate-900">Secciones</p>
          <button ref={cerrarBtn} onClick={cerrarMovil} aria-label="Cerrar menú"
            className="-mr-2 flex h-10 w-10 items-center justify-center rounded-full text-slate-500 hover:bg-slate-100">
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {/* overscroll-contain: al llegar al final de la lista no se desplaza la página de atrás.
            pb-[max(...)]: deja espacio para la barra de gestos de los celulares sin botones */}
        <div ref={lista} className="overflow-y-auto overscroll-contain p-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] md:overflow-visible md:pb-3">
          {encabezados && (
            <p className="px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Obligatorios</p>
          )}
          {obligatorios}
          {opcionales.length > 0 &&
            (encabezados ? (
              <p className="mt-3 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-slate-400">Opcionales</p>
            ) : (
              <hr className="my-2 border-slate-200" />
            ))}
          {opcionales}
        </div>
      </nav>
    </div>
  );
}
