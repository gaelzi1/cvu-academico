import { useState } from "react";
import { MENU } from "../data/menu";
import { navegar } from "../lib/ruta";
import Enlace from "./Enlace";

function Chevron({ abierto }) {
  return (
    <svg viewBox="0 0 20 20" className={`h-4 w-4 shrink-0 transition-transform ${abierto ? "rotate-180" : ""}`}
      fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 8l5 5 5-5" />
    </svg>
  );
}

const TODOS = [...MENU.obligatorios, ...MENU.opcionales]; // menú completo, para buscar grupos

/**
 * Menú lateral con grupos desplegables.
 * - activo: id de la página activa
 * - hrefDe(id): URL de una página (cada página del menú es un enlace)
 * - contar(hoja): número de registros de una página (null = no mostrar número)
 * - ocultarPendientes: oculta las páginas sin tabla (para la administración)
 * - ocultarVacios: las páginas OPCIONALES sin registros no se muestran (para el perfil público)
 * - publico: perfil público (muestra la página ORCID; en el editor se oculta)
 * - encabezados: muestra los títulos "Obligatorios" / "Opcionales" (false en el perfil público)
 */
export default function MenuLateral({ activo, hrefDe, contar, ocultarPendientes = false, ocultarVacios = false, publico = false, encabezados = true }) {
  const [abiertos, setAbiertos] = useState({}); // { idGrupo: true/false } que el usuario abrió o cerró
  // Grupo que contiene la página activa: se muestra abierto mientras el usuario no lo cierre
  const padreActivo = TODOS.find((i) => i.hijos?.some((h) => h.id === activo))?.id;
  const estaAbierto = (id) => abiertos[id] ?? padreActivo === id;

  // ¿Se muestra esta página? (opcional = pertenece a la lista de opcionales)
  const visible = (h, opcional) =>
    !(h.soloPerfil && !publico) &&
    !(ocultarPendientes && h.pendiente) && !(opcional && ocultarVacios && !h.pendiente && contar(h) === 0);

  const alternar = (grupo, hijos) => {
    const abrir = !estaAbierto(grupo.id);
    setAbiertos({ ...abiertos, [grupo.id]: abrir });
    if (abrir && padreActivo !== grupo.id) navegar(hrefDe(hijos[0].id)); // abre y muestra la primera página visible
  };

  // Enlace de una página. Hoja y Grupo son funciones que devuelven JSX (se llaman, no se usan como <Hoja />)
  const Hoja = (h, hijo = false) => (
    <Enlace key={h.id} href={hrefDe(h.id)}
      className={`flex w-full items-center justify-between gap-2 rounded-lg py-1.5 pr-3 text-left ${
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
    const total = hijos.reduce((n, h) => n + contar(h), 0);
    return (
      <div key={g.id}>
        <button onClick={() => alternar(g, hijos)} aria-expanded={abierto}
          className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-1.5 text-left text-sm font-medium hover:bg-slate-100 ${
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

  return (
    <nav className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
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
    </nav>
  );
}