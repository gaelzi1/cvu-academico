import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../lib/api";
import { coincide, navegar, useRuta } from "../lib/ruta";
import Enlace from "../components/Enlace";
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
import Usuarios from "./Usuarios";
import CambiarPassword from "./CambiarPassword";

/* Panel de administración: elegir investigador, editar sus datos y los registros de cada sección.
   Perfil admin: todos los investigadores y la gestión de cuentas.
   Perfil investigador: solo su propio CVU (el servidor también lo impide).
   Rutas:
     /admin/investigadores/:id/:seccion  CVU de un investigador, en una página del menú
     /admin/cuentas                      gestión de cuentas (solo admin)
     /admin/contrasena                   cambio de la propia contraseña
     /admin (o cualquier ruta inválida)  se corrige al primer investigador */

// Páginas del menú que existen en la administración
const HOJAS_ADMIN = HOJAS.filter((h) => !h.soloPerfil && !h.pendiente);
const SECCION_INICIAL = HOJAS_ADMIN[0].id;
const rutaCvu = (id, seccion = SECCION_INICIAL) => `/admin/investigadores/${id}/${seccion}`;

export default function Administracion({ usuario, onUsuario, onLogout }) {
  const esAdmin = usuario.rol === "admin";
  const ruta = useRuta();
  const pCvu = coincide("/admin/investigadores/:id/:seccion?", ruta);
  const vista = coincide("/admin/cuentas", ruta) && esAdmin ? "usuarios" : coincide("/admin/contrasena", ruta) ? "password" : "cvu";
  const [investigadores, setInvestigadores] = useState(null); // null = cargando
  // Investigador de la URL; solo se usa si está en la lista que puede ver este usuario
  const idUrl = pCvu && /^\d+$/.test(pCvu.id) ? Number(pCvu.id) : null;
  const idInv = investigadores?.some((i) => i.id === idUrl) ? idUrl : null;
  const [catalogo, setCatalogo] = useState(null);
  const actual = HOJAS_ADMIN.some((h) => h.id === pCvu?.seccion) ? pCvu.seccion : SECCION_INICIAL; // página del menú
  const [datos, setDatos] = useState({}); // { tabla: filas[] } del investigador elegido
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [modo, setModo] = useState(null); // null | "nuevo" | "editar"
  const [editando, setEditando] = useState(null); // registro de la sección que se está editando
  const [agregando, setAgregando] = useState(false); // formulario de registro nuevo abierto
  const [aviso, setAviso] = useState(""); // confirmación breve tras guardar o eliminar
  const cerrarAviso = useCallback(() => setAviso(""), []);

  // hoja = página del menú elegida; seccion = sus campos (data/secciones.js) con el título ajustado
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

  // Recarga la lista de investigadores. El perfil investigador solo ve el suyo.
  const cargarInvestigadores = useCallback(async () => {
    const todos = await api.investigadores();
    setInvestigadores(esAdmin ? todos : todos.filter((i) => i.id === usuario.id_investigador));
  }, [esAdmin, usuario.id_investigador]);

  // Corrige la URL cuando no apunta a algo válido: /admin, un investigador que no existe
  // (o que este usuario no puede ver), una sección inexistente o /admin/cuentas sin ser admin
  useEffect(() => {
    if (!investigadores || vista !== "cvu") return;
    const id = idInv ?? investigadores[0]?.id;
    const destino = id ? rutaCvu(id, actual) : "/admin";
    if (ruta !== destino) navegar(destino, { reemplazar: true });
  }, [investigadores, vista, idInv, actual, ruta]);

  // Última ruta del CVU, para volver a ella desde Cuentas o Contraseña
  const ultimaCvu = useRef("/admin");
  useEffect(() => { if (vista === "cvu" && idInv) ultimaCvu.current = ruta; }, [vista, idInv, ruta]);
  const volverCvu = () => navegar(ultimaCvu.current);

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
  const cerrarFormulario = () => { setEditando(null); setAgregando(false); };
  const abrirEdicion = (fila) => { setAgregando(false); setEditando(fila); };

  useEffect(() => { cerrarFormulario(); }, [actual, idInv]);
  useEffect(() => { setModo(null); }, [idInv]); // p. ej. al cambiar de investigador con el botón Atrás

  // Alta o edición de un registro de la sección actual; después se recargan los datos.
  // Si falla, el error lo muestra el Formulario (por eso aquí no hay try/catch)
  const guardarRegistro = async (valores) => {
    if (editando) await api.actualizar(hoja.tabla, idInv, editando.id, valores);
    else await api.crear(hoja.tabla, idInv, valores);
    setAviso(editando ? "Cambios guardados" : "Registro agregado");
    cerrarFormulario();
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
      setAviso("Investigador eliminado");
      await cargarInvestigadores(); // ya no está en la lista: la URL se corrige al primero
    } catch (e) {
      setError(e.message);
    }
  };

  // Igual que guardarRegistro: los errores los muestra FormInvestigador
  const guardarInvestigador = async (datos) => {
    if (modo === "editar") {
      await api.actualizarInvestigador(idInv, datos);
      await cargarInvestigadores();
    } else {
      const { id } = await api.crearInvestigador(datos);
      await cargarInvestigadores();
      navegar(rutaCvu(id, actual)); // queda elegido el recién creado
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
            <span className="mr-2 hidden text-right text-xs leading-tight text-slate-500 md:block">
              {usuario.correo}<br />{esAdmin ? "Administrador" : "Investigador"}
            </span>
            <Enlace href="/" className={btnGhost}><Icono n="inicio" /> <span className="hidden sm:inline">Inicio</span></Enlace>
            {esAdmin && (
              <Enlace href={vista === "usuarios" ? ultimaCvu.current : "/admin/cuentas"}
                aria-current={vista === "usuarios" ? "page" : undefined} className={btnGhost}>
                <Icono n="usuarios" /> <span className="hidden sm:inline">Cuentas</span>
              </Enlace>
            )}
            <Enlace href="/admin/contrasena" aria-current={vista === "password" ? "page" : undefined} className={btnGhost}>
              <Icono n="llave" /> <span className="hidden sm:inline">Contraseña</span>
            </Enlace>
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

        {vista === "password" && (
          <div className="py-6">
            <CambiarPassword correo={usuario.correo} onCancel={volverCvu}
              onListo={(u) => { onUsuario(u); volverCvu(); setAviso("Contraseña actualizada"); }} />
          </div>
        )}

        {vista === "usuarios" && investigadores && (
          <Usuarios investigadores={investigadores} idUsuarioActual={usuario.id} onAviso={setAviso}
            onVolver={volverCvu} />
        )}

        {vista === "cvu" && <>
        {/* Barra de investigador: a quién se está editando y cómo agregar otro (solo admin) */}
        {esAdmin && investigadores?.length > 0 && (
          <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="sel-inv" className="text-xs font-semibold uppercase tracking-wide text-slate-500">Investigador</label>
              <select id="sel-inv" className={`${inputCls} sm:w-80`} value={idInv ?? ""}
                onChange={(e) => navegar(rutaCvu(e.target.value, actual))}>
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

        {((esAdmin && sinInvestigadores) || modo) && (
          <FormInvestigador
            key={modo === "editar" ? `e${idInv}` : "nuevo"}
            inicial={modo === "editar" ? invActual : null}
            onSave={guardarInvestigador}
            onCancel={sinInvestigadores && esAdmin ? null : () => setModo(null)}
          />
        )}

        {invActual && !modo && (
          <FichaInvestigador inv={invActual} onEditar={() => setModo("editar")} onEliminar={esAdmin ? eliminarInvestigador : null} />
        )}

        {idInv && catalogo && !modo && (
          <div className="flex flex-col gap-6 md:flex-row">
            <aside className="shrink-0 self-start md:sticky md:top-20 md:w-72">
              <MenuLateral activo={actual} hrefDe={(h) => rutaCvu(idInv, h)} contar={(h) => filasDe(h, datos).length} ocultarPendientes />
            </aside>

            <main className="min-w-0 flex-1">
              <div className="mb-4 flex items-end justify-between gap-3">
                <div>
                  {hoja.padre && <p className="text-xs font-semibold uppercase tracking-wide text-brand-strong">{hoja.padre}</p>}
                  <h2 className="text-xl font-semibold text-slate-900">{hoja.t}</h2>
                </div>
                {!agregando && !editando && (
                  <button onClick={() => setAgregando(true)} className={btnPrimary}>
                    <Icono n="mas" /> Agregar registro
                  </button>
                )}
              </div>
              {/* Al agregar o editar, el formulario sustituye a la tabla; al guardar o cancelar, vuelve la tabla */}
              {agregando || editando ? (
                <Formulario key={`${actual}-${idInv}-${editando?.id ?? "nuevo"}`} seccion={seccion} catalogo={catalogo}
                  cat={hoja.cat} inicial={editando} onSave={guardarRegistro} onCancel={cerrarFormulario} />
              ) : (
                <TablaRegistros seccion={seccion} filas={filas} cargando={cargando}
                  onEdit={abrirEdicion} onDelete={eliminar} />
              )}
            </main>
          </div>
        )}

        {!esAdmin && sinInvestigadores && (
          <p className={`${tarjeta} p-5 text-sm text-slate-600`}>
            Su cuenta no está ligada a ningún investigador. Pida a un administrador que la revise.
          </p>
        )}
        </>}

        {!investigadores && !error && (
          <div className={`${tarjeta} h-28 animate-pulse`} aria-label="Cargando" />
        )}
      </div>

      <Aviso texto={aviso} onCerrar={cerrarAviso} />
    </div>
  );
}
