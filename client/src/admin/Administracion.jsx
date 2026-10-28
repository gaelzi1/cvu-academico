import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";
import { SECCIONES } from "../data/secciones";
import { HOJAS, filasDe } from "../data/menu";
import { inputCls, btnPrimary, btnGhost, tarjeta } from "../components/ui";
import Icono from "../components/Icono";
import Aviso from "../components/Aviso";
import MenuLateral from "../components/MenuLateral";
import Formulario from "./Formulario";
import TablaRegistros from "./TablaRegistros";
import FormInvestigador from "./FormInvestigador";
import FichaInvestigador from "./FichaInvestigador";

/* Panel de administración: elegir investigador, editar sus datos y los registros de cada sección */
export default function Administracion({ onLogout }) {
  const [investigadores, setInvestigadores] = useState(null); // null = cargando
  const [idInv, setIdInv] = useState(null);
  const [catalogo, setCatalogo] = useState(null);
  const [actual, setActual] = useState("proyectos"); // id de la página del menú
  const [datos, setDatos] = useState({}); // { tabla: filas[] } del investigador elegido
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [modo, setModo] = useState(null); // null | "nuevo" | "editar"
  const [editando, setEditando] = useState(null); // registro de la sección que se está editando
  const [aviso, setAviso] = useState(""); // confirmación breve tras guardar o eliminar
  const cerrarAviso = useCallback(() => setAviso(""), []);

  const hoja = HOJAS.find((h) => h.id === actual);
  const seccion = useMemo(() => {
    const base = SECCIONES.find((s) => s.k === hoja.tabla);
    return {
      ...base,
      t: hoja.padre ? `${hoja.padre}: ${hoja.t}` : hoja.t,
      f: hoja.cat ? base.f.filter(([k]) => k !== "_cat") : base.f, // la categoría ya viene fija
    };
  }, [hoja]);
  const filas = filasDe(hoja, datos);

  const cargarInvestigadores = useCallback(async (seleccionar) => {
    const lista = await api.investigadores();
    setInvestigadores(lista);
    setIdInv((prev) => seleccionar ?? prev ?? lista[0]?.id ?? null);
  }, []);

  // Carga inicial: investigadores y catálogo de divulgación desde la BD
  useEffect(() => {
    Promise.all([cargarInvestigadores(), api.catalogoDivulgacion().then(setCatalogo)]).catch((e) =>
      setError(`No se pudo conectar con la API: ${e.message}`)
    );
  }, [cargarInvestigadores]);

  // Carga todas las tablas del investigador (también sirve para los contadores del menú)
  const cargarDatos = useCallback(async () => {
    if (!idInv) return;
    setCargando(true);
    try {
      const r = await api.perfil(idInv);
      setDatos(r.secciones);
      setError("");
    } catch (e) {
      setError(e.message);
    } finally {
      setCargando(false);
    }
  }, [idInv]);

  useEffect(() => { cargarDatos(); }, [cargarDatos]);

  // Al cambiar de sección o de investigador se descarta la edición en curso
  useEffect(() => { setEditando(null); }, [actual, idInv]);

  const guardarRegistro = async (valores) => {
    if (editando) await api.actualizar(hoja.tabla, idInv, editando.id, valores);
    else await api.crear(hoja.tabla, idInv, valores);
    setAviso(editando ? "Cambios guardados" : "Registro agregado");
    setEditando(null);
    await cargarDatos();
  };

  const eliminar = async (id) => {
    if (!window.confirm("¿Eliminar este registro?")) return;
    try {
      await api.eliminar(hoja.tabla, idInv, id);
      if (editando?.id === id) setEditando(null);
      setAviso("Registro eliminado");
      await cargarDatos();
    } catch (e) {
      setError(e.message);
    }
  };

  const eliminarInvestigador = async () => {
    const inv = investigadores.find((i) => i.id === idInv);
    if (!window.confirm(`¿Eliminar a ${inv.nombre_completo} y TODOS sus registros? Esta acción no se puede deshacer.`)) return;
    try {
      await api.eliminarInvestigador(idInv);
      setModo(null);
      setDatos({});
      setIdInv(null); // cargarInvestigadores elegirá al primero de la lista
      setAviso("Investigador eliminado");
      await cargarInvestigadores();
    } catch (e) {
      setError(e.message);
    }
  };

  const guardarInvestigador = async (datos) => {
    if (modo === "editar") {
      await api.actualizarInvestigador(idInv, datos);
      await cargarInvestigadores(idInv);
    } else {
      const { id } = await api.crearInvestigador(datos);
      await cargarInvestigadores(id);
    }
    setAviso(modo === "editar" ? "Datos del investigador actualizados" : "Investigador creado");
    setModo(null);
  };

  const sinInvestigadores = investigadores && investigadores.length === 0;
  const invActual = investigadores?.find((i) => i.id === idInv);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Barra superior: identidad y acciones globales (no dependen del investigador) */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img src="/logos/cite.png" alt="CITE" className="hidden h-9 sm:block" />
            <div className="hidden h-6 w-px bg-slate-200 sm:block" />
            <div>
              <p className="text-sm font-semibold leading-tight text-slate-900">CVU Académico</p>
              <p className="text-xs leading-tight text-slate-500">Administración</p>
            </div>
          </div>
          <nav className="flex items-center gap-1">
            <a href="/" className={btnGhost}><Icono n="inicio" /> <span className="hidden sm:inline">Inicio</span></a>
            <button onClick={onLogout} className={btnGhost}><Icono n="salir" /> <span className="hidden sm:inline">Cerrar sesión</span></button>
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error && (
          <div role="alert" className="mb-6 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
            <span>{error}</span>
            <button onClick={() => setError("")} aria-label="Cerrar mensaje" className="text-red-500 hover:text-red-800">
              <Icono n="cerrar" />
            </button>
          </div>
        )}

        {/* Barra de investigador: a quién se está editando y cómo agregar otro */}
        {investigadores?.length > 0 && (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sel-inv" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Investigador</label>
              <select id="sel-inv" className={`${inputCls} sm:w-80`} value={idInv ?? ""}
                onChange={(e) => { setModo(null); setIdInv(Number(e.target.value)); }}>
                {investigadores.map((i) => <option key={i.id} value={i.id}>{i.nombre_completo}</option>)}
              </select>
            </div>
            {modo !== "nuevo" && (
              <button onClick={() => setModo("nuevo")} className={btnPrimary}>
                <Icono n="mas" /> Nuevo investigador
              </button>
            )}
          </div>
        )}

        {(sinInvestigadores || modo) && (
          <FormInvestigador
            key={modo === "editar" ? `e${idInv}` : "nuevo"}
            inicial={modo === "editar" ? invActual : null}
            onSave={guardarInvestigador}
            onCancel={sinInvestigadores ? null : () => setModo(null)}
          />
        )}

        {invActual && !modo && (
          <FichaInvestigador inv={invActual} onEditar={() => setModo("editar")} onEliminar={eliminarInvestigador} />
        )}

        {idInv && catalogo && !modo && (
          <div className="flex flex-col gap-6 md:flex-row">
            <aside className="shrink-0 self-start md:sticky md:top-20 md:w-72">
              <MenuLateral activo={actual} onSelect={setActual} contar={(h) => filasDe(h, datos).length} ocultarPendientes />
            </aside>

            <main className="min-w-0 flex-1">
              <div className="mb-4">
                {hoja.padre && <p className="text-xs font-semibold uppercase tracking-wide text-brand-strong">{hoja.padre}</p>}
                <h2 className="text-xl font-semibold text-slate-900">{hoja.t}</h2>
              </div>
              <Formulario key={`${actual}-${idInv}-${editando?.id ?? "nuevo"}`} seccion={seccion} catalogo={catalogo}
                cat={hoja.cat} inicial={editando} onSave={guardarRegistro} onCancel={() => setEditando(null)} />
              <TablaRegistros seccion={seccion} filas={filas} cargando={cargando} editandoId={editando?.id}
                onEdit={setEditando} onDelete={eliminar} />
            </main>
          </div>
        )}

        {!investigadores && !error && (
          <div className={`${tarjeta} h-28 animate-pulse`} aria-label="Cargando" />
        )}
      </div>

      <Aviso texto={aviso} onCerrar={cerrarAviso} />
    </div>
  );
}
